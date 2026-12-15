import { Injectable } from '@angular/core';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import GeoJSONLayer from '@arcgis/core/layers/GeoJSONLayer';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import WFSLayer from '@arcgis/core/layers/WFSLayer';
import Layer from '@arcgis/core/layers/Layer';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import PopupTemplate from '@arcgis/core/PopupTemplate';
import esriConfig from '@arcgis/core/config';
import { environment } from '../../environments/environment';
import { MeasurementDoc } from './firebase.service';
import { arcgisUser, canUseArcgisHostedLayers } from './arcgis-auth';

const BUCURESTI: { center: [number, number]; zoom: number } = {
  center: [26.1025, 44.4268],
  zoom: 11,
};

/** Strat vectorial interogabil: GeoJSON local, Feature Service ArcGIS sau WFS (GeoServer). */
type VectorLayer = GeoJSONLayer | FeatureLayer | WFSLayer;

/** URL de serviciu OGC WFS (ex. GeoServer)? */
function isWfsUrl(url: string): boolean {
  return /[?&]service=wfs\b/i.test(url) || /\/wfs\/?(\?|$)/i.test(url);
}

/**
 * Creează stratul potrivit pentru URL:
 *  - WFS (GeoServer): WFSLayer, numele stratului din parametrul typeName(s);
 *  - Feature Service ArcGIS: FeatureLayer, doar dacă avem acces (API key sau login OAuth).
 */
function createServiceLayer(url: string, props: Record<string, any>): VectorLayer | undefined {
  if (isWfsUrl(url)) {
    const u = new URL(url, window.location.href);
    const name = u.searchParams.get('typeNames') ?? u.searchParams.get('typeName') ?? undefined;
    ['typeName', 'typeNames', 'request'].forEach((p) => u.searchParams.delete(p));
    return new WFSLayer({ url: u.toString(), name, ...props });
  }
  if (!canUseArcgisHostedLayers()) return undefined;
  return new FeatureLayer({ url, ...props });
}

export type LayerKey = 'wifi' | 'measurements' | 'sectoare' | 'antene';

export interface MapFilters {
  operator: string; // '' = toate
  networkType: string; // '' = toate
  fee: string; // '' = toate
  wifiType: string; // '' = toate
  showSeed: boolean; // arată datele demo (seed)
}

export const DEFAULT_FILTERS: MapFilters = {
  operator: '',
  networkType: '',
  fee: '',
  wifiType: '',
  showSeed: true,
};

/** Culori pentru calitatea semnalului (1 = slab, 5 = excelent). */
export const QUALITY_COLORS: Record<number, string> = {
  1: '#b91c1c',
  2: '#ea580c',
  3: '#eab308',
  4: '#84cc16',
  5: '#16a34a',
};

@Injectable({ providedIn: 'root' })
export class MapService {
  view?: MapView;

  private layers: Partial<Record<LayerKey, Layer>> = {};
  private wifiLayer?: VectorLayer;
  private measurementsLayer?: FeatureLayer;
  private rawMeasurements: MeasurementDoc[] = [];
  private filters: MapFilters = { ...DEFAULT_FILTERS };
  private nextObjectId = 1;

  init(container: HTMLDivElement): MapView {
    esriConfig.assetsPath = '/assets';
    if (environment.arcgis.apiKey) {
      esriConfig.apiKey = environment.arcgis.apiKey;
    }

    this.layers = {};
    this.rawMeasurements = [];
    this.filters = { ...DEFAULT_FILTERS };

    const wifi = this.createWifiLayer();
    this.wifiLayer = wifi;
    this.layers.wifi = wifi;

    const operations: Layer[] = [];
    const sectoare = this.createOptionalLayer(
      environment.arcgis.sectoareLayerUrl,
      'Sectoare',
      {
        type: 'simple',
        symbol: {
          type: 'simple-fill',
          color: [0, 0, 0, 0],
          outline: { color: [75, 85, 99, 0.9], width: 1.2 },
        },
      }
    );
    if (sectoare) {
      this.layers.sectoare = sectoare;
      operations.push(sectoare);
    }
    const antene = this.createOptionalLayer(environment.arcgis.cellTowersLayerUrl, 'Antene (OpenCelliD)', {
      type: 'simple',
      symbol: { type: 'simple-marker', style: 'triangle', size: 7, color: [75, 85, 99, 0.8], outline: { color: 'white', width: 0.5 } },
    });
    if (antene) {
      this.layers.antene = antene;
      operations.push(antene);
    }
    operations.push(wifi);

    const map = new Map({
      // Basemap-ul ArcGIS cere API key sau o sesiune ArcGIS (OAuth); altfel OSM.
      basemap: environment.arcgis.apiKey || arcgisUser() ? 'streets-vector' : 'osm',
      layers: operations,
    });
    this.view = new MapView({
      container,
      map,
      center: BUCURESTI.center,
      zoom: BUCURESTI.zoom,
    });
    this.view.ui.move('zoom', 'top-right');

    this.initMeasurementsLayer(map);
    return this.view;
  }

  /** Straturile disponibile pentru comutatoare. */
  layerList(): { key: LayerKey; label: string; visible: boolean }[] {
    const labels: Record<LayerKey, string> = {
      wifi: 'Wi-Fi public',
      measurements: 'Măsurători semnal',
      sectoare: 'Sectoare',
      antene: 'Antene (OpenCelliD)',
    };
    return (Object.keys(labels) as LayerKey[])
      .filter((k) => !!this.layers[k])
      .map((k) => ({ key: k, label: labels[k], visible: this.layers[k]!.visible }));
  }

