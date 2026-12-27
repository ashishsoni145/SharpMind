# Last Session Handoff

**Session:** Domain Separation, Web App Architecture & Continuous Vercel Deployability  
**Completed On:** 2026-10-11  
**Status:** Completed & Fully Verified  

---

### What Was Accomplished:

1. **Independent Tri-Project Topology Established:**
   - Established three decoupled projects in the monorepo matching the required domain topology:
     - `landing/` → `https://sharpmind.live` (Public marketing, product pages, CTAs)
     - `web/` → `https://app.sharpmind.live` (Student workspace, onboarding, dashboard, classrooms, tutor, tests)
     - `backend/` → `https://api.sharpmind.live` (API server, domain logic, AI orchestrator, persistence)
   - Updated root `package.json` workspaces to `["landing", "web", "backend", "packages/*", "apps/*"]` with unified orchestration scripts (`dev`, `build`, `typecheck:all`).

2. **Public Landing Project (`landing/`):**
   - Created standalone Next.js 15 project in `landing/` with static export configuration (`output: 'export'`).
   - Self-contained UI components, styles, design tokens, and metadata.
   - Primary CTAs ("Log In", "Get Started Free") configured to route directly to `https://app.sharpmind.live` via `NEXT_PUBLIC_APP_URL`.
   - Verified independent static export: 16/16 pages exported cleanly with zero authentication or database dependencies.

3. **Student Web Application (`web/`):**
   - Restructured from `apps/web` to `web/` preserving 100% of existing components, adapters, simulations, and routes.
   - Root route (`/`) configured to automatically route authenticated users to `/app` (Dashboard) and unauthenticated visitors to `/login`.
   - Centralized API base URL resolution in `web/src/lib/api.ts` to use `NEXT_PUBLIC_API_URL` (defaulting to `https://api.sharpmind.live/api/v1` in production, with `http://localhost:4000/api/v1` dev fallback).
   - Dynamic monorepo root resolution in `web/next.config.ts` supporting both monorepo and hoisted/standalone Vercel builds.
   - Verified independent static export: 36/36 pages exported cleanly.

4. **Backend API Server & Vercel Serverless Function (`backend/`):**
   - Created Vercel serverless function entrypoint (`backend/api/index.ts`) and `backend/vercel.json` with route rewrites.
   - Preserved `src/server.ts` (`dist/server.js`) for long-running Node.js/Docker/Render server deployments.
   - Production health endpoints verified: `GET /health` and `GET /api/v1/health`.
   - CORS origin validation updated in `backend/src/config/env.ts` to allow `https://sharpmind.live` and `https://app.sharpmind.live` in production.
   - Updated `visual-learning.test.ts` to resolve simulation contracts from `web/`.

5. **Architecture Documentation & Deployment Policy:**
   - Created `docs/architecture/DEPLOYMENT_ARCHITECTURE.md` specifying roots, commands, domains, runtime assumptions, and environment variables.
   - Enforced `docs/architecture/VERCEL_DEPLOYABILITY_RULES.md` as continuous before/after edit policy.
   - Reconciled `.ai/CURRENT_STATE.md`, `.ai/PROJECT_MAP.md`, and `.ai/PROJECT_CONTEXT.md`.
   - Flagged legacy test credentials in documentation and recommended rotation.

---

### Verification Results:

- **TypeScript Compilation (`npm run typecheck:all`):**
  - `npm --prefix landing run typecheck`: Passed (0 errors).
  - `npm --prefix web run typecheck`: Passed (0 errors).
  - `npm --prefix backend run typecheck`: Passed (0 errors).
- **Automated Test Suite (`npm --prefix backend run test`):**
  - 25/25 test suites passed, 239/239 tests passed with 0 failures in 36.42s.
- **Production Builds (`npm run build`):**
  - Landing: Next.js 15 production build completed cleanly (16/16 static pages exported).
  - Web: Next.js 15 production build completed cleanly (36/36 static pages exported).
  - Backend: TypeScript compilation succeeded (`dist/server.js` and `dist/api/index.js` generated).

---

### Visual Presentation & UI/UX Enhancement (Matrix Modern Engineering Aesthetic):
- **Design Tokens & Theme System**: Replaced cartoon claymorphic tokens with disciplined dark engineering surfaces, precision radii (4px-18px), and restrained Matrix emerald accents (`#10b981`, `rgba(16, 185, 129, 0.18)`).
- **Stable Interaction States**: Eliminated layout-shifting `scale(1.03)` / `scale(1.02)` hover transforms in favor of stable 1-2px lifts, crisp border highlights, and non-jittery transitions.
- **Accessibility & Focus**: Added WCAG AA compliant `:focus-visible` emerald rings on all interactive components (`Button`, `Input`, `searchBtn`, navigation) and added a global `prefers-reduced-motion` block.
- **Component Polish**: Refined `Button`, `Card`, `Badge`, `Input`, `Sidebar`, `TopBar`, `CommandPalette`, `NotificationsDrawer`, `LoginPage`, and `WorkspaceDashboard` across `web/` and `landing/`.
- **Zero Business Logic/API/Route/Dependency Changes**: Strictly scoped to visual CSS and design tokens. All tests (239/239) and production builds (36/36 web, 16/16 landing) pass with 0 errors.

---

### Local Development Server Execution & Windows OneDrive Reparse Point Patch:
- **Root Cause & Diagnosis:** When launching `next dev` on Windows within a OneDrive-synced folder, OneDrive assigns reparse points (`IO_REPARSE_TAG_ONEDRIVE`) to generated build folders (e.g. `.next/static/<buildId>`). Node.js libuv flagged these entries as `UV_DIRENT_LINK` (`dirent.isSymbolicLink() === true`), causing Next.js `recursiveDelete` to invoke `fs.promises.readlink`, which threw unhandled `EINVAL: invalid argument` (-4071) errors.
- **Resolution:** Enhanced `web/patch-fs.js` and `landing/patch-fs.js` to intercept `fs.Dirent.prototype.isSymbolicLink` and `fs.Dirent.prototype.isDirectory` on Windows, falling back to `fs.lstatSync` to distinguish real symbolic links from OneDrive directory reparse points.
- **Local Dev Server Verified:** `npm --prefix web run dev` started cleanly on `http://localhost:3000`, serving:
  - `GET /` → HTTP 200 OK
  - `GET /login/` → HTTP 200 OK
  - `GET /app/` → HTTP 200 OK
  - `GET /app/profile/` → HTTP 200 OK
  - `GET /onboarding/` → HTTP 200 OK
  - `GET /app/classroom/` → HTTP 200 OK

---

### Single-Page Profile Route & Menu Dropdown Refactor (2026-10-13):

1. **TopBar Menu Dropdown (`TopBar.tsx`)**:
   - Replaced old "Academic Profile" link to `/onboarding` with dedicated "Profile" link directly targeting `/app/profile`.
   - Removed obsolete "Settings & Routine" button completely from the dropdown.
   - Updated top-right academic status pill to route to `/app/profile`.
   - Updated `ROUTE_TITLES` to map `/app/profile` and `/profile` to "Student Profile".

2. **Sidebar & Command Palette**:
   - Updated `Sidebar.tsx` navigation footer to link to `/app/profile` (with user icon) instead of `/app/settings`.
   - Updated `CommandPalette.tsx` to search for `/app/profile` ("Student Profile").

3. **Unified Single-Page Profile Route (`web/src/app/app/profile/page.tsx` & `profile.module.css`)**:
   - Single clean page layout wrapped in `WorkspaceShell`.
   - Fields strictly restricted to requested items:
     - Name (Full Name input, editable)
     - Username (Username handle input with `@` prefix, editable)
     - Email (Authenticated email input, disabled, with Verified badge)
     - Current Class (Interactive buttons: Class 11, Class 12, Dropper)
     - Education Board (Shown ONLY when Class 11 or Class 12 is active; hidden when Dropper is selected)
     - Dark / Light Theme Toggle (Interactive toggle connected directly to `useTheme()` and persistent across sessions)
     - Password Option ("Change Password" section requiring verification of current password before allowing updates)
     - Save Profile Changes CTA with instant visual feedback
   - No extra clutter, no 5 phases, no unnecessary tabs or telemetry cards.

