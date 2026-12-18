// Hardens AndroidManifest.xml and iOS Info.plist for mobile VAPT compliance:
// - Sets android:allowBackup="false" (and strips backup rule attributes) on <application>.
// - Strips unused dangerous Android permissions (RECORD_AUDIO, SYSTEM_ALERT_WINDOW) via tools:node="remove".
// - Removes unused iOS privacy usage description keys (NSLocationAlways*, NSMicrophone, NSFaceID, NSMotion).
const { AndroidConfig, withAndroidManifest, withInfoPlist } = require('expo/config-plugins');

const BLOCKED_ANDROID_PERMISSIONS = [
  'android.permission.RECORD_AUDIO',
  'android.permission.SYSTEM_ALERT_WINDOW',
];

const UNUSED_IOS_PLIST_KEYS = [
  'NSLocationAlwaysAndWhenInUseUsageDescription',
  'NSLocationAlwaysUsageDescription',
  'NSMicrophoneUsageDescription',
  'NSFaceIDUsageDescription',
  'NSMotionUsageDescription',
];

function withAndroidSecurityHardening(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    if (!manifest.$) manifest.$ = {};
    if (!manifest.$['xmlns:tools']) {
      manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }

    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    mainApplication.$['android:allowBackup'] = 'false';
    delete mainApplication.$['android:fullBackupContent'];
    delete mainApplication.$['android:dataExtractionRules'];

    const blockedSet = new Set(BLOCKED_ANDROID_PERMISSIONS);
    const existingPermissions = Array.isArray(manifest['uses-permission'])
      ? manifest['uses-permission']
      : [];

    const filtered = existingPermissions.filter(
      (entry) => !blockedSet.has(entry?.$?.['android:name']),
    );

    for (const permission of BLOCKED_ANDROID_PERMISSIONS) {
      filtered.push({
        $: {
          'android:name': permission,
          'tools:node': 'remove',
        },
      });
    }

    manifest['uses-permission'] = filtered;

    // Resolve manifest merger conflict between expo-notifications (defaultChannel) and
    // @react-native-firebase/messaging, both declaring default_notification_channel_id.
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
}

function withIosSecurityHardening(config) {
  return withInfoPlist(config, (mod) => {
    for (const key of UNUSED_IOS_PLIST_KEYS) {
      delete mod.modResults[key];
    }
    return mod;
  });
}

module.exports = function withSecurityHardening(config) {
  return withIosSecurityHardening(withAndroidSecurityHardening(config));
};
