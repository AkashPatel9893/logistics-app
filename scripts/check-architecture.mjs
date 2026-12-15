import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const STRICT = process.argv.includes('--strict');

/**
 * Non-regression ratchet baselines.
 * As each phase drives a metric to 0, lock it to 0 here.
 * Running with `--strict` enforces 0 across every metric.
 */
const BASELINES = {
  cycles: 0,
  layerInversions: 0,
  featureToApp: 0,
  rawRnPrimitives: 0,
  componentNavImports: 0,
  componentApiImports: 0,
  deepCrossFeature: 0,
  oversizedTsx: 0,
  hexInFeatures: 0,
  offScaleFontSize: 0,
  sheetProviderOrder: 0,
  unguardedConsole: 0,
  fatAppRoutes: 0,
  orphans: 0,
  explicitAny: 0,
};

const ORPHAN_ALLOWLIST = new Set(['utils/logger.ts']);

const RAW_RN_PRIMITIVES = new Set([
  'View',
  'Text',
  'Pressable',
  'TouchableOpacity',
  'ScrollView',
  'FlatList',
  'Image',
  'TextInput',
  'Modal',
  'ActivityIndicator',
]);

const LOWER_LAYERS = new Set([
  'components',
  'theme',
  'hooks',
  'store',
  'stores',
  'services',
  'lib',
  'constants',
  'config',
  'utils',
  'types',
  'queries',
]);

const IMPORT_RE =
  /(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)/gm;
const RN_NAMED_IMPORT_RE = /import\s+(?!type\s)\{([^}]+)\}\s+from\s+['"]react-native['"]/gm;
const HEX_COLOR_RE =
  /['"`](#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8}))['"`]/g;
// Font sizes must come from the type scale (global.css: text-heading-sm, text-label-md...).
const OFF_SCALE_FONT_RE =
  /(?<![\w-])(?:text-\[\d+(?:\.\d+)?(?:px|rem)?\]|text-(?:xs|sm|base|lg|xl|[2-9]xl)|leading-[\w[\].-]+)(?![\w-])/g;
const CONSOLE_RE = /\bconsole\.(log|debug|info|warn|error)\s*\(/;
const ANY_RE = /:\s*any\b|\bas\s+any\b|<any>/g;
const PLATFORM_EXT_RE = /\.(ios|android|native|web)\.(ts|tsx|js|jsx)$/;

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      out.push(path.relative(SRC_DIR, full).split(path.sep).join('/'));
    }
  }
  return out.sort();
}

function resolveImport(fromRel, spec) {
  if (spec.startsWith('@/assets/')) return null;
  let base;
  if (spec.startsWith('@/')) {
    base = path.join(SRC_DIR, spec.slice(2));
  } else if (spec.startsWith('.')) {
    base = path.resolve(SRC_DIR, path.dirname(fromRel), spec);
  } else {
    return null;
  }

  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.jsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.tsx'),
    path.join(base, 'index.js'),
    path.join(base, 'index.jsx'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return path.relative(SRC_DIR, candidate).split(path.sep).join('/');
    }
  }
  return null;
}

function tarjanScc(nodes, adj) {
  let index = 0;
  const stack = [];
  const onStack = new Set();
  const indices = new Map();
  const lowlink = new Map();
  const sccs = [];

  function strongconnect(v) {
    indices.set(v, index);
    lowlink.set(v, index);
    index += 1;
    stack.push(v);
    onStack.add(v);

    for (const w of adj.get(v) ?? []) {
      if (!indices.has(w)) {
        strongconnect(w);
        lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const comp = [];
      while (true) {
        const w = stack.pop();
        onStack.delete(w);
        comp.push(w);
        if (w === v) break;
      }
      if (comp.length > 1 || (comp.length === 1 && (adj.get(comp[0])?.has(comp[0]) ?? false))) {
        sccs.push(comp.sort());
      }
    }
  }

  for (const node of nodes) {
    if (!indices.has(node)) strongconnect(node);
  }
  return sccs;
}

function isTypeOnlyImport(stmt) {
  if (/^import\s+type\s+/.test(stmt)) return true;
  const brace = stmt.match(/\{([^}]+)\}/);
  if (!brace) return false;
  const items = brace[1]
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 && items.every((item) => item.startsWith('type '));
}