4. **Redirects & Compatibility**:
   - `web/src/app/profile/page.tsx`: Redirects `/profile` to `/app/profile`.
   - `web/src/app/app/settings/page.tsx`: Redirects legacy `/app/settings` to `/app/profile`.

5. **Adapters & Password Verification**:
   - `SupabaseSettingsAdapter`: Verifies current password via Supabase Auth before updating password; persists grade and board.
   - `LocalSettingsAdapter`: Verifies current password against stored credentials; persists changes across sessions.

6. **Complete Feature Cleanup & Database Migration (2026-10-14)**:
   - Completely removed Focus Mode (`/app/focus`), Tests & Diagnostics (`/app/tests`), Mistake Notebook (`/app/mistakes`), Spaced Revision (`/app/revision`), and Exam Readiness (`/app/readiness`).
   - Cleaned out all residues from `Sidebar.tsx` (navigation items), `TopBar.tsx` (breadcrumbs & route titles), `CommandPalette.tsx`, and `app/page.tsx` (launcher cards).
   - Generated SQL migration `20261014000001_remove_focus_tests_mistakes_revision_readiness.sql` dropping tables: `study_sessions`, `mistakes`, `exam_readiness_snapshots`, `spaced_repetition_items`, `revision_items`, `assessment_submissions`, `question_attempts`, `assessments`.

7. **Sidebar Fixed Positioning & Animated 3-Line-to-X Toggle**:
   - Locked Sidebar to `position: fixed; height: 100vh;` preventing it from scrolling with the right content column.
   - Removed the second duplicate collapse button. Replaced with single TopBar toggle with 3 lines animating smoothly into an X cross icon.

9. **OneDrive Relocation Conflict Resolution & Dirent `isFile` Patch**:
   - Following directory relocation to `C:\Users\aashi\Desktop\mind`, restored 21 modified files that were quarantined into `*-AashishHP.*` copies by OneDrive sync, and removed duplicate conflict files.
   - Diagnosed and fixed Windows filesystem Dirent behavior: patched `fs.Dirent.prototype.isFile` in `web/patch-fs.js` and `landing/patch-fs.js` so `next-app-loader`'s `getFilesInDir` correctly recognizes app router page files even when tagged with `UV_DIRENT_LINK`.
   - Replaced top-level `useSearchParams()` in `useProtectedRoute` with `window.location.search` inside `useEffect`, enabling seamless static export.
   - Restarted `npm run dev:web` and verified `http://localhost:3000/`, `http://localhost:3000/app/profile`, `http://localhost:3000/app`, and `http://localhost:3000/login` all return `HTTP 200 OK`.

### Email Template Creation & Resend Integration (2026-10-14):

1. **Email Templates Created**:
   - `backend/src/emails/templates/welcome.html`:
     - Responsive table layout with inline CSS for cross-client compatibility.
     - Brand name: SharpMind with gradient header.
     - Heading: "Welcome to SharpMind".
     - Message with clear notice: verification must be completed within **7 days**.
     - Prominent CTA button: **Verify your account** linking to `https://app.sharpmind.live/verify-email?email={{email}}`.
     - Fallback plain-text URL block.
     - Note explaining that opening the link alone does not verify the account (must complete verification on the portal).
     - Footer linking to `https://sharpmind.live`.
   - `backend/src/emails/templates/verification-success.html`:
     - Responsive table layout with inline CSS.
     - Brand name: SharpMind with verified badge.
     - Heading: "Email verified successfully".
     - Confirmation message that account is active and secure.
     - Prominent CTA button: **Open SharpMind** linking to `https://app.sharpmind.live/dashboard`.
     - Footer linking to `https://sharpmind.live`.

2. **Template Asset Loading & Build Architecture**:
   - Created `backend/scripts/copy-templates.js` to automatically copy HTML templates from `src/emails/templates/` to `dist/emails/templates/` on `npm run build`.
   - Updated `backend/package.json` build script: `"build": "tsc && node scripts/copy-templates.js"`.
   - Implemented multi-location template discovery in `EmailService` with embedded inline HTML fallbacks so template loading never fails regardless of environment.

3. **Reusable Email Service (`backend/src/emails/email.service.ts`)**:
   - Server-only Resend SDK integration via `RESEND_API_KEY`.
   - Default sender `SharpMind <noreply@sharpmind.live>` (configurable via `EMAIL_FROM`).
   - Non-blocking email dispatch: failure to deliver email never causes signup or verification to fail.
   - PII log masking (`maskEmail`) preventing exposure of sensitive email addresses or credentials.
   - Dual-layer idempotency (in-memory TTL cache + persistent Supabase `user_metadata` markers `welcome_email_sent_at` and `verification_success_email_sent_at`) preventing duplicate email dispatch on retries.
   - Authoritative Supabase Auth verification gating:
     - `sendWelcomeEmail` checks `supabase.auth.admin.getUserById(userId)` ensuring only real Supabase users receive emails (rejects arbitrary unauthenticated requests).
     - `sendVerificationSuccessEmail` checks authoritative `user.email_confirmed_at` from Supabase Auth; never trusts frontend flags.

4. **API Endpoints & Web Integration**:
   - Created `backend/src/modules/auth/auth.controller.ts` and `auth.routes.ts` mounted at `/api/v1/auth`.
   - Endpoints: `POST /api/v1/auth/welcome-email`, `POST /api/v1/auth/verification-success-email`, and `POST /api/v1/auth/webhook`.
   - Added `web/src/app/dashboard/page.tsx` redirecting `/dashboard` to the main student app at `/app`.
   - Added non-blocking dispatch triggers in `web/src/app/signup/page.tsx` and `web/src/app/verify-email/page.tsx`.

---

### Verification Summary (2026-10-14):

- **TypeScript Typecheck:**
  - `npm --prefix web run typecheck`: Passed (exit code 0).
  - `npm --prefix backend run typecheck`: Passed (exit code 0).
  - `npm run typecheck:all`: Passed across all packages.
- **Backend Build & Asset Copying:** `npm --prefix backend run build` passed (`tsc && node scripts/copy-templates.js` copied all templates to `dist/emails/templates/`).
- **Web Production Build:** `npm --prefix web run build` passed cleanly (39/39 static pages exported with exit code 0).
- **Backend Test Suite:** `npm --prefix backend run test` passed (26 test suites, 260/260 tests passed with exit code 0, including 21 email integration tests).
- **Review Issues Resolved:**
  1. Removed `sendRawEmail` failure-path calls to `releaseIdempotent` so concurrent caller reservations are preserved.
  2. Implemented `inFlightDispatches` pending-result tracking in `sendWelcomeEmail` and `sendVerificationSuccessEmail` to propagate exact outcome to concurrent callers without premature duplicate success.
  3. Added recipient name normalization (`.trim()`) and pre-dispatch exception cleanup releasing reservations on render/pipeline errors.
  4. Derived dynamic marking scheme text in `web/src/app/app/tests/page.tsx` from `test.markingScheme` and `currentQ.negativeMarks` / `activeSession.assessment.markingScheme`.
  5. Decoupled timer countdown loop into a pure updater and triggered auto-submission in a separate ref-guarded effect with in-flight submission guard (`isSubmittingRef`).
  6. Added autosave for blank numerical inputs (`numericalAnswer: null`, `status: 'unanswered'`) and explicit clear-response submissions.
  7. Resolved Webpack runtime error `Cannot find module './157.js'` by clearing `.next` cache and verified live HTTP 200 responses on `/app` and `/app/tests`.
- **Dev Server Active:** `http://localhost:3000/` (HTTP 200), `http://localhost:3000/app/tests` (HTTP 200), `http://localhost:3000/app` (HTTP 200), `http://localhost:3000/app/profile` (HTTP 200), `http://localhost:3000/login` (HTTP 200).

---

### Email Verification System Phases 1, 2 & 3 Completed (2026-10-14):

