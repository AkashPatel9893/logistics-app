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
    return mod;
  });
};
