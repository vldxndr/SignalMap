import { Injectable } from '@angular/core';
import { initializeApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  Firestore,
  collection,
  addDoc,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Measurement {
  uid: string;
  operator: 'Digi' | 'Orange' | 'Vodafone';
  networkType: '4G' | '5G';
  quality: number; // 1-5
  downloadMbps?: number;
  pingMs?: number;
  lat: number;
  lng: number;
  accuracyM?: number;
  source: 'seed' | 'manual' | 'live';
  status: 'visible' | 'flagged' | 'removed';
  createdAt?: any;
}

export type MeasurementDoc = Measurement & { id: string };

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private app: FirebaseApp = initializeApp(environment.firebase);
  readonly auth: Auth = getAuth(this.app);
  readonly db: Firestore = getFirestore(this.app);

  readonly user$ = new BehaviorSubject<User | null>(null);
  readonly role$ = new BehaviorSubject<'user' | 'admin' | null>(null);

  constructor() {
    onAuthStateChanged(this.auth, async (u) => {
      this.user$.next(u);
      this.role$.next(u ? await this.loadRole(u.uid) : null);
    });
  }

  private async loadRole(uid: string): Promise<'user' | 'admin'> {
    try {
      const snap = await getDoc(doc(this.db, 'users', uid));
      return (snap.data()?.['role'] as 'user' | 'admin') ?? 'user';
    } catch {
      return 'user';
    }
  }

  async register(email: string, password: string): Promise<void> {
    const cred = await createUserWithEmailAndPassword(this.auth, email, password);
    await setDoc(doc(this.db, 'users', cred.user.uid), {
      email,
      displayName: email.split('@')[0],
      role: 'user',
      createdAt: serverTimestamp(),
    });
    this.role$.next('user');
  }

  login(email: string, password: string) {
    return signInWithEmailAndPassword(this.auth, email, password);
  }

  logout() {
    return signOut(this.auth);
  }

  /** Ascultă în timp real măsurătorile vizibile. */
  watchMeasurements(
    cb: (items: MeasurementDoc[]) => void,
    onError?: (e: unknown) => void
  ): Unsubscribe {
    const q = query(collection(this.db, 'measurements'), where('status', '==', 'visible'));
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Measurement) }))),
      (err) => onError?.(err)
    );
  }

  /** Pentru moderare: ultimele măsurători, indiferent de status. */
  watchLatestMeasurements(
    cb: (items: MeasurementDoc[]) => void,
    max = 100,
    onError?: (e: unknown) => void
  ): Unsubscribe {
    const q = query(collection(this.db, 'measurements'), orderBy('createdAt', 'desc'), limit(max));
    return onSnapshot(
      q,
      (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Measurement) }))),
      (err) => onError?.(err)
    );
  }

  async addMeasurement(m: Omit<Measurement, 'source' | 'status' | 'createdAt'>): Promise<void> {
    // Firestore nu acceptă valori undefined: le eliminăm.
    const clean = Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined));
    await addDoc(collection(this.db, 'measurements'), {
      ...clean,
      source: 'live',
      status: 'visible',
      createdAt: serverTimestamp(),
    });
  }

  setMeasurementStatus(id: string, status: 'visible' | 'flagged' | 'removed') {
    return updateDoc(doc(this.db, 'measurements', id), { status });
  }

  deleteMeasurement(id: string) {
    return deleteDoc(doc(this.db, 'measurements', id));
  }
}