1. **Phase 1: Complete Email OTP Verification**:
   - `web/src/app/verify-email/page.tsx`:
     - Clean heading "Verify your email", email display, and Continue button triggering OTP request through rate-limited backend endpoint `POST /api/v1/auth/request-otp`.
     - 6-digit numeric OTP inputs with auto-advance, backspace handling, and paste support.
     - Supabase Auth email verification integration (`verifyOtp`) with clear error messaging for incorrect, expired, and invalid codes.
     - Resend cooldown timer and rolling-window rate-limit feedback.
     - Non-blocking post-verification success email dispatch and automatic session refresh before redirecting to `/app`.
     - Completely removed simulated button and demo token behavior from production UI.
   - `web/src/lib/adapters/auth/`:
     - Updated `AuthAdapter` interface to include `verifyOtp`.
     - Implemented `verifyOtp` in `SupabaseAuthAdapter` via `supabase.auth.verifyOtp({ email, token, type: 'signup' })`.
     - Implemented `verifyOtp` in `LocalAuthAdapter` for consistent mock/local development.
     - Exposed `verifyOtp` and `refreshSession` in `useAuth()` (`auth-context.tsx`).
   - `web/src/components/workspace/WorkspaceShell.tsx`:
     - Persistent, responsive, and accessible (`role="alert"`) verification banner shown when `user && !user.isEmailVerified`.
     - Informs student that email verification is required within 7 days.
     - Direct CTA button linking to `/verify-email?email=...`.
     - Disappears immediately upon authoritative session refresh when Supabase confirms verification.

2. **Phase 2: OTP Rate Limiting & Verified-User Authorization**:
   - Database Migration (`infra/supabase/migrations/20261014000002_otp_rate_limiting.sql`):
     - Created `public.otp_send_logs` table with indices on `(email, requested_at DESC)` and `requested_at`.
     - Created atomic advisory-locked stored procedure `public.check_and_record_otp_send` preventing concurrent race condition bypasses across multiple server instances.
     - Stored procedure `public.cleanup_expired_otp_logs` for periodic pruning.
   - `OtpRateLimitService` (`backend/src/modules/auth/otp-rate-limit.service.ts`):
     - Enforces rolling 60-minute window (maximum 3 requests) and 60-second cooldown per normalized email.
     - Email normalization (`trim().toLowerCase()`).
     - Safe responses preventing user enumeration.
   - `requireVerifiedEmail` Authorization Guard (`backend/src/middleware/authorization.ts`):
     - Derives verification status strictly from authoritative Supabase Auth data (`authUser.email_confirmed_at`). Stale profile flags cannot bypass verification.
     - Applied to AI tutor routes (`/api/v1/tutor`), study material routes (`/api/v1/materials`), and assessment start/submit endpoints (`/api/v1/assessments/:id/start`, `/api/v1/assessments/submissions/:submissionId/submit`).
     - Preserves access to public routes, auth endpoints, and `/api/v1/users/me`.

3. **Phase 3: Seven-Day Unverified Account Retention**:
   - `RetentionService` (`backend/src/modules/auth/retention.service.ts`):
     - Scans Supabase Auth users via `supabase.auth.admin.listUsers`.
     - Filters for accounts older than 7 days where `email_confirmed_at === null`.
     - **Pre-deletion race-condition prevention**: performs an immediate authoritative check via `supabase.auth.admin.getUserById` immediately before deletion; if the student verified in the interim, deletion is aborted.
     - Deletes eligible expired accounts via Supabase Admin API `supabase.auth.admin.deleteUser` (never raw SQL on `auth.users`).
     - Cascades cleanly to `profiles` and dependent tables via Postgres foreign keys (`ON DELETE CASCADE`).
     - Idempotent execution with batching, dry-run support, and aggregate reporting.
   - Protected Route (`POST /api/v1/auth/retention-cleanup`):
     - Requires secret header `x-retention-secret` or authenticated admin session.

---

### Verification Summary (2026-10-14):

- **TypeScript Typecheck:**
  - `npm --prefix web run typecheck`: Passed (exit code 0).
  - `npm --prefix backend run typecheck`: Passed (exit code 0).
  - `npm run typecheck:all`: Passed across all packages.
- **Backend Build & Asset Copying:** `npm --prefix backend run build` passed (`tsc && node scripts/copy-templates.js` copied all templates to `dist/emails/templates/`).
- **Web Production Build:** `npm --prefix web run build` passed cleanly (39/39 static pages exported with exit code 0).
- **Backend Test Suite:** `npm --prefix backend run test` passed (27 test suites, 271/271 tests passed with exit code 0, including 11 tests in `otp-verification-flow.test.ts`).
- **Dev Server Active:** `http://localhost:3000/verify-email/` (HTTP 200), `http://localhost:3000/app/tests` (HTTP 200), `http://localhost:3000/app` (HTTP 200), `http://localhost:3000/app/profile` (HTTP 200), `http://localhost:3000/login` (HTTP 200).

---

### Remaining External Blockers:

- **Resend Domain Verification:** Verify domain `sharpmind.live` in the Resend dashboard (add DKIM, SPF, and DMARC DNS records). For local testing or before domain verification, `EMAIL_FROM=onboarding@resend.dev` can be used.
- **Environment Variable Configuration:** Set `RESEND_API_KEY` in `backend/.env` (and Vercel/backend hosting environment variables).
- **Scheduled Retention Trigger:** Configure cron job (e.g. GitHub Actions, Vercel Cron, or Supabase pg_cron) to invoke `POST /api/v1/auth/retention-cleanup` daily with the `x-retention-secret` header.
- **DNS & Vercel Dashboard Linking:** Project domains (`sharpmind.live`, `app.sharpmind.live`, `api.sharpmind.live`) must be added to their respective Vercel projects in the Vercel dashboard.

---

### Next Checkpoint:

- Verify live production deployments and test email delivery through Resend once `RESEND_API_KEY` is added to production.

### Email/Auth Error Diagnosis and Fixes (2026-10-14)

- **Root causes fixed:** browser auth-email calls used a localhost fallback rather than the centralized production API base; OTP database/RPC failures fell back to non-atomic in-memory/direct-table logic; Supabase resend failures were reported as success; email endpoints reported success for failed dispatches; Resend had no provider idempotency key; user-provided HTML template values were unescaped; auth webhook accepted unsigned calls; assessment routes did not gate every endpoint; retention accepted a caller-controlled age and did not recheck age immediately before deletion.
- **Changes:** shared API URL resolver used by signup/verification; fail-closed OTP RPC path and safe 503 responses; stable Resend idempotency keys; HTML escaping; idempotency marker writes to admin-controlled `app_metadata`; webhook shared-secret check; verified-email guard at the assessment router; fixed seven-day retention cutoff, pre-delete age check, safe batch cap, correct dry-run counts; deployment env and scheduler documentation.
- **Migrations:** apply `20261014000002_otp_rate_limiting.sql` if absent, then `20261014000003_secure_otp_rate_limiting.sql`. The second migration preserves already-applied history while restricting table/function permissions and setting safe function search paths.
- **Checks:** `npm --prefix backend run test` passed (27 suites, 276 tests); `npm run typecheck:all` passed; `npm --prefix backend run build` passed and copied both HTML templates; `npm --prefix web run build` passed with 39/39 static routes. `npm run lint` could not run because Next prompts for initial ESLint configuration and the repository has none. Frontend test script is not defined.
- **External blockers:** production Resend, Supabase Auth SMTP/OTP template, project environment variables, migration status, Vercel roots/domains, and backend host settings were not accessible. No retention scheduler is configured; a separate `RETENTION_SECRET`, a reviewed dry run, and a trusted daily schedule are required. Configure `SUPABASE_AUTH_WEBHOOK_SECRET` only if the optional webhook is used.

### Next Checkpoint

Apply both OTP migrations in order, verify Supabase Auth's six-digit `{{ .Token }}` email and SMTP settings, set the required server-only Resend/webhook/retention secrets on the backend host, verify the Resend sender domain, then run a controlled signup/OTP verification against the deployed environment. Enable retention scheduling only after reviewing a dry-run report.




