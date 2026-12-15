import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { initArcgisAuth } from './app/core/arcgis-auth';

// Sesiunea ArcGIS (OAuth) se verifică înainte de pornire, ca harta să știe
// dacă poate încărca Feature Service-urile private.
initArcgisAuth()
  .catch((err) => console.warn('ArcGIS OAuth indisponibil:', err))
  .then(() => bootstrapApplication(App, appConfig))
  .catch((err) => console.error(err));
