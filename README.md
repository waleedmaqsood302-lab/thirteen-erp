# Thirteen ERP & POS

Next.js 16 + Prisma + PostgreSQL. Admin dashboard (`/dashboard`) and salesman POS (`/salesman`).

## Setup

```bash
npm install
cp .env.example .env        # then fill in the values (see below)
npx prisma db push          # creates/updates tables (adds Payment + LoginAttempt)
npm run db:backfill         # ONE TIME: creates payment history for old paid orders
npm run dev
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `ADMIN_PASSWORD` | yes | Admin dashboard password |
| `SESSION_SECRET` | yes (production) | Signs login cookies, 32+ chars. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `SALESMAN_INVITE_CODE` | no | If set, salesmen can self-register with this code. If unset, only the admin can create accounts (Salesmen tab -> Add salesman). |

Never commit `.env`. If a `.env` was ever shared or pushed, rotate the DB password and `ADMIN_PASSWORD`.

## How security works

* Login issues a **signed JWT in an httpOnly cookie** (`thirteen_session`). A forged cookie fails verification.
* Every API route checks the session and role on the server (`lib/session.ts`, `lib/server.ts`).
  * Admin: everything.
  * Salesman: sees only their own orders, no cost/margin fields, can create orders for themselves and collect payment on their own orders.
* Login attempts are rate-limited in the database (`LoginAttempt`), so it works on serverless hosting.
* One browser holds one session: logging in as a salesman signs the admin out of that browser and vice-versa.

## Money model

* Amounts are calculated in integer paisa on the server.
* Every payment is a row in `Payment` (amount, method, date). Collecting dues adds a row; history is never overwritten.
* Cancelling an order returns its stock once. Deleting a cancelled order does not return stock again.

## Receipts (payment screenshots / vendor bills)

* Images are resized in the browser (about 1280px, JPEG) before upload, so phone screenshots fit.
* The server only accepts small JPEG/PNG/WebP data-URLs or https links; anything else (SVG, HTML, `javascript:`) is rejected.
* List responses never contain image data (they carry `hasReceipt`). Images are streamed from
  `/api/orders/:id/receipt` and `/api/expenses/:id/receipt`, with the same access rules as the order/expense itself.
* For lots of receipts, move them to object storage (Vercel Blob, S3, Supabase) and store only the https URL.

## UI notes

* Design tokens live in `app/globals.css` (dark/light). Fonts are bundled (`@fontsource-variable`), no Google Fonts request.
* `Ctrl/Cmd + K` opens quick search in the admin dashboard (sections, orders, products, exports).
* Installable as an app (PWA manifest + icons in `public/`).

## Payments, transaction IDs and the activity log

* After pulling this version run `npx prisma db push` (adds `Payment.txId` index and the `AuditLog` table).
* **Reducing a payment** (admin only) takes the amount off the newest payments first. Older payments and their
  transaction IDs are kept. Nothing is bulk-deleted any more.
* **TX ID / account fields** are only saved when they are actually sent. Editing an order's method or amount can no longer
  blank an existing transaction ID, and a new payment never inherits the previous payment's TX ID.
* **Duplicate transaction IDs** are blocked (HTTP 409, code `DUPLICATE_TX`). An admin can confirm "use it anyway" when
  one transfer genuinely paid several orders. Payments tab flags every repeated TX ID.
* **Activity log**: every payment change, status change, edit and delete is written to `AuditLog`
  (`GET /api/audit?orderId=...`, admin only). Shown inside the order edit sheet.
* **Receipt reading** (Tesseract) runs in the browser on the already-resized image and only *suggests* the TX ID, sender
  account (last 4 digits) and amount. It never changes an amount by itself, and it never guesses an account from loose
  numbers (dates, times). Set `NEXT_PUBLIC_MERCHANT_ACCOUNT_SUFFIXES` to your own account endings so they are ignored.
  The reader's language file is downloaded on the first scan.
* Salesmen can add proof (screenshot, TX ID, account) in the POS, when collecting dues, and in the Receipts tab.