## Verification Continue Failure Follow-up — 2026-10-15

### Findings

- Continue sends `POST /api/v1/auth/request-otp` to the configured API base (production default `https://api.sharpmind.live/api/v1`). The backend calls `check_and_record_otp_send` before `supabase.auth.resend({ type: 'signup', email })`.
- The exact page message is emitted with HTTP 503 when the atomic RPC is unavailable or returns no row. Local Supertest reproduced this with a PostgREST `PGRST202` error and verified resend is not called. Signup confirmation email can arrive independently.
- Likely production cause: missing/unexposed migrations `20261014000002_otp_rate_limiting.sql` and `20261014000003_secure_otp_rate_limiting.sql`, or backend targeting a different Supabase project. Not confirmed: production response capture, logs, dashboard, and DB were inaccessible.
- Added RPC name/error-code diagnostics without email logging and exact route regression assertions. Removed auth-context fallback that marked the current session verified without refreshed session. Dashboard redirect and success-email request now require a refreshed verified session for the same user returned by Supabase OTP verification.
- OTP verification remains `supabase.auth.verifyOtp({ email, token, type: 'signup' })`; API URL, route, method, payload, and CORS align. Retention stays fixed at seven days, with Admin API checks before deletion. No cleanup was run, and no scheduler is configured.

### Validation

- `npm --prefix backend exec vitest run src/__tests__/otp-verification-flow.test.ts`: 14/14 passed.
- `npm --prefix backend run test`: 27 files, 276/276 passed (loopback socket permission required).
- `npm run typecheck:all`: passed.
- `npm --prefix backend run build`: passed and copied both HTML templates.
- `npm --prefix web run build`: passed, exported 39/39 static routes.
- `git diff --check`: passed.
- `npm run lint`: unavailable because `next lint` opens the first-run ESLint setup prompt; repository has no ESLint configuration. Web has no test script.

### Next Checkpoint

Inspect live request status/body and backend logs for safe PostgREST error code. Confirm backend `SUPABASE_URL` matches app project. In Supabase SQL editor, check `to_regprocedure('public.check_and_record_otp_send(text,integer,integer,integer,text)')` and `public.otp_send_logs`; apply migrations 00002 then 00003 if missing. Then controlled signup/OTP verification and verify same-user session, disappearing notice, and success email. Keep retention scheduler disabled until its separate secret and dry-run are reviewed.

### Read-only follow-up — 2026-10-15

The Supabase project referenced by the deployed web bundle lacks or does not expose the OTP limiter table and RPC through read-only PostgREST schema inspection (table HEAD returned 404). The production backend's Supabase URL is not visible, so verify it before applying migrations 00002 and 00003 in order. No production OTP request or migration was run. Production health/API/DB checks returned 200 and app-origin CORS preflight returned 204, but these do not validate OTP behavior. On unchanged HEAD, focused email/OTP tests passed 37/37, all typechecks passed, and backend/web production builds passed. The broad suite was not completed: its sandbox run failed on local sockets and remote Supabase fetches; the unrestricted rerun was stopped before any data-ingestion tests. Lint remains blocked by missing ESLint configuration.

### Signup dispatch recovery — 2026-10-15

Signup now handles a failed/unconfirmed welcome-email API response visibly on the existing verification page while preserving the OTP continuation path. Fresh checks passed: all workspace typechecks, focused email/OTP suites 37/37, web production build 39 static pages. Supabase/Vercel tools were user-requested but are not callable here; browser inspection timed out. Production backend project and Resend delivery remain unverified. Existing blocker persists: verify the backend's Supabase URL and apply limiter migrations 00002/00003 to that exact project if absent; then run a controlled OTP flow.
- Added frontend normalized email syntax validation (no Gmail-only restriction). Disposable domain blocking and immediate dashboard pending state remain unimplemented: server-side domain blocking needs Supabase before-user-created hook configuration and a maintained list; with email confirmation enabled, Supabase returns no session at signup, so current protected dashboard cannot be entered safely before verification.

### Production verification follow-up — 2026-10-16

- Supabase project `mindsharp` (`vscprtuinxopistikpcs`) is confirmed as the production RPC target: edge logs during the screenshot window (17:53–17:55 UTC) show POST `/rest/v1/rpc/check_and_record_otp_send` returning 404/PGRST202 with the service-role request path. Read-only SQL confirms the function and table are absent; migration list contains neither `20261014000002` nor `20261014000003`.
- Resend logs confirm the signup-time welcome email and Supabase Auth confirmation email were delivered. Domain `sharpmind.live` is verified and sending-enabled. The messages were delivered before the failing Continue requests; Resend is not the source of the 503.
- Requested migrations `20261014000002` and `20261014000003` through Supabase `apply_migration`, but automatic review rejected the production schema/security-function mutation and instructed not to retry through another route. No migration was applied. Explicit approval is required before applying both in order.
- Vercel project/deployment/environment/log API calls return 403 for the current authenticated scope; `vercel` CLI is not installed. Production Vercel project settings remain unverified.
- Changed welcome email CTA to include `step=otp`; verification page renders its existing OTP-input step for that link and prompts for the received code. Signup Continue still requests OTP and only advances on accepted response. Added backend email-rendering regression assertion.
- Checks: focused email/OTP suites 37/37 passed; `npm run typecheck:all` passed; `npm --prefix backend run build` passed and copied both templates; `npm --prefix web run build` passed with 39 static routes; `git diff --check` passed. `npm run lint` exited 1 at `next lint` first-run ESLint setup prompt; no frontend test script exists. No browser E2E or production OTP request was performed.
- Next checkpoint: after explicit approval, apply migrations 00002 and 00003 to the confirmed `mindsharp` project, verify RPC output/grants/RLS with read-only SQL, then test Continue → OTP entry → code outcomes → same-user verified session/dashboard notice removal with a controlled account. Reauthenticate Vercel access to inspect deployment settings. Do not deploy or push without separate authorization.

## OTP length alignment — 2026-10-17

- User reports the delivered Supabase OTP has 8 digits while the verification page accepted only six. Updated the page's inputs, paste handling, auto-advance, validation, and copy to accept eight digits; updated the local auth adapter and responsive box sizing.
- The Supabase adapter still forwards the submitted code unchanged to `verifyOtp`; verification type, session handling, rate limiting, and migrations are unchanged.
- `npm --prefix web run typecheck` passed. Initial production build failed with Windows `EPERM` creating `web/.next/server/app/app/library`; retry outside sandbox is required to confirm build status.
- Next checkpoint: complete the web production build, then commit/push and wait for the configured production deployment before validating with a new 8-digit OTP.

- Validation completion: the permitted retry of `npm --prefix web run build` exited 0 and exported all 39 static routes, including `/verify-email`. The earlier `EPERM` was sandbox write access only.

## Required student profile setup — 2026-10-17

Added one-time required student profile setup after successful email OTP. Inputs are full name, globally case-insensitive unique username, disabled authenticated email, and class 11/12/Dropper. Student workspace routes are gated until completion. Non-student users bypass the student-only setup. Completion is protected by auth-derived ID and a service-role-only transaction RPC; existing academically onboarded students are backfilled. Added ADR 0009 and migration `20261017000001_required_student_profile_setup.sql` (not applied).

Validation results: `npm run typecheck:all` exit 0; `npm --prefix backend run build` exit 0 and copied templates; `npm --prefix web run build` exit 0 and exported 40 routes; focused route regression test exit 0, 3 passed; `git diff --check` exit 0. Full `npm --prefix backend test` was interrupted with exit 1 after sandbox loopback `EACCES` and external Supabase fetch failures in existing tests; no unrestricted run was attempted due remote/data-ingestion test behavior. `npm --prefix web run lint` exit 1 because `next lint` prompted for first-time ESLint configuration; no config created. No web test script or browser E2E. No Supabase migration, production configuration change, push, or deployment performed.

Next checkpoint: review and apply the new migration to the intended Supabase project, then deploy both configured roots and validate OTP → profile completion → workspace with a controlled account.

