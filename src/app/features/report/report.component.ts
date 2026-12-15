import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import esriConfig from '@arcgis/core/config';
import Point from '@arcgis/core/geometry/Point';
import Graphic from '@arcgis/core/Graphic';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import { environment } from '../../../environments/environment';
import { FirebaseService } from '../../core/firebase.service';

const BUCURESTI_CENTER: [number, number] = [26.1025, 44.4268];

const QUALITY_LABELS: Record<number, { title: string; color: string }> = {
  1: { title: '1 — Foarte slab (fără date / apeluri întrerupte)', color: 'text-red-600' },
  2: { title: '2 — Slab (încărcare lentă)', color: 'text-red-600' },
  3: { title: '3 — Mediu (utilizabil)', color: 'text-yellow-600' },
  4: { title: '4 — Bun (stabil)', color: 'text-green-600' },
  5: { title: '5 — Excelent (viteză maximă)', color: 'text-green-600' },
};

@Component({
  selector: 'app-report',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="mx-auto max-w-2xl p-4 sm:p-6">
      <div class="rounded-xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6">
        <div class="mb-5">
          <h1 class="text-xl font-semibold text-gray-900">Raportează calitatea semnalului</h1>
          <p class="mt-1 text-sm text-gray-600">
            Selectează locația prin GPS sau printr-un click pe hartă, apoi alege operatorul și calitatea conexiunii.
          </p>
        </div>

        <form (ngSubmit)="submit()" class="space-y-5">
          <!-- 1. Locație: GPS + Mini-hartă -->
          <div>
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label class="text-sm font-medium text-gray-700">1. Locația măsurătorii</label>
              <button
                type="button"
                (click)="useGps()"
                [disabled]="locating"
                class="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50"
              >
                @if (locating) {
                  Se detectează GPS...
                } @else {
                  Folosește locația mea GPS
                }
              </button>
            </div>

            <div
              #pickerMap
              class="h-64 w-full overflow-hidden rounded-lg border border-gray-300"
            ></div>

            <div class="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
              @if (lat !== null && lng !== null) {
                <span>
                  Coordonate selectate:
                  <strong class="font-mono text-gray-900">{{ lat.toFixed(5) }}, {{ lng.toFixed(5) }}</strong>
                </span>
              } @else {
                <span class="text-amber-700">
                  Dă click pe hartă sau apasă butonul GPS pentru a fixa punctul.
                </span>
              }
              <span>București</span>
            </div>

            @if (geoError) {
              <p class="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {{ geoError }}
              </p>
            }
          </div>

          <!-- 2. Operator & Tip rețea -->
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-gray-700">2. Operator</label>
              <div class="grid grid-cols-3 gap-2">
                @for (op of operators; track op) {
                  <button
                    type="button"
                    (click)="operator = op"
                    [class]="
                      operator === op
                        ? 'rounded-lg border border-blue-600 bg-blue-600 py-2 text-sm font-medium text-white'
                        : 'rounded-lg border border-gray-300 bg-white py-2 text-sm font-medium text-gray-700 hover:bg-gray-50'
                    "
                  >
                    {{ op }}
                  </button>
                }
              </div>
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-medium text-gray-700">3. Tip rețea</label>
              <div class="grid grid-cols-2 gap-2">
                @for (net of networkTypes; track net) {
                  <button
                    type="button"
                    (click)="networkType = net"
                    [class]="
                      networkType === net
                        ? 'rounded-lg border border-blue-600 bg-blue-600 py-2 text-sm font-medium text-white'
                        : 'rounded-lg border border-gray-300 bg-white py-2 text-sm font-medium text-gray-700 hover:bg-gray-50'
                    "
                  >
                    {{ net }}
                  </button>
                }
              </div>
            </div>
          </div>

          <!-- 3. Calitate semnal 1-5 -->
          <div>
            <label class="mb-1.5 block text-sm font-medium text-gray-700">
              4. Calitatea semnalului (1 – 5)
            </label>
            <div class="grid grid-cols-5 gap-2">
              @for (q of [1, 2, 3, 4, 5]; track q) {
                <button
                  type="button"
                  (click)="quality = q"
                  [class]="
                    quality === q
                      ? 'rounded-lg border border-gray-900 bg-gray-900 py-2 text-sm font-semibold text-white'
                      : 'rounded-lg border border-gray-300 bg-white py-2 text-sm font-medium text-gray-700 hover:bg-gray-50'
                  "
                >
                  {{ q }}
                </button>
              }
            </div>
            <p class="mt-1.5 text-xs font-medium" [class]="qualityInfo.color">
              {{ qualityInfo.title }}
            </p>
          </div>

          @if (error) {
            <p class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
          }

          @if (success) {
            <p class="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
              Măsurătoare salvată! Te redirecționăm către hartă...
            </p>
          }

          <div class="flex items-center justify-end gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              (click)="cancel()"
              class="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Anulează
            </button>
            <button
              type="submit"
              [disabled]="submitting || success"
              class="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {{ submitting ? 'Se salvează...' : 'Trimite raportul' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class ReportComponent implements OnInit, OnDestroy {
  @ViewChild('pickerMap', { static: true }) pickerMap!: ElementRef<HTMLDivElement>;

  private fb = inject(FirebaseService);
  private router = inject(Router);
  private view?: MapView;

  readonly operators: Array<'Digi' | 'Orange' | 'Vodafone'> = ['Digi', 'Orange', 'Vodafone'];
  readonly networkTypes: Array<'4G' | '5G'> = ['4G', '5G'];

  operator: 'Digi' | 'Orange' | 'Vodafone' = 'Digi';
  networkType: '4G' | '5G' = '4G';
  quality = 4;
  lat: number | null = null;
  lng: number | null = null;
  accuracyM: number | undefined = undefined;

  locating = false;
  submitting = false;
  success = false;
  geoError = '';
  error = '';

  get qualityInfo() {
    return QUALITY_LABELS[this.quality];
  }

  ngOnInit() {
    esriConfig.assetsPath = '/assets';
    if (environment.arcgis.apiKey) {
      esriConfig.apiKey = environment.arcgis.apiKey;
    }

    const map = new Map({
      basemap: environment.arcgis.apiKey ? 'streets-vector' : 'osm',
    });

    this.view = new MapView({
      container: this.pickerMap.nativeElement,
      map,
      center: BUCURESTI_CENTER,
      zoom: 12,
    });

    // 1. În ngOnInit() (linia ~230):
        this.view.on('click', (event) => {
      const { latitude, longitude } = event.mapPoint ?? {};
      if (latitude == null || longitude == null) return;
      this.geoError = '';
      this.accuracyM = undefined;
      this.setLocation(latitude, longitude, false);
    });
  }

  useGps() {
    this.geoError = '';
    if (!('geolocation' in navigator)) {
      this.geoError = 'Browserul nu suportă geolocalizarea. Alege punctul direct pe hartă.';
      return;
    }

    this.locating = true;
    navigator.geolocation.getCurrentPosition(
       (pos) => {
        this.locating = false;
        this.accuracyM = Math.round(pos.coords.accuracy);
        this.setLocation(pos.coords.latitude, pos.coords.longitude, true);
      },
      (err) => {
        this.locating = false;
        switch (err.code) {
          case err.PERMISSION_DENIED:
            this.geoError =
              'Permisiunea GPS a fost refuzată. Poți selecta locația printr-un click pe hartă.';
            break;
          case err.TIMEOUT:
            this.geoError = 'Localizarea GPS a expirat. Încearcă din nou sau alege pe hartă.';
            break;
          default:
            this.geoError = 'Nu s-a putut determina poziția GPS. Selectează punctul pe hartă.';
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  private setLocation(lat: number, lng: number, recenter: boolean) {
    this.lat = Number(lat.toFixed(6));
    this.lng = Number(lng.toFixed(6));

    if (!this.view) return;
    this.view.graphics.removeAll();
    this.view.graphics.add(
      new Graphic({
        geometry: new Point({ longitude: this.lng, latitude: this.lat }),
        symbol: {
          type: 'simple-marker',
          size: 11,
          color: [37, 99, 235, 0.95],
          outline: { color: 'white', width: 2 },
        } as any,
      })
    );

    if (recenter) {
      this.view.goTo({ center: [this.lng, this.lat], zoom: 15 });
    }
  }

  private isInsideBucharest(lat: number, lng: number): boolean {
    return lat >= 44.30 && lat <= 44.58 && lng >= 25.92 && lng <= 26.30;
  }

  async submit() {
    this.error = '';

    if (this.lat === null || this.lng === null) {
      this.error = 'Selectează mai întâi locația pe mini-hartă sau prin GPS.';
      return;
    }

    if (!this.isInsideBucharest(this.lat, this.lng)) {
      this.error = 'Coordonatele selectate sunt în afara zonei București.';
      return;
    }

    const uid = this.fb.auth.currentUser?.uid;    if (!uid) {
      this.error = 'Trebuie să fii autentificat pentru a trimite un raport.';
      return;
    }

    this.submitting = true;
    try {
            await this.fb.addMeasurement({
        uid,
        operator: this.operator,
        networkType: this.networkType,
        quality: this.quality,
        // coordonate rotunjite (~10 m) pentru confidențialitate
        lat: Number(this.lat.toFixed(4)),
        lng: Number(this.lng.toFixed(4)),
        accuracyM: this.accuracyM,
      });
      this.success = true;
      setTimeout(() => this.router.navigateByUrl('/'), 900);
    } catch (e: any) {
      this.error = e?.message || 'Nu s-a putut salva măsurătoarea. Verifică conexiunea.';
    } finally {
      this.submitting = false;
    }
  }

  cancel() {
    this.router.navigateByUrl('/');
  }

  ngOnDestroy() {
    this.view?.destroy();
  }
}