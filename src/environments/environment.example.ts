// Copiază acest fișier ca environment.ts și completează valorile.
// environment.ts este ignorat de Git (vezi .gitignore).
export const environment = {
  production: false,
  firebase: {
    apiKey: 'COMPLETEAZA',
    authDomain: 'COMPLETEAZA.firebaseapp.com',
    projectId: 'COMPLETEAZA',
    storageBucket: 'COMPLETEAZA.firebasestorage.app',
    messagingSenderId: 'COMPLETEAZA',
    appId: 'COMPLETEAZA',
  },
  arcgis: {
    // API key cu acces la layerele publicate (sau lasă gol și autentifică-te cu contul ArcGIS)
    apiKey: '',
    // URL-urile Feature Service din ArcGIS Online (completează după publicare)
    wifiLayerUrl: '',
    sectoareLayerUrl: '',
    cellTowersLayerUrl: '',
  },
};