## 2026-10-18 — signup availability and notification UX

Implemented one-OTP signup behavior, email/username availability feedback, and a global five-second dismissible toast system. See ADR 0010. No schema migration or production setting was changed. Email availability intentionally reveals account existence, so add edge/WAF rate limiting. Existing student profile setup migration `20261017000001_required_student_profile_setup.sql` must be confirmed/applied before deployment if still pending.

Validation: `npm run typecheck:all` passed; `npm --prefix backend exec vitest run src/__tests__/signup-availability.test.ts src/__tests__/required-profile-setup.test.ts src/__tests__/otp-verification-flow.test.ts` passed (3 files, 23 tests); `npm --prefix backend run build` passed with email template copying; `npm --prefix web run build` passed (40 routes); `npm --prefix web run lint` exited 1 at the first-run ESLint setup prompt; `git diff --check` passed, with line-ending warnings. No browser E2E, production test, deployment, or push was performed. Full backend suite not run due existing external/data-ingestion tests.

Next checkpoint: review diff; confirm profile-setup migration status; deploy through normal pipeline; verify signup produces one OTP, availability indicators, toast behavior, and required profile completion with a controlled user. Configure edge abuse limits for email availability.

## 2026-10-18 — whole-app monochrome UI refresh

Implemented responsive landing-page hero, animated typewriter, illustrative knowledge graph, stat band, numbered feature cards, how-it-works, accessible FAQ accordion, and CTA. Applied monochrome tokens/tactile buttons across the landing and signed-in app, retained CSS modules and all existing routes, and preserved colors in scientific simulation graphics. Tailwind CSS 3 and PostCSS are configured independently in `landing/` and `web/`. Removed build-time Google font fetches in favor of system/serif fallbacks. See ADR 0011.

Validation: `npm run typecheck:all` passed (exit 0); `npm run build` passed (exit 0; landing 16 static routes, web 40 static routes, backend templates copied); final landing typecheck/build passed after the last landing changes; `npm run lint` exited 1 at the existing interactive ESLint first-setup prompt; `git diff --check` passed with line-ending normalization warnings. No frontend test script or browser E2E. No backend source/settings/migration, production data, deployment, or push changed. `npm install` displayed 9 audit advisories (3 moderate, 6 high), not investigated.

Next checkpoint: review diff and investigate npm audit advisories, then commit/push when ready; validate the deployed preview at mobile and desktop widths. No external production setting is required for the UI changes.

## 2026-10-19 — app navigation, PWA launch, and primary contrast

Root issue: app-domain `web/src/app/page.tsx` still rendered the marketing homepage even though landing marketing deploys separately; `web/public/manifest.json` also used `/` as its installed start URL. In-app menu destinations used Next.js links, but each page mounted its own `WorkspaceShell`; profile setup was checked again on every navigation and replaced the whole viewport with a spinner. The monochrome token `--brand-primary: #ffffff` exposed white foreground declarations on active filters and primary action controls.

Changed the web root to route signed-in users to `/app` and signed-out users to `/login`, set the PWA start URL to `/app/`, and moved `WorkspaceShell` to the persistent `/app` layout. Removed page-level shell wrappers and added accessible responsive skeletons for shell restoration, page transitions, and key data-loading states. Changed all confirmed white-on-white brand-primary foregrounds to `#090909`. Updated the app's public-homepage links to the separate `sharpmind.live` domain. Added ADR 0012. No backend, API, auth policy, database, or production configuration changed.

Validation: baseline web typecheck and production build passed; post-change `npm --prefix web run typecheck` passed (exit 0), `npm --prefix web run build` passed (exit 0; 40 static routes), the exported root contains the app-entry skeleton and not the marketing hero, the exported manifest parses with `/app/` as `start_url`, no white-on-white `--brand-primary` declarations remain, and `git diff --check` passed. `npm --prefix web run lint` exited 1 at the existing interactive `next lint` ESLint-setup prompt. No frontend test script exists. The in-app browser timed out on `localhost:3000`, so browser interaction/visual verification remains unavailable. No deploy, push, or production settings changes.

Next checkpoint: inspect final diff, confirm manifest and changed foregrounds, and commit/push only when the user is ready; then check installed-app launch and in-app menu transitions in the deployed preview on mobile and desktop.

### 2026-10-19 — legacy onboarding UI retirement

Removed the obsolete `/onboarding` page and stylesheet, its command-palette entry, dashboard branch, and stale classroom copy. There is no route redirect or alias; static export omits `/onboarding`. The mandatory `/complete-profile` flow, profile editor, data types, backend onboarding API, and stored data remain intact. Updated project/deployment docs and added ADR 0013. Post-change web typecheck passed and production build passed (39 static routes, no `/onboarding`) after an elevated rerun; an earlier sandbox attempt failed writing generated Next files with Windows `EPERM`. Lint still opens the existing first-run ESLint prompt and exits 1. `git diff --check` passed. No deployment or production change.

Next checkpoint: review the final diff; commit and push only when the user is ready, then verify the hosted `/onboarding` path returns not found after deployment.

## 2026-10-20 — Windows desktop implementation checkpoint

Added the Electron package around the complete `web/` static export, with isolated desktop lockfile, secure `sharpmind://app` protocol, validated IPC, Windows safeStorage-backed Supabase sessions, fixed auth callbacks, native downloads, NSIS/MSI configuration, and release docs/ADR 0014. Desktop tooling remains outside root workspaces. No database migration, production service setting, data, deploy, or push changed.

Validation passed: `npm run build`; `npm run typecheck:all`; desktop security suite (5/5, including public key validation); desktop syntax/typecheck; backend email/OTP focused suites (37/37); CORS tests (2/2); desktop web export (40 routes); `npm ci --dry-run --ignore-scripts`. `npm --prefix web run lint` exits 1 at the existing interactive Next ESLint setup prompt; web has no test script. Electron Builder accepted its configuration and began packaging but no artifact appeared; an earlier attempt failed `getaddrinfo ENOTFOUND github.com`, and later runtime/download attempts were interrupted after no progress. No `.exe`/`.msi` exists; native GUI smoke is unverified. Production requires exact Supabase redirect allowlists and the deployed backend `CORS_ORIGIN` to include `sharpmind://app`. Next: run root and desktop `npm ci` separately, then package/install/test on a network-enabled Windows x64 host.
### 2026-10-27 — Graphify shared agent memory setup

Installed the Graphify skill from `Graphify-Labs/graphify` into `.agents/skills/graphify` using `npx skills add Graphify-Labs/graphify` (exit 0). Added ADR 0015 and root `AGENTS.md` instructions for graph-first repo exploration and a Graphify refresh before each final repo response; `.ai/` remains the durable decision/session record. The official CLI install (`uv tool install graphifyy`) did not finish: dependency resolution succeeded, then PyPI wheel downloads timed out/stalled (`tree-sitter-powershell` was the first explicit timeout). No `graphify-out/` was generated and no query/update was run. Next: install CLI on a network path that completes the wheels, run `graphify install --project --platform codex`, build the graph, and review sensitive-file exclusions.
### 2026-10-27 — Graphify installation and initial graph (continuation)

User installed `graphifyy==0.9.96` after setting `UV_HTTP_TIMEOUT=300` and `UV_HTTP_RETRIES=5`, and ran `graphify install --project --platform codex`. Verified the tool environment with `uv tool list`; the venv interpreter imports Graphify. The `graphify.exe` launcher fails in this execution context with `ModuleNotFoundError: graphify`, so used `python -m graphify` via the uv tool venv.

Added `.graphifyignore` for third-party skill trees, session transcripts, and the credentials-bearing root `AGENTS.md`. Built a directed code-only graph: 487 source files, 3,086 nodes, 6,762 edges, 162 communities. Graph `explain` and focused `query` passed. `graphify-out/graph.json`, `GRAPH_REPORT.md`, and `manifest.json` are configured as shareable; per-machine paths and caches are ignored. Full scan detected 56 docs and 4 images (skipped to avoid external model/API use), 14 SQL files (optional parser missing), 56 code files with no symbols, and two styling token files flagged sensitive. No application code or deployment target was changed. Next: optional SQL extra, safe doc extraction, and verify incremental update using the venv Python fallback.


