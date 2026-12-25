# Admin and POS progress

## Current continuation

The Supabase project was previously migrated and seeded with 60 products and 186 variants. Connection strings remain in the local environment file.

This continuation adds the register at `/pos`, homepage editing at `/admin/content`, reports at `/admin/reports`, tailoring work at `/admin/custom`, registered customer profiles at `/admin/customers`, payment administration at `/admin/payments`, and integration status and outbox tools at `/admin/integrations`.

The register supports held bills, split tenders, printable receipts and shift reconciliation. It requires a live connection. CMS scheduling takes effect when the homepage settings are next read. Customer measurements currently cover registered customers. Custom-order advances are notes.

Coupon management and checkout discounts are available. Full and partial POS returns can be recorded after a manual refund. Signed-in customers can use UPI QR checkout and submit references for staff review. COD and pay-at-store orders can be placed and manually collected or cancelled. New paid orders capture tax snapshots using configured product rates, HSN codes and place of supply. Incomplete tax details produce draft invoices. Guest UPI checkout, live integrations and independent backup/restore automation remain outstanding. No new Supabase migration was applied during this continuation.

See `docs/ADMIN.md`, `docs/POS.md` and `docs/RUNBOOK.md` for usage and limitations.

## Repository and database

The project has a local Git repository on `feature/admin-pos`. The initial baseline was `e0bc69f` and the earlier blocker checkpoint was `b5afc2e`.

Docker Desktop is now running. The old Compose volume contained a database with different credentials, so the project uses a new named volume, `niaa_admin_pos_pgdata`. The old volume was preserved. PostgreSQL is available on `127.0.0.1:5433`.

The repository lacked an initial migration. Added `20261215000000_initial` so a fresh database can apply the migration chain. Existing databases that already contain the original tables require a reviewed Prisma baseline before applying this migration.

## Phase 1

The prior checkpoint implemented staff roles, audit log, the admin shell, shared table and public settings allowlist. The audit lists remaining gaps. The fresh database was migrated and seeded with an OWNER and 60 products / 186 variants.

## Catalog and inventory

**Status: in progress.**

- Added category and collection models, product lifecycle and SEO fields, variant barcode, cost, GST and HSN fields, image alternative text, stock movements and reservations.
- Added a catalog workspace in the existing Products tab for editing, collections, CSV preview/import/export, bulk lifecycle changes, stock takes, duplication and the stock ledger.
- Added transactional stock changes and reservations. Legacy checkout, payment completion, refund restocking and maintenance expiry now use the inventory ledger. Made to order items do not reserve stock.
- Added opening balances for existing variants in the migration and updated the seed to record stock changes.
- Remaining work includes dedicated adjustment workflows, broader catalog validation and full integration with the planned payment and POS flows. CSV imports run product by product and can partially complete if a later row fails.

Actual command results in this continuation

```text
docker compose ps                         -> db healthy, 127.0.0.1:5433
prisma migrate deploy                     -> 8 migrations applied successfully
npm run seed                              -> Seeded 60 products and 186 variants
tsc --noEmit                              -> exit 0
inventory concurrency test                -> 1 passed, 0 failed
```

The first concurrency run exposed the Prisma transaction pool wait limit. The test now waits for all transactions and uses a longer transaction acquisition timeout. It verifies 7 successful reservations out of 20 attempts against 7 units.

## Orders, payments and POS foundations

**Status: in progress.**

- Added integer paise helpers, inclusive GST calculations and Indian financial year handling. Added transactional invoice numbering and order fields.
- Added payment records and an email outbox. The shared completion transaction commits stock, records tenders, allocates an invoice and creates notification records. Legacy Razorpay completion calls this service.
- Added UPI link and QR generation and a provider registry. The registry is not yet connected to the storefront checkout or payment settings.
- Added POS shifts, held bill storage and a transactional POS sale service with split tender support, sale idempotency and cash reconciliation. The cashier interface, partial payments and returns remain incomplete.
- Removed the implicit GST rate from the legacy invoice display. Product level tax snapshots and full place of supply invoicing remain outstanding.
- Installed Playwright and Chromium. Added main landmarks to storefront pages and corrected existing browser test selectors to match the rendered headings and alerts.

Actual checks

```text
tsc --noEmit                              -> exit 0
npm run build                              -> exit 0
domain and PostgreSQL tests               -> 8 passed, 0 failed
npm run e2e                               -> 5 passed, 0 failed
```

The browser suite currently covers the existing storefront. It does not yet cover the requested UPI, POS and CMS journeys. The database tests use temporary fixtures and allocate invoice numbers in the local development sequence.

## Remaining work

The full continuation brief is incomplete. The audit’s remaining items, UPI checkout and verification screens, payment settings, full order and invoice workflows, POS interface, CMS, reporting, integration management and the requested end to end journeys remain outstanding. No live external integrations have been verified.

## POS billing panel checkpoint

- Added catalog search and category selection, customer selection, bill discounts, coupon and GST previews, split payments, held bills, receipt formats and shift reporting in the register UI.
- Added reference notes in `docs/POS_REFERENCE_NOTES.md` and tax allocation tests in `tests/pos-tax-lines.test.ts`.
- TypeScript and the production build passed. Thirteen selected calculation tests passed.
- Full database and browser workflows remain unverified. The configured database is remote and the seed can overwrite stock quantities. No remote seed or migration was run for this checkpoint.
- Custom-order payments remain separate from the register. Cash refund tender attribution, physical printing and live payments remain unverified or incomplete.

## Register collections checkpoint

- Added tailoring collections, cash in/out entries, cash-refund drawer deductions and held-bill resolution before shift closure.
- Updated partial-return calculations to account for line discounts.
- Added the additive `20261219000000_register_collections` migration. It has not been applied to the configured remote database.
- TypeScript and the production build passed. Seventeen selected calculation tests passed.
- Database-backed and browser workflows, live payments and physical printing remain unverified. Older or mixed refunds need manual reconciliation.