const files = walkFiles(SRC_DIR);
const adj = new Map();

const findings = {
  cycles: [],
  layerInversions: [],
  featureToApp: [],
  rawRnPrimitives: [],
  componentNavImports: [],
  componentApiImports: [],
  deepCrossFeature: [],
  oversizedTsx: [],
  hexInFeatures: [],
  offScaleFontSize: [],
  sheetProviderOrder: [],
  unguardedConsole: [],
  fatAppRoutes: [],
  orphans: [],
  explicitAny: [],
};

for (const rel of files) {
  const full = path.join(SRC_DIR, rel);
  const text = fs.readFileSync(full, 'utf8');
  const lines = text.split('\n');
  const loc = lines.length;
  const parts = rel.split('/');
  const top = parts[0];

  if (!adj.has(rel)) adj.set(rel, new Set());

  if (rel.endsWith('.tsx') && loc > 400) {
    findings.oversizedTsx.push(`${rel} (${loc} LOC)`);
  }

  if (top === 'app' && loc > 15) {
    findings.fatAppRoutes.push(`${rel} (${loc} LOC)`);
  }

  if (!rel.endsWith('.d.ts')) {
    const anyMatches = text.match(ANY_RE);
    if (anyMatches) {
      for (let i = 0; i < anyMatches.length; i += 1) {
        findings.explicitAny.push(rel);
      }
    }
  }

  // Raw RN UI primitives in features/ and app/
  if (top === 'features' || top === 'app') {
    const foundPrims = new Set();
    for (const m of text.matchAll(RN_NAMED_IMPORT_RE)) {
      const names = m[1].split(',').map((s) =>
        s
          .trim()
          .split(/\s+as\s+/)[0]
          .trim(),
      );
      for (const n of names) {
        if (RAW_RN_PRIMITIVES.has(n)) foundPrims.add(n);
      }
    }
    if (foundPrims.size > 0) {
      findings.rawRnPrimitives.push(`${rel}: ${[...foundPrims].sort().join(', ')}`);
    }
  }

  // Hardcoded hex colors in features/
  if (top === 'features') {
    for (const m of text.matchAll(HEX_COLOR_RE)) {
      findings.hexInFeatures.push(`${rel}: ${m[1]}`);
    }
  }

  // Font sizes and line heights outside the type scale
  for (const m of text.matchAll(OFF_SCALE_FONT_RE)) {
    findings.offScaleFontSize.push(`${rel}: ${m[0]}`);
  }

  // Modal sheets render at AppBottomSheetProvider's host: providers their content needs
  // (React Query, navigation theme) must wrap it, or sheets crash with "No QueryClient set".
  if (rel === 'providers/root-layout.tsx') {
    const sheetAt = text.indexOf('<AppBottomSheetProvider>');
    for (const provider of ['<APIProvider>', '<ThemeProvider']) {
      const at = text.indexOf(provider);
      if (sheetAt !== -1 && at !== -1 && at > sheetAt) {
        findings.sheetProviderOrder.push(`${rel}: ${provider} is inside <AppBottomSheetProvider>`);
      }
    }
  }

  // Unguarded console.*
  if (rel !== 'utils/logger.ts') {
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.trim().startsWith('//')) continue;
      if (CONSOLE_RE.test(line)) {
        const ctx = lines.slice(Math.max(0, i - 2), i + 1).join('\n');
        if (!ctx.includes('__DEV__')) {
          findings.unguardedConsole.push(`${rel}:${i + 1}`);
        }
      }
    }
  }

  // Import graph & boundary checks
  for (const m of text.matchAll(IMPORT_RE)) {
    const spec = m[1] || m[2];
    if (!spec) continue;
    const stmt = m[0];
    const target = resolveImport(rel, spec);

    if (target) {
      adj.get(rel).add(target);
      // Also mark sibling platform-specific files (.ios/.android/.native/.web) as reachable
      const targetNoExt = target.replace(/\.(ts|tsx|js|jsx)$/, '');
      for (const ext of [
        '.ios.tsx',
        '.ios.ts',
        '.android.tsx',
        '.android.ts',
        '.native.tsx',
        '.web.tsx',
      ]) {
        const sibling = `${targetNoExt}${ext}`;
        if (files.includes(sibling)) adj.get(rel).add(sibling);
      }

      const tParts = target.split('/');
      const tTop = tParts[0];

      if (LOWER_LAYERS.has(top) && (tTop === 'features' || tTop === 'app')) {
        findings.layerInversions.push(`${rel} -> ${target}`);
      }
      if (top === 'features' && tTop === 'app') {
        findings.featureToApp.push(`${rel} -> ${target}`);
      }
      if (top === 'features' && tTop === 'features' && parts[1] !== tParts[1]) {
        const isPublicBarrel = tParts.length === 3 && /^index\.(ts|tsx)$/.test(tParts[2]);
        if (!isPublicBarrel) {
          findings.deepCrossFeature.push(`${rel} -> ${target}`);
        }
      }
    }

    // Feature components/ checks (nav + runtime api/queries)
    if (top === 'features' && parts[2] === 'components') {
      if (
        (spec === 'expo-router' ||
          spec.startsWith('expo-router/') ||
          spec === '@/lib/navigation' ||
          spec === '@/services/navigation' ||
          spec.startsWith('@/services/navigation/')) &&
        !isTypeOnlyImport(stmt)
      ) {
        findings.componentNavImports.push(`${rel} -> ${spec}`);
      }
      if (
        (/\/api(\/|$)/.test(spec) || spec === '@/queries' || spec.startsWith('@/queries/')) &&
        !isTypeOnlyImport(stmt)
      ) {
        findings.componentApiImports.push(`${rel} -> ${spec}`);
      }
    }
  }
}