## 2026-10-27 Graphify setup completion

User completed the retryable Graphify CLI install and Codex project integration. Rebuilt from the current repository scan; final refresh has 3,505 nodes, 7,324 links, 195 communities. The SQL parser imports successfully. `.graphifyignore` excludes skills, session notes, and credential-bearing `AGENTS.md`; code-only mode omits docs/images. Verified that `graphify update . --directed` is invalid in v0.9.96, corrected root agent guidance to the supported `graphify update .` command and documented graph direction semantics. Graphify query/explain produced source-linked OTP limiter evidence. No app code changed.


### 2026-10-27 — Full Graphify extraction

User approved whole-monorepo scope after Graphify detected 529 files. Rebuilt code graph and semantically extracted all 41 documents plus 4 images in seven chunks; chunk schemas and coverage were validated (45/45 files, no partial reads). Final graph: 3,273 nodes, 7,007 links, 195 communities; zero dangling endpoints and eight self-loops. The first code-only extraction was blocked by Graphify's node-shrink guard; rerun with `--allow-dedup-shrink`, preserved prior graph backup, then built the complete graph. Generic community names remain. Two sensitive CSS token files and configured skill/session/AGENTS exclusions remain out of graph. No app code, production data, migration, deploy, or push changed.

### 2026-10-29 — Electron Windows installation attempt

Resumed the Windows desktop release checkpoint. Verified Supabase project `vscprtuinxopistikpcs` and retrieved its publishable key for the local build without printing it. Vercel environment inspection for `sharp-mind-web` returned HTTP 403 due to team authorization; local desktop build inputs were sufficient. `npm --prefix apps/desktop test` passed 5/5 and `npm --prefix apps/desktop run typecheck` exited 0. The desktop package lock reinstall succeeded with zero reported vulnerabilities. `npm --prefix apps/desktop run package:win` completed the Next static export (40 routes) but the Electron 44.9.1 Windows ZIP download timed out after 600,000 ms at 12%, as confirmed by the user's pasted output. A retry via Electron's documented `npmmirror` mirror produced no usable runtime or installer. Partial archive downloads remain; there is no `electron/dist/electron.exe`, app folder, installer, or MSI. Root and desktop tracked source/lockfiles remain unchanged; only ignored build outputs and local node_modules were touched. Next: use a network that completes the official archive or a trusted checksum-verified mirror, then package, verify, install, and smoke-test the app.

### 2026-10-29 — GitHub Actions Windows installer workflow

Added `.github/workflows/windows-desktop.yml` (push to `main` and manual dispatch) to install root/desktop dependencies, run `package:win` on `windows-latest`, and upload `.exe`/`.msi` artifacts. Removed the unused root `electron@^45.0.0` dependency and updated `package-lock.json`, preserving the standalone desktop package's Electron 44.9.1. Documented GitHub repository variables and artifact download steps; amended ADR 0014. Baseline and post-change checks passed: both lockfile dry-runs, 5 desktop tests, desktop JS syntax checks, `npm run typecheck:all`, full `npm run build` (landing 16 routes, web 40 routes, backend), workflow YAML parse, and `git diff --check`. Local Electron runtime download remains incomplete; the GitHub-hosted workflow has not been run. Next: user sets the three public GitHub Actions variables, pushes to `main` or manually starts the workflow, then downloads and tests the artifact. No remote GitHub settings, production services, deployment, or push changed.


## 2026-12-19 — Cookie Consent System, Policy & Reload Fix

- **Reload bug root cause & fix:** `SupabaseAuthAdapter.onAuthStateChange` emitted new `session`/`user` object references on every tab focus (`SIGNED_IN` / `TOKEN_REFRESHED`), causing `WorkspaceShell` (`[user]`) to reset `profileSetupState` to `'checking'` and unmount the workspace, while also re-running profile/complete-profile effects and unverified-email toasts. Added `areUsersEqual`/`mergeSession` in `web/src/lib/auth/auth-context.tsx`, primitive deps + ref guards in `WorkspaceShell.tsx`, `profile/page.tsx`, `complete-profile/page.tsx`, `ActionToastContext.tsx`, `web/src/app/page.tsx`, and memoized `theme-context.tsx`.
- **Cookie system & policy:** Built self-contained cookie consent libraries, monochrome confirmation popup + customize preferences modal, live `/cookies` policy controls, updated December 2026 policies (`privacy@sharpmind.live`), and footer/sidebar triggers independently in `landing/` and `web/`. Functional toggles genuinely control persistence of theme and sidebar state when denied; analytics remains off by default until opt-in.
- **Checks passed:** `typecheck:landing`, `typecheck:web`, `typecheck:backend` (all exit 0); `landing` static export 16/16 (exit 0); `web` static export 40/40 (exit 0); `git diff --check` (exit 0).
- **Unverified / Next checkpoint:** Commit & deploy through the normal Git-triggered Vercel pipeline, then visually test the cookie confirmation popup, Customize modal, `/cookies` controls, and tab-switching inside `/app` on desktop & mobile. `graphify update .` previously refused to shrink `graph.json` due to missing `tree_sitter_sql`; install `graphifyy[sql]` if full SQL AST refreshes are desired.


## 2026-12-19 — Complete Removal of AI Tutor / Doubt & AI Next Action

- **Rule captured:** Always remove requested features completely from codebase to live database everywhere.
- **Removed:** AI Tutor / Doubt (`tutor_sessions`, `tutor_messages`, `backend/src/modules/tutor`, `web/src/app/app/tutor`, `web/src/components/tutor`, `web/src/lib/adapters/tutor`, `tutor.ts` -> shared `ai.ts`, `api-client.tutor`, `'socratic_tutor'`/`'tutor_interaction'`, UI/icon/marketing refs) and AI Next Action (`student_profiles.next_action`, old `web/src/app/app/page.tsx` dashboard, `nextAction`/`next_action` across services/adapters/types/UI). Replaced `/app` with an empty **Home** page (`web/src/app/app/page.tsx`).
- **Database migration applied live:** `infra/supabase/migrations/20261219000001_remove_tutor_and_next_action.sql` applied to `mindsharp` (`vscprtuinxopistikpcs`). Verified live: `tutor_sessions`, `tutor_messages`, and `student_profiles.next_action` removed; check constraints tightened; shared `ai_audit_logs` preserved.
- **Verification:** `typecheck:landing`/`web`/`backend` (all 0), focused backend tests 51/51 passed, `landing` build 16/16 (0), `web` build 39/39 (0), `backend` build (0), `git diff --check` (0). Zero remaining refs across `web/src`, `backend/src`, `landing/src`, `packages/`.
- **Next checkpoint:** Waiting for user instructions on what to build in the empty Home page (`/app`), or commit & deploy when ready.


## 2026-12-19 — Complete Removal of Study Planner & Analytics

- **Removed everywhere (codebase + live DB):** `backend/src/modules/planner`, `backend/src/modules/analytics`, `review-analytics.agent.ts`, `planner.test.ts`, `academic-analytics.test.ts`, `web/src/app/app/planner`, `web/src/app/app/analytics`, routes in `backend/src/app.ts`, `api-client` namespaces, shared `ai.ts`/`phase7.ts`/`student-model.ts` types (including `todaysPlan`), `focus` `task_id` linkage, Sidebar/TopBar/CommandPalette entries, `'planner'`/`'analytics'` icons, and marketing feature cards. Cookie-consent `analytics` preference category intentionally preserved.
- **Database migration applied live:** `infra/supabase/migrations/20261219000002_remove_planner_and_analytics.sql` applied to `mindsharp` (`vscprtuinxopistikpcs`). Dropped `study_sessions.task_id`, `plan_sessions`, `planner_tasks`, `study_plans`, and `academic_reviews` (verified absent via SQL).
- **Verification:** `typecheck:landing`/`web`/`backend` (all 0), backend AI tests 17/17 passed, `landing` build 16/16 (0), `web` build 37/37 (0), `backend` build (0), `git diff --check` (0). Zero remaining refs across `web/src`, `backend/src`, `landing/src`, `packages/`.
- **Next checkpoint:** Commit & deploy when ready, or tell me what to build inside the empty `/app` Home page.