  setLayerVisible(key: LayerKey, visible: boolean) {
    const l = this.layers[key];
    if (l) l.visible = visible;
  }

  // ---------- Wi-Fi ----------

  private createWifiLayer(): VectorLayer {
    const popup = new PopupTemplate({
      title: '{name}',
      expressionInfos: [
        {
          name: 'feeLabel',
          title: 'Acces',
          expression:
            "When($feature.fee == 'no', 'Gratuit', $feature.fee == 'customers', 'Doar pentru clienți', $feature.fee == 'yes', 'Cu taxă', 'Necunoscut')",
        },
      ],
      content: [
        {
          type: 'fields',
          fieldInfos: [
            { fieldName: 'type', label: 'Tip' },
            { fieldName: 'expression/feeLabel', label: 'Acces' },
            { fieldName: 'address', label: 'Adresă' },
            { fieldName: 'opening_hours', label: 'Program' },
          ],
        },
      ],
    } as any);

    const renderer = {
      type: 'simple',
      symbol: {
        type: 'simple-marker',
        size: 7,
        color: [124, 58, 237, 0.85],
        outline: { color: 'white', width: 0.8 },
      },
    } as any;

    // Feature Service (ArcGIS Online) sau WFS (GeoServer) când e configurat și accesibil,
    // altfel GeoJSON local.
    if (environment.arcgis.wifiLayerUrl) {
      const remote = createServiceLayer(environment.arcgis.wifiLayerUrl, {
        title: 'Wi-Fi public',
        popupTemplate: popup,
        renderer,
      });
      if (remote) return remote;
    }
    return new GeoJSONLayer({
      url: 'assets/wifi_hotspots_clean.geojson',
      title: 'Wi-Fi public (local)',
      popupTemplate: popup,
      renderer,
    });
  }

  private createOptionalLayer(url: string | undefined, title: string, renderer: any): VectorLayer | undefined {
    if (!url) return undefined;
    return createServiceLayer(url, { title, renderer });
  }

  // ---------- Măsurători (Firestore → FeatureLayer client-side) ----------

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
        title: '{operator} · {networkType}',
        expressionInfos: [
          {
            name: 'srcLabel',
            title: 'Sursă',
            expression:
              "When($feature.source == 'seed', 'Date demo (seed)', $feature.source == 'live', 'Raportare utilizator', 'Măsurătoare proprie')",
          },
        ],
        content: [
          {
            type: 'fields',
            fieldInfos: [
              { fieldName: 'quality', label: 'Calitate (1–5)' },
              { fieldName: 'expression/srcLabel', label: 'Sursă' },
            ],
          },
        ],
      } as any),
      renderer: {
        type: 'unique-value',
        field: 'quality',
        uniqueValueInfos: [1, 2, 3, 4, 5].map((q) => ({
          value: q,
          label: String(q),
          symbol: {
            type: 'simple-marker',
            size: 9,
            color: QUALITY_COLORS[q],
            outline: { color: 'white', width: 1 },
          },
        })),
      } as any,
    });
    this.layers.measurements = this.measurementsLayer;
    map.add(this.measurementsLayer);
  }

  /** Primește măsurătorile din Firestore și le afișează (aplicând filtrele curente). */
  async updateMeasurements(items: MeasurementDoc[]): Promise<number> {
    this.rawMeasurements = items;
    return this.renderMeasurements();
  }

  private async renderMeasurements(): Promise<number> {
    const layer = this.measurementsLayer;
    if (!layer) return 0;
    const f = this.filters;
    const visible = this.rawMeasurements.filter(
      (m) =>
        (!f.operator || m.operator === f.operator) &&
        (!f.networkType || m.networkType === f.networkType) &&
        (f.showSeed || m.source !== 'seed')
    );

    await layer.when();
    // Ștergem tot și re-adăugăm cu ObjectID-uri noi (contor crescător, fără coliziuni).
    const oldIds = await layer.queryObjectIds({ where: '1=1' });
    const adds = visible.map(
      (m) =>
        new Graphic({
          geometry: new Point({ longitude: m.lng, latitude: m.lat }),
          attributes: {
            ObjectID: this.nextObjectId++,
            operator: m.operator,
            networkType: m.networkType,
            quality: m.quality,
            source: m.source,
          },
        })
    );
    await layer.applyEdits({
      deleteFeatures: oldIds.map((objectId) => ({ objectId })) as any,
      addFeatures: adds,
    });
    return visible.length;
  }

  // ---------- Filtre ----------

  /** Aplică filtrele pe ambele straturi; întoarce numărul de elemente afișate. */
  async setFilters(f: MapFilters): Promise<{ wifi: number; measurements: number }> {
    this.filters = { ...f };

    const clauses: string[] = [];
    if (f.fee) clauses.push(`fee = '${f.fee}'`);
    if (f.wifiType) clauses.push(`type = '${f.wifiType}'`);
    if (this.wifiLayer) {
      this.wifiLayer.definitionExpression = clauses.length ? clauses.join(' AND ') : '';
    }

    const measurements = await this.renderMeasurements();
    let wifi = 0;
    try {
      if (this.wifiLayer) {
        await this.wifiLayer.when();
        wifi = await this.wifiLayer.queryFeatureCount();
      }
    } catch {
      wifi = 0;
    }
    return { wifi, measurements };
  }
}