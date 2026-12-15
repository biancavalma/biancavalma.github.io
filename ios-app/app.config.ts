// Overlap iPhone app settings.
// The three values to fill in live in overlap.json: the web app's address, the Expo project id and the app id.
import type { ExpoConfig } from 'expo/config';
import settings from './overlap.json';

const appUrl = process.env.APP_URL || settings.appUrl;
const projectId = process.env.EAS_PROJECT_ID || settings.projectId;
const bundleId = process.env.BUNDLE_ID || settings.bundleId;
if (!appUrl && process.env.EAS_BUILD) throw new Error('Put your Overlap web address in ios-app/overlap.json (appUrl) before building.');

const config: ExpoConfig = {
  name: 'Overlap',
  slug: 'overlap',
  owner: process.env.EXPO_OWNER || settings.owner || undefined,
  version: '1.3.1',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#FFF6F9',
  scheme: 'overlap',
  ios: {
    bundleIdentifier: bundleId,
    supportsTablet: false,
    // links to the Overlap website (invites, trips, plans) open straight in the app
    associatedDomains: appUrl ? [`applinks:${new URL(appUrl).host}`] : [],
    buildNumber: '1',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSCalendarsUsageDescription: 'Overlap reads the calendars you choose, on your phone, when you open the app, to suggest trips. Nothing is sent unless you add a trip.',
      NSCalendarsFullAccessUsageDescription: 'Overlap reads the calendars you choose, on your phone, when you open the app, to suggest trips. Nothing is sent unless you add a trip.',
      NSContactsUsageDescription: 'Overlap checks the phone numbers in your contacts to show which friends are already here. Share all to find all of them. Names stay on your phone.',
      NSCameraUsageDescription: 'Overlap uses the camera only when you choose to take a new profile photo.',
      NSPhotoLibraryUsageDescription: 'Overlap opens your photos only when you choose a profile photo.',
      NSLocationWhenInUseUsageDescription: 'Overlap uses your location once, only when you tap "Use my location", to fill in the city you live in.',
    },
  },
  android: {
    package: bundleId,
    adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: '#FFF6F9' },
  },
  plugins: [
    // launch screen: the two smiling pins from the welcome design, on soft pink (graphite in night mode)
    ['expo-splash-screen', { image: './assets/splash-pins.png', imageWidth: 240, resizeMode: 'contain', backgroundColor: '#FBEDEF', dark: { image: './assets/splash-pins-night.png', backgroundColor: '#26262A' } }],
    ['expo-notifications', { color: '#FF8FB8' }],
    ['expo-contacts', { contactsPermission: 'Overlap checks the phone numbers in your contacts to show which friends are already here. Share all to find all of them. Names stay on your phone.' }],
    ['expo-speech-recognition', { microphonePermission: 'Overlap uses the microphone only while you tap the mic to say a trip, like "Florence 12 to 15 March".', speechRecognitionPermission: 'Overlap turns what you say into a trip only while you tap the mic.' }],
    ['expo-calendar', { calendarPermission: 'Overlap reads the calendars you choose, on your phone, when you open the app, to suggest trips. Nothing is sent unless you add a trip.' }],
  ],
  extra: {
    appUrl: appUrl || 'https://example.com',
    eas: projectId ? { projectId } : undefined,
  },
};

export default config;
