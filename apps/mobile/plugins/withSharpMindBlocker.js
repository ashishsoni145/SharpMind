const { withAndroidManifest } = require('expo/config-plugins');

const TARGET_PACKAGES = [
  'com.instagram.android',
  'com.google.android.youtube',
  'com.snapchat.android',
  'com.facebook.katana',
  'com.twitter.android',
  'com.reddit.frontpage',
  'com.discord',
  'com.dts.freefireth',
  'com.dts.freefiremax',
  'com.pubg.imobile',
  'com.activision.callofduty.shooter',
  'com.supercell.clashroyale',
  'com.supercell.clashofclans',
  'com.kiloo.subwaysurf',
  'com.roblox.client',
  'com.mojang.minecraftpe',
];

/**
 * Expo config plugin ensuring Android Play Store-friendly package visibility
 * (<queries>) and required Focus Shield permissions are present after prebuild.
 * The AccessibilityService and BlockerOverlayActivity are merged from
 * modules/sharpmind-blocker/android/src/main/AndroidManifest.xml.
 */
function withSharpMindBlocker(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;

    manifest['uses-permission'] = manifest['uses-permission'] || [];
    const requiredPerms = [
      'android.permission.PACKAGE_USAGE_STATS',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.POST_NOTIFICATIONS',
    ];
    for (const perm of requiredPerms) {
      const exists = manifest['uses-permission'].some((p) => p.$?.['android:name'] === perm);
      if (!exists) {
        manifest['uses-permission'].push({ $: { 'android:name': perm } });
      }
    }

    manifest.queries = manifest.queries || [{}];
    const queries = manifest.queries[0];
    queries.package = queries.package || [];
    for (const pkg of TARGET_PACKAGES) {
      if (!queries.package.some((p) => p.$?.['android:name'] === pkg)) {
        queries.package.push({ $: { 'android:name': pkg } });
      }
    }

    return mod;
  });
}

module.exports = withSharpMindBlocker;
