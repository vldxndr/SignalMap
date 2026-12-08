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
| API key ArcGIS + URL-uri Feature Layers | `src/environments/environment.ts` |
| Reguli Firestore | `firebase/firestore.rules` |
| Date Wi-Fi (354 puncte, OSM) | `data/wifi_hotspots_clean.geojson` |
| Seed măsurători sintetice (`source = seed`) | `scripts/seed_measurements.py` |

## Structură

```
src/app/
  core/        firebase.service.ts, map.service.ts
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