## 2026-12-19 — Brilliant.org-Style Interactive Home Page (`/app`)

- **Confirmed prior commit:** `a7678b6` (`fix email and complete profile`) is already committed on `main`.
- **Built (`web/src/app/app/page.tsx` + `web/src/components/home/`):**
  - `home-courses.ts` (5 tracks, 18 lessons: Calculus, Motion & Kinematics, Chemical Reactions, Waves & Trigonometry, Vectors & Forces; `DAILY_XP_GOAL = 50`, domain filters, level/week helpers).
  - `use-learning-progress.ts` (per-user `localStorage` persistence gated on `functional` cookie consent, current/best streak, daily XP, 25% replay XP, safe `DEFAULT_PROGRESS` reset on `storageKey`/consent switch).
  - `InteractiveLab.tsx` (7 live SVG labs: slope/tangent, Riemann sum, projectile motion, balance water/methane equations, wave explorer, unit circle, force vector).
  - `LessonPlayer.tsx`, `HomeExperience.tsx`, `Home.module.css` (streak & daily XP ring hero, 7-day pills, connected course path, domain filter tabs, animated modal lesson player with hints/explanations/celebration, dark/light themes, responsive mobile layout, `prefers-reduced-motion`).
- **Verification:** `npm run typecheck:web` (exit 0), `npm --prefix web run build` (exit 0, 37/37 static routes, `/app` = `14.8 kB` / `185 kB` First Load JS), `git diff --check` (exit 0, CRLF warning on `web/src/app/app/page.tsx` only).
- **Unverified / Next checkpoint:** Commit & push to Vercel when ready, visually verify `/app` on desktop & mobile (including dark/light themes, sliders, streak increment, and replay XP). Optional next step: sync streaks/XP to a Supabase table for cross-device persistence.


## 2026-12-19 — Home Page v2 Active Learning Engine Upgrade

- **Researched Brilliant.org / PhET / Mathigon pedagogy** (Predict–Observe–Explain, active problem-solving first, progressive hints, misconception-specific feedback, low-floor/high-ceiling scaffolding, mastery stars, mistake review).
- **Upgraded `web/src/components/home/`:** replaced `home-courses.ts` with `curriculum-types.ts`, `evaluate-answer.ts`, and `courses/{calculus,motion,reactions,waves,forces,index}.ts` (**5 tracks · 23 lessons · 59 steps · 21 live lab embeds**; `16` MC with per-choice diagnostics, `23` numeric with common-mistake checks, `17` live `lab_target`, `3` `order_steps`). Upgraded `InteractiveLab.tsx` to **8 animated SVG labs** (added `EnergySkateLab`, `requestAnimationFrame` launch/wave/ramp physics, secant→tangent `Δx`, bonded atom clusters + balance beam, unrolling unit-circle sine wave, live FBD arrows). Upgraded `LessonPlayer.tsx`, `use-learning-progress.ts`, `HomeExperience.tsx`, and `Home.module.css` with progressive hints, worked steps, mastery stars, accuracy %, Key Takeaways card, Concept Sheet drawer, and Mistake Review queue.
- **Verification:** `npm run typecheck:web` (exit 0), `git diff --check` (exit 0), `npm --prefix web run build` (exit 0, `37/37` static routes, `/app` = `37.2 kB` / `208 kB` First Load JS). Zero new deps, zero backend/DB changes.
- **Unverified / Next checkpoint:** Visually test `/app` in browser (both themes, mobile, animations, mistake review, numeric/order/lab challenges) and commit/push to Vercel when ready. Optionally sync `lessonMastery`, `missedSteps`, streaks, and XP to Supabase for cross-device persistence.


## 2026-12-25 — Full Localhost Setup (Vercel Pause Mode)

- Configured gitignored local env files: `landing/.env.local` (`NEXT_PUBLIC_APP_URL=http://localhost:3000`), `web/.env.local` (added `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`, `NEXT_PUBLIC_LANDING_URL=http://localhost:3001`), and `backend/.env` (local `PORT`, `CORS_ORIGIN`, `APP_URL`, `LANDING_URL`; Supabase keys load from root `.env`).
- Updated 3 hardcoded `https://sharpmind.live` links in `web/` (`Header.tsx`, `Footer.tsx`, `TopBar.tsx`) to `process.env.NEXT_PUBLIC_LANDING_URL || 'https://sharpmind.live'` and added `start-local.ps1` launcher.
- Started all 3 local dev servers (`backend :4000`, `web :3000`, `landing :3001`). Verified: `typecheck:web` exit 0, `/api/v1/health` 200, `/api/v1/health/db` 200 (`connected`), CORS preflight 204 for `http://localhost:3000`, all checked web & landing routes 200.
- Next checkpoint: keep Supabase active, verify `http://localhost:3000/**` is in Supabase Auth Redirect URLs, copy optional `RESEND_API_KEY`/AI keys from Vercel to `backend/.env` if needed, and test interactive flows in browser at `http://localhost:3000`.


## 2026-12-25 — Study Ecosystem Zone, Dark/Light Wipe Fix & Micro-Interactions

- Fixed full light-mode parity across `tokens.css`, `globals.css`, `WorkspaceShell`, `Sidebar`, `TopBar`, `CommandPalette`, `NotificationsDrawer`, and `Home.module.css`.
- Added View Transitions API circular dark/light mode wipe expanding from the click origin in `theme-context.tsx` (with CSS fallback and `prefers-reduced-motion`).
- Created `web/src/components/ui/interactions/` (`ThemeSquashToggle`, `MagneticButton`, `HoldToConfirmButton`, `GlideTabs`, `ProgressActionButton`) preserving existing push-down button animations and applying each interaction only where purposeful:
  - Toggle squash + wipe: `TopBar` + `ProfilePage`
  - Magnetic wrapper: Hero primary CTA on `/app`
  - Hold to confirm: `Sign Out` (`TopBar`) + `Reset local progress` (`HomeExperience` Concept Sheet)
  - Tap pill glide: Domain filters (`/app`), Riemann Left/Midpoint/Right (`InteractiveLab`), Current Class (`ProfilePage`)
  - Button → progress → button morph: `Check answer / Verify lab goal` (`LessonPlayer`) + `Save Profile Changes` (`ProfilePage`)
- Upgraded `/app` into a Study Ecosystem Zone with ambient dual-radial background, live badge, time-of-day greeting, and quick-jump tiles for Classroom Stream, Curriculum Library, and Student Identity.
- Verified: `typecheck:web` (exit 0), `git diff --check` (exit 0), HTTP 200 on `/`, `/app/`, `/app/profile/`, `/login/`. Run `npm --prefix web run build` after stopping the dev server before deploying to Vercel.


## 2026-12-25 — Classroom Overhaul & Verified Flagship Bank

- Audited live Supabase (`subjects`: 6, `curriculum_nodes`: 106 chapters, `questions`: 52 rows with ~40 `Unique Test PYQ:` test artifacts filtered out cleanly in UI; 16 topics carry real `simulationId`s).
- Upgraded `classroom/page.tsx` for strict profile-class scoping (no `All / 11 / 12` toggles), cleaned `ChapterListView.tsx` & `TopicListView.tsx`, upgraded `MathFormula.tsx`/`.module.css` (word-equation rendering + light theme), and overhauled `TopicDetailView.tsx` (strictly conditional `Visual Artifact` tab with `SIMULATION_GUIDES`, Boards `PYQ 2019–2026 | NCERT | Practice` vs JEE `PYQ | Practice`, step-by-step solution toggles).
- Created `web/src/lib/curriculum/curated-topic-bank.ts` with verified flagship `Electric Charges and Fields` PYQs, NCERT exercises, and Easy → Advanced practice questions grounded in web search results (zero fabricated data).
- Verified: `typecheck:web` (exit 0), `git diff --check` (exit 0), HTTP 200 across all checked Classroom routes.
- Next checkpoint: visually test Classroom in both Dark & Light modes, confirm if `Unique Test PYQ:` DB rows should be deleted, and expand verified PYQ/NCERT ingestion chapter-by-chapter via bulk script or verified JSON feeds.


