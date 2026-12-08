# Servare

Servare (Latin: *to keep, to save*): a private, local-first app for **savings (gullaks)** and **debts** (money I owe / money owed to me / gratitude). Choose Savings only, Debt tracker only, or Both on first run (changeable in Settings). Next.js (static export) + TypeScript + Tailwind v4 + shadcn-style components + Dexie/IndexedDB + Recharts. No backend, no accounts, works offline as an installable PWA.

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

## Savings (Gullak)
Pots with optional targets, a savings ledger (deposit/withdraw, balance derived from entries, withdrawals can't exceed balance), daily streak, milestones (25/50/75/100%), quick one-tap stash with Undo, confetti and haptics. Included in backup/restore and CSV export.

UI: shadcn-style components on Radix, plus an adapted Evil Buttons 3D button (Apache-2.0) in `src/components/ui/evil-button.tsx`.
