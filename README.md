# SignalMap

Aplicație web GIS colaborativă pentru București: harta calității semnalului mobil (4G/5G) pe operatori + localizarea și rutarea pietonală către hotspot-uri Wi-Fi publice.

**Stack:** Angular · TypeScript · Tailwind CSS · ArcGIS Maps SDK for JavaScript (`@arcgis/core`) · Firebase (Auth, Firestore, Hosting)

## Pornire rapidă

```bash
npm install
cp src/environments/environment.example.ts src/environments/environment.ts   # apoi completeaza cheile
npm start          # http://localhost:4200
```

Fără chei, aplicația afișează harta (basemap OSM) și stratul Wi-Fi din `data/wifi_hotspots_clean.geojson`. Cu `arcgis.apiKey` setat se folosește basemap-ul ArcGIS; cu `wifiLayerUrl` setat, stratul vine din ArcGIS Online (Feature Layer).

## Configurare

| Ce | Unde |
|---|---|
| Config Firebase | `src/environments/environment.ts` (ignorat de Git) |
| API key / OAuth Client ID ArcGIS + URL-uri Feature Layers (sau WFS) | `src/environments/environment.ts` |
| Reguli Firestore | `firebase/firestore.rules` |
| Date Wi-Fi (354 puncte, OSM) | `data/wifi_hotspots_clean.geojson` |
| Seed măsurători sintetice (`source = seed`) | `scripts/seed_measurements.py` |

## Straturi GIS: acces la Feature Service-uri

Conturile publice ArcGIS Online nu pot expune un Feature Service accesibil cu API key. Aplicația suportă două variante (din recomandările M2):

**1. Feature Service privat + login ArcGIS (OAuth), fără API key**
1. Publică stratul în ArcGIS Online (ex. `wifi_hotspots_clean.geojson` → *Add item* → *Publish as hosted feature layer*), partajare: doar proprietar/organizație.
2. *Content → New item → Developer credentials → OAuth 2.0 credentials*; adaugă Redirect URL-urile `http://localhost:4200` și URL-ul de Firebase Hosting.
3. În `environment.ts`: `arcgis.apiKey = ''`, `arcgis.oauthAppId = '<Client ID>'`, iar URL-ul `.../FeatureServer/0` în `wifiLayerUrl` / `sectoareLayerUrl` / `cellTowersLayerUrl`.
4. În panoul hărții apare *Conectare ArcGIS Online*. Până la conectare, Wi-Fi vine din GeoJSON-ul local, iar straturile private nu sunt încărcate. După conectare se încarcă Feature Service-urile și basemap-ul ArcGIS.

**2. Serviciu OGC (GeoServer, WFS)**: orice URL WFS din `environment.ts` devine `WFSLayer`, de ex.
`http://localhost:8080/geoserver/ows?service=WFS&typeName=signalmap:sectoare` (stratul trebuie publicat în EPSG:4326 sau 3857, cu CORS activat în GeoServer).

## Structură

```
src/app/
  core/        firebase.service.ts, map.service.ts, arcgis-auth.ts (OAuth ArcGIS)
  features/    map/, report/, admin/
  shared/
firebase/      firestore.rules, firestore.indexes.json
data/          GeoJSON
scripts/       seed
```

## Deploy

```bash
npm run build
npx firebase-tools deploy --only hosting,firestore
```

## Surse de date

- Wi-Fi public: OpenStreetMap (Overpass, `internet_access=wlan`), 354 obiecte, 28.11.2026. © OpenStreetMap contributors (ODbL).
- Antene: OpenCelliD (MCC 226). Sectoare: OSM / geo-spatial.org.
- Măsurători: seed sintetic (marcat `seed`), măsurători proprii (`manual`), raportări utilizatori (`live`).

## Echipa

[Birsan Alexandru-Vlad – GIS & Date] · [David Adrian-Mario – Frontend & UI/UX] · [Bolborea Gabriel – Firebase, Speed-Test & Moderare]
