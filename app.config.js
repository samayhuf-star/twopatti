// Wraps app.json. Adds the Android package, AdMob native config, AD_ID permission, Android-only icon,
// adaptive icon layers, Firebase and Android versionCode for Android builds only; iOS config is unchanged.
const fs = require('fs');
const path = require('path');
const base = require('./app.json').expo;

const ADMOB_ANDROID_APP_ID = 'ca-app-pub-1744216572388334~7800522718';
const ANDROID_VERSION_CODE = 2;
const hasGoogleServices = fs.existsSync(path.join(__dirname, 'google-services.json'));

module.exports = () => {
  const config = { ...base };
  if (process.env.EAS_BUILD_PLATFORM !== 'ios') {
    config.plugins = [
      ...(base.plugins || []),
            ['react-native-google-mobile-ads', { androidAppId: ADMOB_ANDROID_APP_ID }],
      ...(hasGoogleServices ? ['@react-native-firebase/app'] : []),
    ];
    config.android = {
      ...base.android,
      package: 'com.samayvashsht.twopatti',
      versionCode: ANDROID_VERSION_CODE,
      ...(hasGoogleServices ? { googleServicesFile: './google-services.json' } : {}),
      permissions: [...new Set([...(base.android?.permissions || []), 'com.google.android.gms.permission.AD_ID'])],
      adaptiveIcon: {
        ...(base.android?.adaptiveIcon || {}),
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundColor: '#1F6B3A',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
    };
  }
  return config;
};
