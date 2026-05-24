# KIA

Aplikasi web ringan untuk memantau kesehatan ibu dan anak.

## Stack

- Vite + React
- Tailwind CSS
- DaisyUI
- Firebase Authentication + Cloud Firestore
- Netlify deployment

## Firebase

1. Buat project di Firebase Console.
2. Aktifkan Authentication dengan provider Email/Password.
3. Buat Cloud Firestore database.
4. Publish security rules dari file `firestore.rules`.
5. Publish Firestore indexes dari file `firestore.indexes.json`.
6. Tambahkan environment variable berikut di lokal dan Netlify:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Untuk lokal, buat file `.env.local` dari `.env.example`.

Collection Firestore yang dipakai:

- `careCards`
- `careChecklists`
- `careChecklistItems`
- `careCardComments`
- `careCardActivities`
- `mpasiRecipes`

Data perawatan menyimpan `userId` dari Firebase Auth. Resep MPASI bersifat public read-only melalui rules.

Deploy rules dan indexes dengan Firebase CLI:

```bash
firebase deploy --only firestore
```

Jika belum memakai Firebase CLI, salin isi `firestore.rules` ke Firestore Rules di Firebase Console, lalu buat index sesuai `firestore.indexes.json` saat Firebase menampilkan prompt index.

## Netlify Auto Deploy

Build setting:

- Build command: `npm run build`
- Publish directory: `dist`

Environment variables yang wajib di Netlify:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

File `netlify.toml` sudah disiapkan untuk build Vite dan SPA fallback routing.

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```
