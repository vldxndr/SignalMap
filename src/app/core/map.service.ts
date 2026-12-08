import { Injectable } from '@angular/core';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import GeoJSONLayer from '@arcgis/core/layers/GeoJSONLayer';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import PopupTemplate from '@arcgis/core/PopupTemplate';
import esriConfig from '@arcgis/core/config';
import { environment } from '../../environments/environment';
import { Measurement } from './firebase.service';

const BUCURESTI: { center: [number, number]; zoom: number } = { center: [26.1025, 44.4268], zoom: 11 };

@Injectable({ providedIn: 'root' })
export class MapService {
  view?: MapView;
  private measurementsLayer?: FeatureLayer;

  init(container: HTMLDivElement): MapView {
    esriConfig.assetsPath = '/assets';
    if (environment.arcgis.apiKey) {
      esriConfig.apiKey = environment.arcgis.apiKey;
    }

    const wifiPopup = new PopupTemplate({
      title: '{name}',
      content: [
        {
          type: 'fields',
          fieldInfos: [
            { fieldName: 'type', label: 'Tip' },
            { fieldName: 'fee', label: 'Acces' },
            { fieldName: 'address', label: 'Adresă' },
            { fieldName: 'opening_hours', label: 'Program' },
          ],
        },
      ],
    });

    // Strat Wi-Fi: Feature Layer din ArcGIS Online când e configurat,
    // altfel fișierul GeoJSON local (fallback pentru dezvoltare).
    const wifiLayer = environment.arcgis.wifiLayerUrl
      ? new FeatureLayer({ url: environment.arcgis.wifiLayerUrl, title: 'Wi-Fi public', popupTemplate: wifiPopup })
      : new GeoJSONLayer({
          url: 'assets/wifi_hotspots_clean.geojson',
          title: 'Wi-Fi public (local)',
          popupTemplate: wifiPopup,
        });

    const map = new Map({ basemap: environment.arcgis.apiKey ? 'streets-vector' : 'osm', layers: [wifiLayer] });
    this.view = new MapView({ container, map, center: BUCURESTI.center, zoom: BUCURESTI.zoom });

    this.initMeasurementsLayer(map);
    return this.view;
  }

  /** FeatureLayer client-side, populat din Firestore (source: graphics). */
  private initMeasurementsLayer(map: Map) {
    this.measurementsLayer = new FeatureLayer({
      title: 'Măsurători semnal',
      source: [],
      objectIdField: 'ObjectID',
      geometryType: 'point',
      spatialReference: { wkid: 4326 },
      fields: [
        { name: 'ObjectID', type: 'oid' },
        { name: 'operator', type: 'string' },
        { name: 'networkType', type: 'string' },
        { name: 'quality', type: 'integer' },
        { name: 'source', type: 'string' },
      ],
      popupTemplate: new PopupTemplate({
        title: 'Măsurătoare {operator} {networkType}',
        content: 'Calitate: {quality}/5 · Sursă: {source}',
      }),
      renderer: {
        type: 'simple',
        symbol: { type: 'simple-marker', size: 8, color: [0, 120, 200, 0.8], outline: { color: 'white', width: 1 } },
      } as any,
    });
    map.add(this.measurementsLayer);
  }

  async updateMeasurements(items: (Measurement & { id: string })[]) {
    if (!this.measurementsLayer) return;
    const existing = await this.measurementsLayer.queryFeatures({ where: '1=1', returnGeometry: false });
    const adds = items.map(
      (m, i) =>
        new Graphic({
          geometry: new Point({ longitude: m.lng, latitude: m.lat }),
          attributes: { ObjectID: i + 1, operator: m.operator, networkType: m.networkType, quality: m.quality, source: m.source },
        })
    );
    await this.measurementsLayer.applyEdits({
      deleteFeatures: existing.features,
      addFeatures: adds,
    });
  }
}
