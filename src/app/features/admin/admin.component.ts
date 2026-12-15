import { Component, OnDestroy, OnInit } from '@angular/core';
import { Unsubscribe } from 'firebase/firestore';
import { FirebaseService, MeasurementDoc } from '../../core/firebase.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  template: `
    <section class="mx-auto max-w-5xl p-4 sm:p-6">
      <h1 class="text-xl font-semibold text-gray-900">Moderare măsurători</h1>
      <p class="mt-1 text-sm text-gray-600">
        Ultimele {{ items.length }} raportări. Marchează sau elimină datele false ori abuzive.
      </p>

      @if (error) {
        <p class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
      }

      <div class="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table class="w-full text-left text-sm">
          <thead class="bg-gray-50 text-gray-600">
            <tr>
              <th class="px-3 py-2 font-medium">Data</th>
              <th class="px-3 py-2 font-medium">Operator</th>
              <th class="px-3 py-2 font-medium">Rețea</th>
              <th class="px-3 py-2 font-medium">Calitate</th>
              <th class="px-3 py-2 font-medium">Sursă</th>
              <th class="px-3 py-2 font-medium">Status</th>
              <th class="px-3 py-2 font-medium">Acțiuni</th>
            </tr>
          </thead>
          <tbody>
            @for (m of items; track m.id) {
              <tr class="border-t border-gray-100">
                <td class="px-3 py-2 text-gray-600">{{ formatDate(m) }}</td>
                <td class="px-3 py-2">{{ m.operator }}</td>
                <td class="px-3 py-2">{{ m.networkType }}</td>
                <td class="px-3 py-2">{{ m.quality }}/5</td>
                <td class="px-3 py-2">{{ m.source }}</td>
                <td class="px-3 py-2">{{ m.status }}</td>
                <td class="px-3 py-2">
                  <div class="flex flex-wrap gap-2">
                    @if (m.status !== 'visible') {
                      <button type="button" (click)="setStatus(m, 'visible')" class="rounded border border-gray-300 px-2 py-1 hover:bg-gray-50">Restabilește</button>
                    }
                    @if (m.status === 'visible') {
                      <button type="button" (click)="setStatus(m, 'flagged')" class="rounded border border-amber-300 px-2 py-1 text-amber-800 hover:bg-amber-50">Marchează</button>
                    }
                    <button type="button" (click)="remove(m)" class="rounded border border-red-300 px-2 py-1 text-red-700 hover:bg-red-50">Șterge</button>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="px-3 py-6 text-center text-gray-500">Nu există raportări încă.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class AdminComponent implements OnInit, OnDestroy {
  items: MeasurementDoc[] = [];
  error = '';
  private unsub?: Unsubscribe;

  constructor(private fb: FirebaseService) {}

  ngOnInit() {
    this.unsub = this.fb.watchLatestMeasurements(
      (items) => (this.items = items),
      100,
      () => (this.error = 'Nu s-au putut încărca raportările (verifică regulile Firestore).')
    );
  }

  ngOnDestroy() {
    this.unsub?.();
  }

  formatDate(m: MeasurementDoc): string {
    const d = m.createdAt?.toDate?.();
    return d ? d.toLocaleString('ro-RO', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  }

  async setStatus(m: MeasurementDoc, status: 'visible' | 'flagged' | 'removed') {
    this.error = '';
    try {
      await this.fb.setMeasurementStatus(m.id, status);
    } catch {
      this.error = 'Acțiunea a eșuat. Ai rol de administrator?';
    }
  }

  async remove(m: MeasurementDoc) {
    if (!window.confirm('Ștergi definitiv această măsurătoare?')) return;
    this.error = '';
    try {
      await this.fb.deleteMeasurement(m.id);
    } catch {
      this.error = 'Ștergerea a eșuat. Ai rol de administrator?';
    }
  }
}