# Debt & Gratitude Ledger

Local-first, two-way personal obligation tracker (money I owe / money owed to me). Next.js (static export) + TypeScript + Tailwind v4 + shadcn-style components + Dexie/IndexedDB + Recharts. No backend, no accounts, works offline as an installable PWA.

```bash
npm install
npm run dev        # development
npm test           # ledger/backup/CSV logic tests (vitest + fake-indexeddb)
npm run build      # static export to ./out + generates the offline service worker
npm run serve      # serve ./out on http://localhost:3000
```

## Architecture
- `src/lib/db/` Dexie schema (`index.ts`), all mutations (`ops.ts`), backup/restore (`backup.ts`), demo data (`demo.ts`)
- `src/lib/ledger.ts` pure calculations: outstanding is always derived from ledger entries, in integer paise
- `src/lib/money.ts` paise parsing and Indian-grouped formatting (₹1,00,000)
- `src/hooks/use-ledger.tsx` one live query; every write re-renders all screens immediately
- `scripts/build-sw.mjs` post-build: precaches every exported file into `out/sw.js`

## Rules
Amount changes after creation go through the audited **Adjust balance** flow; repayments cannot exceed the outstanding balance; write-off is a separate ledger type and never counts as repaid/received; no netting between directions.
