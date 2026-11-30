{
"cli": {
"version": ">= 12.0.0",
"appVersionSource": "remote"
},
"build": {
"development": {
"developmentClient": true,
"distribution": "internal"
},
"preview": {
"distribution": "internal",
"android": {
"buildType": "apk"
}
},
"production": {}
},
"submit": {
"production": {}
}
}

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
googleServicesFile:
process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json",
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

dame ambos codigos con estas mejoras profesionales:
Solución paso a paso1.Revisar y actualizar eas.json:Abre eas.json y déjalo con "environment": "production" explícito en el perfil preview:JSON{
"cli": {
"version": ">= 12.0.0",
"appVersionSource": "remote"
},
"build": {
"development": {
"developmentClient": true,
"distribution": "internal"
},
"preview": {
"environment": "production",
"distribution": "internal",
"android": {
"buildType": "apk"
}
},
"production": {
"environment": "production"
}
},
"submit": {
"production": {}
}
}
Verificación: al ejecutar npx eas-cli@latest config --platform android --profile preview, el comando no reporta errores de esquema JSON.2.Actualizar app.config.js para resolver googleServicesFile de forma segura:En app.config.js, importa fs y resuelve googleServicesFile solo si hay una ruta real en process.env.GOOGLE_SERVICES_JSON o si ./google-services.json existe en la carpeta actual:JavaScriptimport fs from "node:fs";

const googleServicesPath =
process.env.GOOGLE_SERVICES_JSON ||
(fs.existsSync("./google-services.json") ? "./google-services.json" : undefined);
Y dentro de android:JavaScriptandroid: {
predictiveBackGestureEnabled: false,
package: "com.alandevprosteam.cotizador3d",
...(googleServicesPath ? { googleServicesFile: googleServicesPath } : {}),
// ... resto de tu configuración android
}
Verificación: al correr npx expo config --type public en tu PC (teniendo ./google-services.json en local), la salida muestra googleServicesFile: './google-services.json'. y dime que archivso mas tengo que revisar para modificar para solucoinar el error que me sale
