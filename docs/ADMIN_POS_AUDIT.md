# Admin and POS baseline audit

Date: 2026-12-18

## Scope and repository state

- This is a Next.js 14.2.15 App Router, TypeScript, Tailwind, Prisma 5.20, PostgreSQL storefront. The project contains one existing migration (`20261216000000_add_catalog_and_order_indexes`).
- At the initial audit there was no `.git` directory; Git resolved upward to `C:\Users\anant`, which is the user profile rather than this application. The continuation brief requested repository setup, so the project now has its own repository and feature branch; no Git operations were run in the profile directory.
- The storefront has a large client-side `src/components/AdminApp.tsx` with tabs for existing operational data. It is not a dedicated admin shell or shared server-authorized application framework.
- Existing test coverage is three Node tests in `tests/core.test.ts`; `tests/e2e/shop.spec.ts` imports Playwright, but `@playwright/test` is not listed in package dependencies.

## Existing data model

`prisma/schema.prisma` has `Admin`, `Product`, `Variant`, `Order`, `OrderItem`, `Enquiry`, `Wishlist`, `Testimonial`, `Appointment`, `User`, `Setting`, `Address`, `PasswordReset`, and `Review`. There are no staff roles, role permissions, audit logs, customers distinct from user accounts, payment ledger, purchase/receiving model, stock movement ledger, register/shift, or POS sale records. `Admin` only has `id`, `email`, and `passHash`. Product category, order status, and several other values are free-form strings.

## Security and correctness findings

1. **Public settings exposure (high):** `src/app/api/settings/route.ts` returns every setting key/value. Admin settings currently whitelist keys, but the public handler does not filter them. Any future secret setting could be exposed.
2. **Single-role authorization (high):** `src/lib/auth.ts` signs a seven-day admin cookie and `admin()` checks only whether the cookie resolves to an Admin id. There is no staff membership, permission check, revocation, or route-level capability model.
3. **No mutation origin/CSRF protection (high):** Admin login and state-changing routes rely on the session cookie, without a shared Origin/CSRF guard. `SameSite=Lax` helps but does not implement the requested explicit protection.
4. **Stock race risk (high):** `src/lib/orders.ts` decrements variant stock in a transaction after a read, while checkout separately computes pending holds. The read/hold/create/decrement path does not reserve stock atomically or enforce a conditional decrement, so concurrent checkouts can oversell.
5. **Webhook configuration and parsing (high):** the Razorpay webhook substitutes `"x"` when the webhook secret is missing and parses raw JSON without a guarded parse. Missing configuration must fail closed; malformed input should return a controlled client error.
6. **Rate limiter behavior:** Redis errors are currently treated as a rate-limited request (fail closed) despite a stale comment saying fail open; local fallback is process-memory only and not shared across instances.
7. **Invoice tax assumptions:** GST is hard-coded to a 5% default and applied to the entire inclusive total; there are no product tax/HSN fields or configurable persisted tax rules. Do not treat invoices as accounting-verified without business review.
8. **Admin client boundary:** the existing tab-based admin UI is client-side and its visibility is not an authorization boundary. APIs must enforce server-side role/capability checks independently.

## Baseline verification

- `npm test`: **passed**, 3 tests (Razorpay signature helper, GST arithmetic, invoice escaping).
- `npx tsc --noEmit`: **passed** (exit code 0).
- Initial `npm run build` was interrupted by a concurrent route-file replacement while Next was generating route types. A clean build after the Phase 1 changes **passed**.
- `npx prisma migrate deploy`: **blocked**. The local Postgres target is `localhost:5432/niaa`; the server rejects the configured credentials. The migration was not applied.
- E2E test execution is currently blocked by the undeclared/missing `@playwright/test` dependency and browser installation status.

## Implementation checkpoint

## Phase 1 checkpoint

### Implemented in this checkpoint

- Added `StaffRole`, `Staff`, and `AuditLog` schema models plus an additive SQL migration that copies each existing `Admin` credential into an OWNER staff row without changing the original Admin record.
- Added an explicit role/permission matrix and server-side permission checks for existing `/api/admin/*` handlers. The legacy product API also strips price/stock fields from CONTENT reads and rejects price/stock mutations from CONTENT accounts.
- Admin sessions issued by the new login flow expire after 12 hours. Staff role/password/deactivation changes revoke sessions with a token version. Signing out invalidates the staff member's sessions.
- Added owner-only staff create/update/deactivate/password-reset endpoints with last-active-owner protection, and audit viewer endpoints/pages. Staff create/update, login/logout, and successful legacy admin mutations emit audit events.
- Added the `/admin/staff` and `/admin/audit` pages, a light admin shell, and a reusable table with server-side paging/search/sort, column visibility, page CSV export, and row selection.
- Public `/api/settings` now returns only the explicit public settings allowlist, preventing future private settings from being exposed.

### Verification and remaining Phase 1 gaps

- `npx tsc --noEmit`: **passed**.
- `npx prisma validate`: **passed**.
- `npm test`: **passed**, 6 tests, including permission matrix, role boundaries, and legacy route permission resolution.
- `npm run build`: **passed**.
- Browser: storefront homepage rendered at `http://127.0.0.1:3001`. The development server is currently running on that URL because port 3000 was already occupied.
- `node tests/smoke.mjs http://127.0.0.1:3001`: **6 passed, 3 failed**. Invalid enquiry, empty checkout, unauthenticated admin/account gates, cron secret gate, and homepage render passed. Health (503), product listing (500), and unknown-order tracking (500) failed because the configured PostgreSQL credentials are rejected. Database-backed settings, admin login, and other DB APIs therefore do not work until `DATABASE_URL` is corrected. The database migration is unapplied.
- E2E tests remain blocked because `@playwright/test` is not installed. Optional TOTP 2FA and the shell's global search/notifications/breadcrumb/toast/skeleton features are not implemented.
- The shared DataTable is currently used for staff and audit lists, not every existing admin list. Legacy mutation audit entries record the changed field names, not full before/after values, and are appended after each legacy route handler rather than atomically with its transaction. Staff create/update audit entries do include safe before/after snapshots in the same transaction.
- The initial Phase 1 checkpoint had no repository metadata. During continuation, Git was initialized in this project and the requested feature branch/baseline commit were created locally.

The audit portion preceded the application changes as requested. Phases 2–6 have not been started; this is a Phase 1 checkpoint, not a complete Admin/POS implementation. Do not issue real invoices from the existing GST logic until rates, HSN, and invoice format are confirmed with the business's CA.
