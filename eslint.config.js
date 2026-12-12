// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintConfigPrettier = require('eslint-config-prettier');

const RAW_RN_UI_PRIMITIVES = [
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
];

module.exports = defineConfig([
  expoConfig,
  eslintConfigPrettier,
  {
    ignores: [
      'dist/*',
      '.expo/**',
      'src/uniwind-types.d.ts',
      '.claude/skills/**',
      '.agents/skills/**',
    ],
  },
  // Architectural guardrail 1: No raw React Native UI primitives in features/ or app/
  {
    files: ['src/features/**/*.{ts,tsx}', 'src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: RAW_RN_UI_PRIMITIVES,
              message:
                'Use shared @/components/{ui,layout,media,feedback} wrappers instead of raw react-native UI primitives.',
            },
          ],
          patterns: [
            {
              group: ['@/app', '@/app/*'],
              message: 'features/ and app/ routes must never import from src/app/.',
            },
          ],
        },
      ],
    },
  },
  // Architectural guardrail 2: Lower layers must never import from features/ or app/
  {
    files: [
      'src/components/**/*.{ts,tsx}',
      'src/theme/**/*.{ts,tsx}',
      'src/hooks/**/*.{ts,tsx}',
      'src/store/**/*.{ts,tsx}',
      'src/services/**/*.{ts,tsx}',
      'src/constants/**/*.{ts,tsx}',
      'src/utils/**/*.{ts,tsx}',
      'src/types/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features', '@/features/*', '@/app', '@/app/*'],
              message: 'Lower architectural layers must never import from features/ or app/.',
            },
          ],
        },
      ],
    },
  },
  // Architectural guardrail 3: Feature components/ must stay pure (no navigation, no raw RN)
  {
    files: ['src/features/*/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: RAW_RN_UI_PRIMITIVES,
              message:
                'Use shared @/components/{ui,layout,media,feedback} wrappers instead of raw react-native UI primitives.',
            },
            {
              name: 'expo-router',
              message:
                'Feature components/ must be pure presentational UI. Lift navigation to screens/ or hooks/.',
            },
            {
              name: '@/services/navigation',
              message:
                'Feature components/ must be pure presentational UI. Lift navigation to screens/ or hooks/.',
            },
          ],
          patterns: [
            {
              group: ['@/features/*/api/*', '@/services/api/*'],
              message:
                'Feature components/ must not import API modules directly. Lift data fetching/mutations to hooks/ or screens/.',
            },
          ],
        },
      ],
    },
  },
]);
