# De Gregorio Spaces — Admin

Pannello di gestione minimal per uso quotidiano dello showroom **De Gregorio Spaces** (`admin.degregoriospaces.it`), pensato per girare su un sito Netlify separato dal sito pubblico.

## Sezioni incluse
- **Outlet:** ricerca, filtri per categoria e stato, cambio rapido stato (`Disponibile`, `Venduto`, `Nascosto`), evidenza in homepage, creazione/modifica/eliminazione prodotti, calcolo automatico `% sconto` e upload foto con compressione automatica lato browser (max 1600px, WebP/JPEG).
- **Hero Homepage:** modifica foto, titoli, sottotitoli, CTA e riordino delle slide.
- **Showroom & Avvisi:** barra avviso temporaneo con anteprima live, orari, nota parcheggio, telefono ed email.

## Avvio in locale

```bash
npm install
npm run dev
```

Apri `http://localhost:5174`.
Senza `VITE_API_BASE_URL`, l'app parte automaticamente in **modalità locale** (salva in `localStorage` partendo dai contenuti reali del sito; password demo: `admin`).

## Deploy su Netlify (sito separato)

1. Crea un nuovo sito Netlify collegato a questa repository (`npm run build` → `dist`).
2. Collega il sottodominio (es. `admin.degregoriospaces.it`).
3. Imposta le variabili d'ambiente su Netlify:
   - `VITE_API_BASE_URL` = URL del sito pubblico dove espone le Netlify Functions `/api/*` (es. `https://degregoriospaces.it`)
   - `VITE_PUBLIC_SITE_URL` = `https://degregoriospaces.it` (o `https://degregoriospaces.netlify.app`)

## Contratto API atteso dal sito pubblico
- `POST /api/admin/login` `{ password }` → `{ token }`
- `GET /api/content` → `SiteContentPayload`
- `PUT /api/admin/content` (Bearer token) → salva JSON su Netlify Blobs
- `POST /api/admin/media` (Bearer token, body binario immagine) → `{ url }`
