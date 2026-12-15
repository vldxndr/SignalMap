import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Unsubscribe } from 'firebase/firestore';
import { FirebaseService } from '../../core/firebase.service';
import { arcgisOAuthEnabled, arcgisSignIn, arcgisSignOut, arcgisUser } from '../../core/arcgis-auth';
import { DEFAULT_FILTERS, LayerKey, MapFilters, MapService, QUALITY_COLORS } from '../../core/map.service';

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [FormsModule, RouterLink],
  styles: [`:host { display: block; height: 100%; }`],
  template: `
    <div class="relative h-full w-full">
      <div #mapDiv class="absolute inset-0"></div>

      <button
        type="button"
        (click)="panelOpen = !panelOpen"
        class="absolute left-3 top-3 z-10 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 shadow-md hover:bg-gray-50"
      >
        {{ panelOpen ? 'Ascunde filtrele' : 'Filtre și straturi' }}
      </button>

      @if (panelOpen) {
        <aside
          class="absolute left-3 top-14 z-10 max-h-[calc(100%-5rem)] w-72 space-y-4 overflow-y-auto rounded-xl border border-gray-200 bg-white p-4 text-sm shadow-lg"
        >
          <section class="space-y-3">
            <h2 class="font-semibold text-gray-900">Măsurători de semnal</h2>

            <label class="block">
              <span class="mb-1 block text-gray-700">Operator</span>
              <select
                [(ngModel)]="filters.operator"
                (ngModelChange)="applyFilters()"
                class="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5"
              >
                <option value="">Toți operatorii</option>
                <option value="Digi">Digi</option>
                <option value="Orange">Orange</option>
                <option value="Vodafone">Vodafone</option>
              </select>
            </label>

            <label class="block">
              <span class="mb-1 block text-gray-700">Tip rețea</span>
              <select
                [(ngModel)]="filters.networkType"
                (ngModelChange)="applyFilters()"
                class="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5"
              >
                <option value="">4G și 5G</option>
                <option value="4G">4G</option>
                <option value="5G">5G</option>
              </select>
            </label>

            <label class="flex items-center gap-2 text-gray-700">
              <input type="checkbox" [(ngModel)]="filters.showSeed" (ngModelChange)="applyFilters()" />
              Include datele demo (seed)
            </label>
          </section>

          <section class="space-y-3 border-t border-gray-100 pt-4">
            <h2 class="font-semibold text-gray-900">Wi-Fi public</h2>

            <label class="block">
              <span class="mb-1 block text-gray-700">Acces</span>
              <select
                [(ngModel)]="filters.fee"
                (ngModelChange)="applyFilters()"
                class="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5"
              >
                <option value="">Toate</option>
                <option value="no">Gratuit</option>
                <option value="customers">Doar pentru clienți</option>
                <option value="yes">Cu taxă</option>
                <option value="necunoscut">Necunoscut</option>
              </select>
            </label>

            <label class="block">
              <span class="mb-1 block text-gray-700">Tip locație</span>
              <select
                [(ngModel)]="filters.wifiType"
                (ngModelChange)="applyFilters()"
                class="w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5"
              >
                <option value="">Toate tipurile</option>
                @for (t of wifiTypes; track t) {
                  <option [value]="t">{{ t }}</option>
                }
              </select>
            </label>
          </section>

          <section class="space-y-2 border-t border-gray-100 pt-4">
            <h2 class="font-semibold text-gray-900">Straturi</h2>
            @for (l of layerList; track l.key) {
              <label class="flex items-center gap-2 text-gray-700">
                <input type="checkbox" [checked]="l.visible" (change)="toggleLayer(l.key, $any($event.target).checked)" />
                {{ l.label }}
              </label>
            }
          </section>

          @if (oauthEnabled) {
            <section class="space-y-2 border-t border-gray-100 pt-4">
              <h2 class="font-semibold text-gray-900">ArcGIS Online</h2>
              @if (arcgisUser) {
                <p class="text-gray-700">Conectat ca <strong>{{ arcgisUser }}</strong>; straturile private sunt încărcate.</p>
                <button
                  type="button"
                  (click)="arcgisLogout()"
                  class="w-full rounded-lg border border-gray-300 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50"
                >
                  Deconectare ArcGIS
                </button>
              } @else {
                <p class="text-xs text-gray-500">
                  Straturile publicate în ArcGIS Online (Feature Service privat) necesită autentificare.
                </p>
                <button
                  type="button"
                  (click)="arcgisLogin()"
                  class="w-full rounded-lg bg-gray-900 px-3 py-1.5 font-medium text-white hover:bg-gray-700"
                >
                  Conectare ArcGIS Online
                </button>
                @if (arcgisError) {
                  <p class="rounded-lg bg-amber-50 px-2 py-1.5 text-xs text-amber-800">{{ arcgisError }}</p>
                }
              }
            </section>
          }

          <section class="space-y-2 border-t border-gray-100 pt-4">
            <h2 class="font-semibold text-gray-900">Legendă</h2>
            <div class="flex items-center gap-2 text-gray-700">
              <span class="inline-block h-3 w-3 rounded-full" style="background:#7c3aed"></span>
              Hotspot Wi-Fi
            </div>
            <p class="text-gray-700">Calitate semnal</p>
            <div class="flex items-center gap-1">
              @for (q of qualities; track q) {
                <span
                  class="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium text-white"
                  [style.background]="colors[q]"
                  >{{ q }}</span
                >
              }
            </div>
            <p class="text-xs text-gray-500">1 = foarte slab · 5 = excelent</p>
          </section>

          <section class="border-t border-gray-100 pt-4 text-gray-700">
            <p>
              Afișate: <strong>{{ counts.wifi }}</strong> hotspot-uri Wi-Fi,
              <strong>{{ counts.measurements }}</strong> măsurători
            </p>
            @if (dbError) {
              <p class="mt-2 rounded-lg bg-amber-50 px-2 py-1.5 text-xs text-amber-800">{{ dbError }}</p>
            }
            <button
              type="button"
              (click)="resetFilters()"
              class="mt-3 w-full rounded-lg border border-gray-300 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50"
            >
              Resetează filtrele
            </button>
          </section>
        </aside>
      }

      <a
        routerLink="/raporteaza"
        class="absolute bottom-8 right-4 z-10 rounded-full bg-blue-600 px-5 py-3 text-sm font-medium text-white shadow-lg hover:bg-blue-700"
      >
        + Raportează semnal
      </a>
    </div>
  `,
})
export class MapComponent implements OnInit, OnDestroy {
  @ViewChild('mapDiv', { static: true }) mapDiv!: ElementRef<HTMLDivElement>;
  private unsub?: Unsubscribe;

