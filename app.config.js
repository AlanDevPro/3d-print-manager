import fs from "node:fs";

const googleServicesPath =
  process.env.GOOGLE_SERVICES_JSON ||
  (fs.existsSync("./google-services.json")
    ? "./google-services.json"
    : undefined);

export default {
  expo: {
    name: "Cotizador 3D",
    slug: "cotizador-3d",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./src/assets/images/icon.png",
    scheme: "cotizador3d",
    userInterfaceStyle: "automatic",
    ios: {
      supportsTablet: true,
      config: {
        googleMapsApiKey: "AIzaSyC-WpR5EyaTr4QLHsgRtrNOwCEWojhCuO8",
      },
    },
    android: {
      predictiveBackGestureEnabled: false,
      package: "com.alandevprosteam.cotizador3d",
      ...(googleServicesPath ? { googleServicesFile: googleServicesPath } : {}),
      adaptiveIcon: {
        backgroundColor: "#E6F4FE",
        foregroundImage: "./src/assets/images/android-icon-foreground.png",
        backgroundImage: "./src/assets/images/android-icon-background.png",
        monochromeImage: "./src/assets/images/android-icon-monochrome.png",
      },
      config: {
        googleMaps: {
          apiKey: "AIzaSyC-WpR5EyaTr4QLHsgRtrNOwCEWojhCuO8",
        },
      },
    },
    web: {
      bundler: "metro",
      output: "single",
      favicon: "./src/assets/images/favicon.png",
    },
    plugins: [
      "expo-router",
      [
        "expo-build-properties",
        {
          android: {
            extraProguardRules: `
              -keep class androidx.work.** { *; }
              -keep class * extends androidx.work.Worker
              -keep class * extends androidx.work.ListenableWorker
              -keep class * extends androidx.room.RoomDatabase
              -keep @androidx.room.Entity class *
              -dontwarn androidx.room.**
              -dontwarn androidx.work.**
            `,
          },
        },
      ],
      [
        "expo-notifications",
        {
          icon: "./src/assets/images/icon.png",
          color: "#ffffff",
        },
      ],
      [
        "expo-splash-screen",
        {
          image: "./src/assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff",
          dark: {
            backgroundColor: "#000000",
          },
        },
      ],
      "expo-web-browser",
      "expo-font",
      "expo-image",
      "expo-sharing",
      "expo-status-bar",
      [
        "expo-location",
        {
          locationWhenInUsePermission:
            "Necesitamos tu ubicación para registrar la ubicación exacta de tu taller.",
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: false,
    },
    extra: {
      googleApiKey: "AIzaSyC-WpR5EyaTr4QLHsgRtrNOwCEWojhCuO8",
      googleCx: "618cb6b3c46864b2c",
      router: {},
      eas: {
        projectId: "c88a1403-a1cf-4001-af6e-dcc6f292f96a",
      },
    },
    owner: "alandevpros-team",
  },
};
