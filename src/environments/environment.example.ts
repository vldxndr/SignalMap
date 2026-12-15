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
    // API key cu acces la layerele publicate. Conturile publice ArcGIS Online NU pot expune
    // Feature Service-uri prin API key -> lasă gol și folosește oauthAppId (login ArcGIS).
    apiKey: '',
    // Client ID al aplicației OAuth din ArcGIS Online (acces privat la Feature Service-uri).
    // Redirect URL-uri de înregistrat: http://localhost:4200 și URL-ul Firebase Hosting.
    oauthAppId: '',
    portalUrl: 'https://www.arcgis.com',
    // URL-urile straturilor. Acceptă:
    //  - Feature Service ArcGIS Online: https://services.arcgis.com/.../FeatureServer/0
    //  - WFS (GeoServer, OGC): http://localhost:8080/geoserver/ows?service=WFS&typeName=signalmap:sectoare
    wifiLayerUrl: '',
    sectoareLayerUrl: '',
    cellTowersLayerUrl: '',
  },
};