  filters: MapFilters = { ...DEFAULT_FILTERS };
  panelOpen = true;
  counts = { wifi: 0, measurements: 0 };
  dbError = '';
  layerList: { key: LayerKey; label: string; visible: boolean }[] = [];

  readonly oauthEnabled = arcgisOAuthEnabled();
  arcgisUser = arcgisUser();
  arcgisError = '';

  readonly qualities = [1, 2, 3, 4, 5];
  readonly colors = QUALITY_COLORS;
  readonly wifiTypes = [
    'cafenea',
    'restaurant',
    'fast-food',
    'bar/pub',
    'cazare',
    'biblioteca',
    'centru comunitar',
    'clinica',
    'magazin',
    'magazin/servicii',
    'birou',
    'necunoscut',
  ];

  constructor(private maps: MapService, private fb: FirebaseService) {}

  ngOnInit() {
    this.maps.init(this.mapDiv.nativeElement);
    this.layerList = this.maps.layerList();
    this.applyFilters();

    try {
      this.unsub = this.fb.watchMeasurements(
        async (items) => {
          this.dbError = '';
          this.counts.measurements = await this.maps.updateMeasurements(items);
        },
        () => (this.dbError = 'Nu s-au putut încărca măsurătorile din Firestore (verifică configurarea și regulile).')
      );
    } catch (e) {
      console.warn('Firestore indisponibil (verifică configurarea Firebase):', e);
    }
  }

  private filterSeq = 0;

  async applyFilters() {
    // Doar ultima filtrare cerută actualizează contoarele (evită rezultate vechi sosite târziu).
    const id = ++this.filterSeq;
    const result = await this.maps.setFilters({ ...this.filters });
    if (id === this.filterSeq) this.counts = result;
  }

  resetFilters() {
    this.filters = { ...DEFAULT_FILTERS };
    this.applyFilters();
  }

  toggleLayer(key: LayerKey, visible: boolean) {
    this.maps.setLayerVisible(key, visible);
    const item = this.layerList.find((l) => l.key === key);
    if (item) item.visible = visible;
  }

  async arcgisLogin() {
    this.arcgisError = '';
    try {
      // Fluxul OAuth face redirect către ArcGIS Online și revine în aplicație;
      // la revenire main.ts preia sesiunea și harta încarcă straturile private.
      await arcgisSignIn();
      window.location.reload();
    } catch (e) {
      console.warn('Autentificare ArcGIS eșuată:', e);
      this.arcgisError = 'Autentificarea ArcGIS nu a reușit (verifică Client ID-ul și Redirect URL-ul).';
    }
  }

  arcgisLogout() {
    arcgisSignOut();
  }

  ngOnDestroy() {
    this.unsub?.();
    this.maps.view?.destroy();
  }
}