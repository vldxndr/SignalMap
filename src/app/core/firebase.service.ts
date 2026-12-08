import { Injectable } from '@angular/core';
import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, User } from 'firebase/auth';
import { getFirestore, Firestore, collection, addDoc, doc, setDoc, getDoc, onSnapshot, query, where, serverTimestamp, Unsubscribe } from 'firebase/firestore';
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
}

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
    const snap = await getDoc(doc(this.db, 'users', uid));
    return (snap.data()?.['role'] as 'user' | 'admin') ?? 'user';
  }

  async register(email: string, password: string): Promise<void> {
    const cred = await createUserWithEmailAndPassword(this.auth, email, password);
    await setDoc(doc(this.db, 'users', cred.user.uid), {
      email,
      displayName: email.split('@')[0],
      role: 'user',
      createdAt: serverTimestamp(),
    });
  }

  login(email: string, password: string) {
    return signInWithEmailAndPassword(this.auth, email, password);
  }

  logout() {
    return signOut(this.auth);
  }

  /** Ascultă în timp real măsurătorile vizibile. */
  watchMeasurements(cb: (items: (Measurement & { id: string })[]) => void): Unsubscribe {
    const q = query(collection(this.db, 'measurements'), where('status', '==', 'visible'));
    return onSnapshot(q, (snap) =>
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Measurement) })))
    );
  }

  async addMeasurement(m: Omit<Measurement, 'source' | 'status'>): Promise<void> {
    await addDoc(collection(this.db, 'measurements'), {
      ...m,
      source: 'live',
      status: 'visible',
      createdAt: serverTimestamp(),
    });
  }
}
