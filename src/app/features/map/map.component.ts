import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Unsubscribe } from 'firebase/firestore';
import { FirebaseService } from '../../core/firebase.service';
import { MapService } from '../../core/map.service';

@Component({
  selector: 'app-map',
  standalone: true,
  template: `<div #mapDiv class="h-full w-full"></div>`,
  styles: [`:host { display: block; height: 100%; }`],
})
export class MapComponent implements OnInit, OnDestroy {
  @ViewChild('mapDiv', { static: true }) mapDiv!: ElementRef<HTMLDivElement>;
  private unsub?: Unsubscribe;

  constructor(private maps: MapService, private fb: FirebaseService) {}

  ngOnInit() {
    this.maps.init(this.mapDiv.nativeElement);
    try {
      this.unsub = this.fb.watchMeasurements((items) => this.maps.updateMeasurements(items));
    } catch (e) {
      console.warn('Firestore indisponibil (verifică configurarea Firebase):', e);
    }
  }

  ngOnDestroy() {
    this.unsub?.();
    this.maps.view?.destroy();
  }
}
