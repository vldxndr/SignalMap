"""
Generează măsurători SINTETICE (source = "seed") pentru demo.
Reguli plauzibile: calitate mai bună în apropierea antenelor / centrului,
mai slabă la periferie. Datele sunt marcate explicit ca seed.

Rulare:
  pip install firebase-admin
  python scripts/seed_measurements.py --key serviceAccount.json --n 180
  (sau --dry-run pentru a scrie doar scripts/seed_preview.json)
"""
import argparse, json, math, random

CENTER = (26.1025, 44.4268)  # lon, lat
OPERATORS = ['Digi', 'Orange', 'Vodafone']

def km(lon, lat):
    return math.hypot((lon - CENTER[0]) * 80.0, (lat - CENTER[1]) * 111.0)

def make(n, seed=42):
    random.seed(seed)
    out = []
    for _ in range(n):
        r = abs(random.gauss(0, 5.0))          # km față de centru
        a = random.uniform(0, 2 * math.pi)
        lon = CENTER[0] + (r * math.cos(a)) / 80.0
        lat = CENTER[1] + (r * math.sin(a)) / 111.0
        base = 5 - min(km(lon, lat) / 6.0, 2.0)   # mai slab spre periferie
        q = max(1, min(5, round(base + random.gauss(0, 0.9))))
        net = '5G' if (random.random() < 0.35 and q >= 3) else '4G'
        out.append({
            'uid': 'seed',
            'operator': random.choice(OPERATORS),
            'networkType': net,
            'quality': int(q),
            'lat': round(lat, 4), 'lng': round(lon, 4),   # coordonate rotunjite (~10 m)
            'source': 'seed', 'status': 'visible',
        })
    return out

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--n', type=int, default=180)
    ap.add_argument('--key')
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    data = make(args.n)
    if args.dry_run or not args.key:
        json.dump(data, open('scripts/seed_preview.json', 'w'), indent=1)
        print(f'{len(data)} măsurători scrise în scripts/seed_preview.json')
    else:
        import firebase_admin
        from firebase_admin import credentials, firestore
        firebase_admin.initialize_app(credentials.Certificate(args.key))
        db = firestore.client()
        for m in data:
            db.collection('measurements').add({**m, 'createdAt': firestore.SERVER_TIMESTAMP})
        print(f'{len(data)} măsurători încărcate în Firestore')