## 2026-12-25 — Sitewide Formatted Math Equations (`RichMathText`)

- Added `<RichMathText />` in `web/src/components/ui/MathFormula.tsx` (plus `.inlineMath`/`.inlineSym` CSS and improved `^`/`_` parsing for `10^-6`, `x^(1/2)`, `q_enc`, `[M^0 L^0 T^0]`, LaTeX macros, `$...$`/`\(...\)`, and `=>`/`<=`/`>=`/`!=`).
- Wired across `FormulaCard`, `TopicDetailView` (notes, takeaways, tips, misconceptions, simulation guides, questions, options, hints, solutions, answers), `ChapterListView`, `TopicListView`, `LessonPlayer`, and `HomeExperience`.
- Verified: `typecheck:web` (exit 0), `git diff --check` (exit 0), HTTP 200 across Home & Classroom routes.


## 2026-12-27 — Desktop Focus Suite (Regain Clone) & Standalone Expo Mobile App

- **Desktop Focus (`apps/desktop/` + `web/src/components/focus/`):** Gated strictly to Electron (`window.sharpMindDesktop`) so `Focus` stays hidden on plain web browsers. Added Electron IPC (`setStrictMode` Always-on-Top + `powerSaveBlocker` + close guard, `setFullscreenFocus`, `notify`, `getStatus`). Built full 4-tab Regain clone: Timer (Pomodoro/Countdown/Stopwatch, subject tags, Web Audio synthesized soundscapes, Strict Mode, Focus Guard), Block & Limits (Reels/Shorts toggles, daily caps, YouTube Study Mode allowlist, Smart Schedules), Focus Rooms, and Insights.
- **Standalone Expo Mobile App (`apps/mobile/`):** Built complete Expo SDK 53 + Expo Router app outside root workspaces sharing the same Supabase Auth & backend API (`login`, `signup`, 5 tabs: `Home`, `Classroom`, `Focus`, `Library`, `Profile`), plus `focus-blocker.ts` documenting native Android `AccessibilityService` / iOS `FamilyControls` integration for OS-level Reels/Shorts blocking. Added `query-string` to fix `expo-router@5.0.0` web bundling.
- **Verification:** `desktop typecheck` (0), `desktop test` (5/5), `typecheck:web` (0), `mobile typecheck` (0), `mobile export:web` (0, 788 modules), `git diff --check` (0).
- **Next checkpoint:** Preview mobile app in browser (`http://localhost:8081`) / Expo Go; note real system-wide Reels/Shorts blocking requires an EAS development build with native Android/iOS modules, and multiplayer Focus Room presence is local preview until wired to Supabase Realtime.

### 2026-12-27 — Expo SDK 53 Alignment & Phone Compatibility Fixes

- Fixed all `expo-doctor` issues (15/18 → **18/18 passed**): added `.expo/` and `apps/mobile/dist/` to root `.gitignore`, installed missing `expo-font@~13.3.2` (registered in `app.json`), aligned `expo-router@~5.1.11`, `react-native@0.79.6`, and `react-native-screens@~4.11.1`, and installed `react-native-url-polyfill@^4.0.0`.
- Applied phone/Expo Go runtime fixes: native URL polyfill in `src/lib/supabase.ts`, LAN IP rewriting in `src/lib/api.ts`, `useSafeAreaInsets()` tab-bar padding in `(tabs)/_layout.tsx`, `SafeAreaView edges={['top']}` across all 5 tabs, explicit `Switch` colors in `profile.tsx` & `focus.tsx`, and functional `setSessions` updater in `focus.tsx`.
- Verified: `npx expo-doctor` 18/18 (0), `mobile typecheck` (0), `mobile export:web` (0, 793 modules, 37 assets), Android JS bundle `--no-bytecode` (0, 1072 modules, 43 assets; temp output cleaned), `git diff --check` (0, CRLF warnings only).
- Honest Windows note: local `expo export --platform android` with Hermes bytecode hits `spawn UNKNOWN` on local `hermesc.exe` after all 1072 modules bundle cleanly; Expo Go and EAS Linux cloud builds are unaffected.
- Restarted Expo dev server cleanly (`--web --clear --port 8081`).

### 2026-12-27 — Hermes `Invalid regular expression: Invalid flags` Fix

- **Root cause from phone screenshot:** `[runtime not ready]: SyntaxError: 120739:73:Invalid regular expression: Invalid flags, js engine: hermes` came from `query-string@10.0.1`, which uses ES2024 `/v`, `/gv`, `/ivy` regex flags (`/\p{Surrogate}/v`, `/%[\da-f]{2}/ivy`, etc.) and `.toSorted()` — unsupported in Expo SDK 53 Hermes.
- **Fix:** Pinned `query-string@7.1.3` in `apps/mobile/package.json` (`expo-router` only calls `queryString.stringify(focusedParams, { sort: false })`) and restarted Metro with `--clear`.
- **Verified:** `npx expo-doctor` **18/18** (0), `mobile typecheck` (0), `mobile export:web` (0, 794 modules, 37 assets), fresh Metro Android bundle (HTTP 200, 132,449 lines, `0` `/v` flags, `0` `toSorted()`, `0` non-`gimsuy` `new RegExp` flags), fresh Metro iOS bundle (HTTP 200, 132,762 lines, `0` `/v` flags, `0` `toSorted()`).
- **Next:** Reload Expo Go on the phone (force-close or press `R` / rescan QR so it drops the old cached bundle).

### 2026-12-27 — Full Cross-Platform Audit, Real Windows Shield, Native Android Reels/Shorts Blocker & Mobile Parity

- Fixed critical audit findings: `apps/mobile` `library.tsx` (`study_materials` → real `public.materials`), `web` `supabase-curriculum-adapter.ts` `getAllMaterials`/`getMaterial` wired to `public.materials`, `backend/src/lib/logger.ts` `pino` secret header redaction, `focus.service.ts` completing paused sessions, `api-client` stale `taskId` removed, `FocusSuite.tsx` StrictMode-safe timer/API sync + real Supabase Realtime Presence rooms (`sharpmind:focus-rooms:presence`).
- Built real Windows Focus Shield (`apps/desktop/focus-monitor.cjs` + IPC in `main.cjs`/`preload.cjs` + 3 new unit tests; desktop suite **8/8 passed**).
- Built real native Android Kotlin Expo module (`apps/mobile/modules/sharpmind-blocker/` — `ReelsBlockerService.kt`, `BlockerOverlayActivity.kt`, `BlockerConfigStore.kt`, `SharpMindBlockerModule.kt`), config plugin (`plugins/withSharpMindBlocker.js`), PNG icons/splash, Play Store `eas.json` (`app-bundle`), GitHub Actions `.github/workflows/android-build.yml`, and full mobile parity across Auth (OTP + reset), Home (10 lessons, real date streaks, XP bar), Classroom (drill-down notes/formulas/PYQs), Library (`public.materials` + official portals), Focus (wall-clock timer, API sync, native permission checklist + Play-Store disclosure modal, UsageStats, blocked log, Realtime rooms, 7-day chart), and Profile (editable + password change).
- Updated `landing/` & `web/` `download/page.tsx` with honest status badges & env-configurable download URLs.
- All builds & checks passed: `backend build` (0), focused backend tests (**38/38**), `landing build` (**16/16**), `web build` (**37/37**), `desktop typecheck` (0) & `test` (**8/8**), `mobile typecheck` (0), `expo-doctor` (**18/18**), `mobile export:web` (**803** modules), `mobile export android --no-bytecode` (**1076** modules).
- Honest blockers: PC lacks JDK/Android SDK/Electron binary, so final APK/AAB & `.exe`/`.msi` compilation must run via GitHub Actions or `eas build`, then tested on physical Android/Windows devices with release signing credentials before Play Store/public launch.
