// Adds UPI app URL schemes to Android <queries> (Android 11+) and iOS LSApplicationQueriesSchemes
// so Linking.canOpenURL and direct UPI app deep links work reliably across Expo prebuilds.
const { withAndroidManifest, withInfoPlist } = require('expo/config-plugins');

const UPI_SCHEMES = ['upi', 'tez', 'gpay', 'phonepe', 'paytmmp', 'credpay', 'bhim', 'amazonpay'];

function withAndroidUpiQueries(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    if (!Array.isArray(manifest.queries) || manifest.queries.length === 0) {
      manifest.queries = [{ intent: [] }];
    }
    const queries = manifest.queries[0];
    if (!Array.isArray(queries.intent)) queries.intent = [];

    const existing = new Set(
      queries.intent.flatMap((intent) =>
        (intent.data || []).map((d) => d?.$?.['android:scheme']).filter(Boolean),
      ),
    );

    for (const scheme of UPI_SCHEMES) {
      if (existing.has(scheme)) continue;
      queries.intent.push({
        action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
        data: [{ $: { 'android:scheme': scheme } }],
      });
    }
    return mod;
  });
}

function withIosUpiSchemes(config) {
  return withInfoPlist(config, (mod) => {
    const current = Array.isArray(mod.modResults.LSApplicationQueriesSchemes)
      ? mod.modResults.LSApplicationQueriesSchemes
      : [];
    const merged = [...current];
    for (const scheme of UPI_SCHEMES) {
      if (!merged.includes(scheme)) merged.push(scheme);
    }
    mod.modResults.LSApplicationQueriesSchemes = merged;
    return mod;
  });
}

module.exports = function withUpiQueries(config) {
  return withIosUpiSchemes(withAndroidUpiQueries(config));
};
