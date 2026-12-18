// Adds fontScale|density|layoutDirection to MainActivity's android:configChanges so Android
// font/display scaling changes don't recreate the Activity and trigger Expo Router's double-mount warning.
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const EXTRA_FLAGS = ['fontScale', 'density', 'layoutDirection'];

module.exports = function withAndroidConfigChanges(config) {
  return withAndroidManifest(config, (mod) => {
    const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(mod.modResults);
    const current = String(mainActivity.$['android:configChanges'] || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const flag of EXTRA_FLAGS) {
      if (!current.includes(flag)) current.push(flag);
    }
    mainActivity.$['android:configChanges'] = current.join('|');

    // Runs after expo-notifications (LIFO mod order) so we can add tools:replace on the
    // default FCM channel meta-data that conflicts with @react-native-firebase/messaging.
    const manifest = mod.modResults.manifest;
    if (!manifest.$) manifest.$ = {};
    if (!manifest.$['xmlns:tools']) {
      manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    const metaData = Array.isArray(mainApplication['meta-data'])
      ? mainApplication['meta-data']
      : [];
    for (const item of metaData) {
      if (
        item?.$?.['android:name'] ===
        'com.google.firebase.messaging.default_notification_channel_id'
      ) {
        item.$['tools:replace'] = 'android:value';
      }
    }

    return mod;
  });
};
