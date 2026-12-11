# Glow Ritual

Osobný priestor na jednoduchú starostlivosť o pleť. Slovenčina je predvolená, angličtina je prepínač. Účet tu nie je. Denník a fotky ostávajú v tomto prehliadači.

## Lokálny beh

```bash
npm install
npm run dev
```

Aplikácia beží na `http://localhost:3000`. Testy dátumu a opatrnosti pri vôni:

```bash
npm test
```

## Nasadenie na Vercel

Projekt je Next.js aplikácia. Na Verceli nastav premenné z `.env.example`:

- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` — kľúče Web Push. Súkromný kľúč nepatrí do prehliadača.
- `CRON_SECRET` — kontrola volania `/api/cron/reminders`.
- `BLOB_READ_WRITE_TOKEN` — na Verceli povinný. Odbery pripomienok sa ukladajú ako súkromný blob. Bez neho pripomienky vrátia chybu a nič nepredstierajú.
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` — voliteľné. Aplikácia si verejný kľúč pýta z `/api/push/public-key`.

Verejný a súkromný VAPID kľúč vygeneruješ raz, napríklad `npx web-push generate-vapid-keys`, a uložíš ich do prostredia. Do gitu nepatria.

Plánovač v `vercel.json` kontroluje pripomienky každých 15 minút s rozptylom. Doručenie je pokus v okne 45 minút po zvolenom čase, nie presný budík. Na pláne Hobby to takto prejde. Minútový cron by nasadenie zastavil.

Lokálne sa odbery ukladajú do `data/push-store.json`. Tento priečinok nie je v gite.

## Inštalácia na iPhone

V Safari ťukni na Zdieľať, potom Pridať na plochu, a potvrď názov Glow Ritual. Stránka sa sama nenainštaluje. Pripomienky na iPhone fungujú až v takto pridanej aplikácii, od iOS 16.4.

## Čo aplikácia nerobí

- Nevymýšľa zloženie. Chýbajúce údaje ostávajú ako „Údaje na potvrdenie“.
- Nesľubuje liečbu ani účinok LED. Časovač nenahrádza poistky prístroja.
- Neposiela falošné pripomienky časovačom stránky. Keď server alebo povolenie chýba, povie to.
- Nedrží denník na serveri. Iný telefón, zmazanie dát webu alebo odobratie aplikácie poznámky a fotky zmaže.

## Produkty

Názov a značka sa hľadajú v Open Beauty Facts podľa mena alebo čiarového kódu. Keď produkt v katalógu nie je, alebo nemá zloženie, doplníš údaje zo štítku — vrátane fotky zloženia. Pred OCR vyberieš rám okolo INCI; text sa čistí na sekciu Ingredients/Zloženie. OCR beží v prehliadači (Tesseract.js); fotka štítku sa na server neposiela.