findings.cycles = tarjanScc(files, adj).map((c) => c.join(' <-> '));

// Reachability from src/app/**
const visited = new Set();
const queue = files.filter((f) => f.startsWith('app/') || f === 'index.ts' || f === 'index.tsx');
while (queue.length > 0) {
  const cur = queue.pop();
  if (visited.has(cur)) continue;
  visited.add(cur);
  for (const nxt of adj.get(cur) ?? []) {
    if (!visited.has(nxt)) queue.push(nxt);
  }
}

for (const f of files) {
  if (visited.has(f)) continue;
  if (f.endsWith('.d.ts') || f.includes('.test.') || f.includes('.spec.')) continue;
  if (ORPHAN_ALLOWLIST.has(f)) continue;
  if (PLATFORM_EXT_RE.test(f)) {
    const baseTsx = f.replace(PLATFORM_EXT_RE, '.$2');
    if (visited.has(baseTsx)) continue;
  }
  findings.orphans.push(f);
}

let failed = false;
console.log(`\nArchitecture Check (${STRICT ? 'STRICT' : 'RATCHET'} mode)\n${'='.repeat(54)}`);
for (const [key, list] of Object.entries(findings)) {
  const limit = STRICT ? 0 : BASELINES[key];
  const count = list.length;
  const ok = count <= limit;
  if (!ok) failed = true;
  const status = ok ? 'PASS' : 'FAIL';
  console.log(`  [${status}] ${key.padEnd(22)} ${String(count).padStart(4)} / ${limit}`);
  if (!ok) {
    for (const item of list.slice(0, 10)) {
      console.log(`         - ${item}`);
    }
    if (list.length > 10) console.log(`         ... (+${list.length - 10} more)`);
  }
}
console.log(`${'='.repeat(54)}\n`);

if (failed) {
  process.exit(1);
}
