# Current State — SharpMind

**Last Verified:** 2026-10-29 (desktop GitHub Actions workflow added; all app builds/typechecks pass; Actions artifact not yet generated)
**Architecture:** Tri-Project Monorepo with Strict Domain Separation & Continuous Vercel Deployability  
**Topology:**
- `landing/` → `https://sharpmind.live` (Public Marketing & Landing Site)
- `web/` → `https://app.sharpmind.live` (Student Academic OS Workspace)
- `backend/` → `https://api.sharpmind.live` (Express API Server & Vercel Serverless Function)

---

## 1. Verified Deployment Status

All three deployment targets build independently from their configured project roots:

| Project | Configured Vercel Root | Build Command | Output Mode | Status |
|---|---|---|---|---|
| **Landing** | `landing` | `npm run build` | Next.js 15 Static Export (16/16 routes) | ✅ Verified (Exit Code 0) |
| **Web** | `web` | `npm run build` | Next.js 15 Static Export (36/36 routes) | ✅ Verified (Exit Code 0) |
| **Backend** | `backend` | `npm run build` | Node CommonJS / `@vercel/node` | ✅ Verified (Exit Code 0, 276/276 tests pass at 2026-10-14 local verification) |

---

## 2. Domain & API Architecture

- **Public Landing (`landing/`):**
  - Completely decoupled from Supabase client authentication and backend databases.
  - CTAs point directly to `https://app.sharpmind.live/signup` and `https://app.sharpmind.live/login`.
- **Student Web Application (`web/`):**
  - Root route (`/`): Dynamically routes authenticated sessions to `/app` (Dashboard) and unauthenticated visitors to `/login`.
  - API Client: Centralized in `web/src/lib/api.ts`, using `NEXT_PUBLIC_API_URL=https://api.sharpmind.live`.
  - Supabase Auth: Sessions hydrated via remote Supabase instance (`https://vscprtuinxopistikpcs.supabase.co`).
- **Backend API (`backend/`):**
  - Dual deployment: Vercel serverless function entrypoint (`api/index.ts` with `vercel.json`) + standalone long-running server (`src/server.ts`).
  - Production health checks: `GET /health` and `GET /api/v1/health` (status, uptime, version), `GET /api/v1/health/db` (live Supabase connection ping).
  - CORS Allowlist: Restricts browser requests strictly to `https://sharpmind.live` and `https://app.sharpmind.live` in production.

---

## 3. Implemented Capabilities Baseline

- **Phases 01–07 Completed:**
  - Authenticated Web Shell, Command Palette (`Cmd+K`), Theme Switcher.
  - Supabase Database (41 tables with 100% Row Level Security).
  - Curriculum Engine (NCERT Class 11-12 across Physics, Chemistry, Math, Biology).
  - Academic Knowledge Graph with DAG cycle detection.
  - Verified PYQ Question Bank (JEE Main, JEE Advanced, NEET).
  - Persistent Student Model (BKT + exponential retention decay).
  - Diagnostic Cold-Start Assessment & Adaptive Backlog.
  - Adaptive Study Planner & SM-2 Spaced Repetition Engine.
  - NTA-Style Test Runner & Behavioral Post-Test Diagnostics.
  - Mistake Notebook with 10 root-cause error classifications.
  - Grounded 8-Factor Exam Readiness Gauge & Target Simulator.
  - Socratic AI Tutor Engine (10 modes with anti-answer-leak guardrails).
  - Provider-Agnostic Model Router (Gemini, Groq, OpenRouter).
  - Pre-signed Direct Storage Uploads (`sharpmind_files` bucket).
  - Distraction-Free Focus Studio & Academic Health Score.
  - 14 Interactive STEM Visual Simulations.

---

## 4. Verification Baseline (2026-10-14)

- `npm run typecheck:all`: 0 errors across landing, web, and backend.
- `npm run build`: 16/16 landing static pages, 39/39 web static pages (including `/verify-email`, `/dashboard`, `/app/profile`), and backend `tsc` compilation with automated email template asset copying succeeded cleanly (exit code 0).
- `npm --prefix backend run test`: 27 test suites, 276/276 tests passed with 0 failures (including email, OTP, authorization, webhook, and retention regression coverage).
- **Phases 1, 2 & 3 Completed (2026-10-14)**:
  - **Phase 1 (Complete Email OTP Verification)**: Modernized `web/src/app/verify-email/page.tsx` with a Continue button requesting OTP through the backend rate-limited endpoint, 6-digit numeric OTP inputs with auto-advance and paste support, Supabase Auth `verifyOtp` integration across `AuthAdapter`, `SupabaseAuthAdapter`, `LocalAuthAdapter`, and `AuthContext`. Removed simulated confirmation button and demo token behavior. Added persistent, accessible verification notice banner in `WorkspaceShell` when `user && !user.isEmailVerified`, updating immediately upon authoritative session refresh.
  - **Phase 2 (OTP Rate Limiting & Verified-User Authorization)**: Implemented `20261014000002_otp_rate_limiting.sql` migration creating `otp_send_logs` with advisory-locked atomic procedure. Added `OtpRateLimitService` enforcing rolling 60-minute maximum 3 requests, 60s cooldown, case-insensitive email normalization, and neutral responses preventing user enumeration. Created `requireVerifiedEmail` middleware deriving verification status strictly from authoritative Supabase Auth data (`authUser.email_confirmed_at`), applied to AI tutor sessions, study materials, and assessment submissions.
  - **Phase 3 (Seven-Day Unverified Account Retention)**: Implemented `RetentionService.cleanupUnverifiedAccounts` with authoritative Supabase Auth cutoff (> 7 days), immediate pre-deletion verification re-check preventing race conditions, and safe batch deletion via Supabase Admin API (`supabase.auth.admin.deleteUser`). Cascades cleanly through Postgres foreign keys. Added protected `POST /api/v1/auth/retention-cleanup` endpoint.
  - Viewport-aware hamburger/cross toggle in `TopBar` using 900px breakpoint and accurate ARIA attributes.
  - Secure password hashing and strict persistence validation in local settings and auth adapters.
- **Email System Integration (2026-10-14)**:
  - Created responsive HTML templates: `backend/src/emails/templates/welcome.html` (7-day notice, verify button to `app.sharpmind.live/verify-email`, non-automatic notice, fallback URL) and `backend/src/emails/templates/verification-success.html` (success confirmation, open button to `app.sharpmind.live/dashboard`).
  - Implemented `EmailService` (`backend/src/emails/email.service.ts`): Resend client integration, authoritative Supabase Auth verification gating (`email_confirmed_at`), safe PII log masking, dual-layer idempotency (in-memory TTL + Supabase user metadata), and robust fallback template resolution.
  - Implemented `/api/v1/auth/welcome-email`, `/api/v1/auth/verification-success-email`, and `/api/v1/auth/webhook` in `backend/src/modules/auth/`.
  - Added seamless `/dashboard` redirect page (`web/src/app/dashboard/page.tsx`) routing directly into the active student workspace (`/app`).
- **Dev Server Active (`npm run dev:web`)**:
  - `GET /` → HTTP 200 OK
  - `GET /app/profile` → HTTP 200 OK
  - `GET /app` → HTTP 200 OK
  - `GET /login` → HTTP 200 OK
  - `GET /profile` → HTTP 307 redirect to `/app/profile`
- **Bug Fixes (2026-10-14 Morning)**:
  - **OneDrive Sync Conflict Resolution**: Restored 21 files that were renamed to `*-AashishHP.*` during directory relocation and removed all duplicate conflict copies.
  - **Windows `fs.Dirent` Reparse Tag Patch**: In `web/patch-fs.js` and `landing/patch-fs.js`, patched `fs.Dirent.prototype.isFile` to fall back to `statSync(path).isFile()` when libuv flags reparse tags as `UV_DIRENT_LINK`, allowing Next.js `getFilesInDir` to reliably discover all app router pages on Windows.
  - **Static Export Suspense Bailout**: Replaced top-level `useSearchParams()` call in `useProtectedRoute` with safe `window.location.search` inside `useEffect`, preventing static generation CSR bailout errors across all `/app` pages.

---

## 5. Security Action Items

- **Credential Rotation:** Test credentials previously committed in repo memory (`alpmlaapmp@gmail.com`) should be rotated in remote Supabase Auth.

## 6. Email/Auth Hardening Follow-up (2026-10-14)

- Browser email/OTP requests now use the shared API base URL resolver, so production builds target `api.sharpmind.live` instead of falling back to localhost.
- OTP limiting is fail-closed and uses only the atomic database RPC; Supabase resend failures return a retryable service error while preserving neutral account-existence messaging on successful requests.
- Resend receives stable per-user idempotency keys. Email templates escape interpolated HTML; persistent idempotency markers are written to admin-controlled `app_metadata` (legacy `user_metadata` markers remain recognized during rollout).
- Auth webhook calls require a separate `SUPABASE_AUTH_WEBHOOK_SECRET`; unsigned requests are rejected.
- Assessment routes require verified email before profile resolution. Cleanup age is fixed at seven days, checked again before deletion, and dry-run reports no longer count candidates as deleted.
- Apply `infra/supabase/migrations/20261014000003_secure_otp_rate_limiting.sql` after `20261014000002_otp_rate_limiting.sql`. OTP sending intentionally returns 503 until the atomic RPC is installed.
- No retention scheduler is configured. Configure the documented daily job only after the backend has a separate `RETENTION_SECRET` and dry-run results have been reviewed.
- Local validation: full backend suite 276/276; all workspace typechecks; backend build and template copy; web production export 39/39. `npm run lint` remains blocked because no ESLint configuration exists and `next lint` enters its first-run prompt. Production dashboards, DNS, migration application, Resend, and Supabase SMTP settings were not accessible for verification.

### Next Checkpoint

Apply migrations `20261014000002` and `20261014000003` in order, confirm Supabase Auth six-digit OTP/template and SMTP settings, configure backend email/webhook secrets and Resend sender verification, then run a controlled production signup/verification. Configure daily retention scheduling only after a reviewed dry run.



## Verification Continue Failure Follow-up (2026-10-15)

- Continue calls `POST /api/v1/auth/request-otp`; this exact unavailable message is emitted when atomic RPC `public.check_and_record_otp_send` errors or returns no row, before Supabase resend. Local route reproduction with a PostgREST `PGRST202` missing-function response returns HTTP 503 and does not call resend.
- Production migration state, logs, and deployed settings were inaccessible. A missing/unexposed RPC or a backend URL targeting a different Supabase project is the likely external cause; confirm against the backend's configured project. Apply `20261014000002` then `20261014000003` only if the RPC/table/privileges are absent.
- Added safe RPC name/code diagnostics and strengthened the exact HTTP 503 test. Verification now requires a refreshed Supabase session for the same verified user before dashboard navigation or success-email request; removed local session mutation that could mark an unrelated user verified.
- Local checks: focused OTP flow 14/14; full backend 276/276; all workspace typechecks; backend build/template copy; web production export 39/39; `git diff --check` passed. Lint is blocked by missing ESLint config and the `next lint` setup prompt. No frontend test script exists.
- Retention remains fixed at seven days with Admin API eligibility rechecks. No scheduler is configured; keep scheduling a documented manual step pending `RETENTION_SECRET` and a reviewed dry run.

### Next Checkpoint

Inspect live `/api/v1/auth/request-otp` status and safe PostgREST error code; confirm backend `SUPABASE_URL` matches the app project; apply both OTP migrations in order if needed; run controlled production signup/verification. Configure retention scheduling only after its separate secret and dry-run review.


### Read-only Supabase project check — 2026-10-15

- The Supabase project URL embedded in the deployed web client matches the repository's configured public Supabase URL. Its read-only PostgREST OpenAPI response does not expose `public.check_and_record_otp_send` or `public.otp_send_logs`; a read-only HEAD request for the table returned 404. This confirms the OTP limiter schema is absent or unexposed in that project. It does not prove the production backend targets the same project because its `SUPABASE_URL` setting is not accessible here.
- Do not submit a production OTP request during diagnosis: it may record a real limiter attempt and send mail if the backend is pointed elsewhere. Apply migrations `20261014000002` then `20261014000003` to the backend's intended Supabase project after verifying its URL matches the web project, then test with a controlled account.
- Read-only live checks: production health/API/DB checks returned 200; verification page returned 200; app-origin CORS preflight to `/api/v1/auth/request-otp` returned 204. These checks do not verify OTP dispatch or delivery.
- Fresh validation on unchanged HEAD: focused email + OTP tests passed 37/37, `npm run typecheck:all` passed, backend build passed and copied both templates, web build passed and exported 39 pages. Full backend suite was not safely completed because unrelated PYQ ingestion tests can reach the configured Supabase project; the sandbox run failed with local-socket permission errors, and the unrestricted run was stopped before reaching database-writing tests. Lint still prompts for initial ESLint setup.

### Signup welcome-dispatch recovery — 2026-10-15

- Signup now awaits the trusted backend welcome-email dispatch, checks HTTP and JSON success, prevents repeated form submission during dispatch, normalizes the email consistently, and passes only a delivery-status flag to the existing verification page. If Resend dispatch cannot be confirmed, the verification page explains that the user can still request the Supabase OTP.
- On this continuation, `npm run typecheck:all`, the focused email/OTP suites (37/37), and the web production build (39 static pages) passed. The first sandbox attempts for local-socket tests and Next output writes failed with EACCES/EPERM; permitted reruns passed. No browser E2E or production email/OTP request was run.
- The user requested read-only Supabase/Vercel tool access. Plugin discovery reports both installed and enabled, but no Supabase or Vercel service APIs are callable in this execution context; browser window inspection timed out on the retry. Production backend project, Resend settings, and logs remain unverified. The public frontend Supabase project still lacks/excludes the OTP limiter RPC/table per read-only schema inspection.
- Signup input now also applies the backend's conservative email syntax validation after trim/lowercase; it accepts provider and custom-domain formats without provider allowlisting. Disposable-domain enforcement remains a required Supabase before-user-created hook/configuration and is not implemented because it cannot be enforced reliably from the static frontend alone.

### Production OTP 503 investigation and welcome-link UX — 2026-10-16

- Supabase project `mindsharp` (`vscprtuinxopistikpcs`) is confirmed as the production backend RPC target: edge logs at 17:53–17:55 UTC show POST `/rest/v1/rpc/check_and_record_otp_send` returning HTTP 404/PGRST202 via the service-role request path. Read-only SQL confirms the function and `otp_send_logs` table are absent; the migration ledger has no OTP limiter migrations.
- Resend logs show both the custom welcome email and Supabase “Confirm your email address” email delivered immediately before the failing requests. `sharpmind.live` is verified with sending enabled. The 503 is the limiter RPC failure, not email dispatch.
- Applying migrations `20261014000002` and `20261014000003` was rejected by automatic review because this is a production schema/security-function change. Neither migration was applied. Explicit approval is required before retrying the intended migration action.
- Vercel project/deployment/environment reads return 403 for the current authenticated scope, so production Vercel configuration remains unverified. No deployment, production OTP request, or account cleanup was performed.
- Welcome-email links now include `step=otp`; the existing verification page opens its OTP-entry view directly and prompts for the code. Standard signup still uses Continue → rate-limited OTP request → OTP-entry view.
- Validation: focused backend email/OTP tests 37/37 passed; `npm run typecheck:all`, backend build/template copy, and web production build (39 routes) passed. `npm run lint` exits 1 at the Next.js interactive first-run ESLint setup prompt; no lint configuration was created. `git diff --check` passed.

## OTP length alignment — 2026-10-17

- User reports the delivered Supabase OTP has 8 digits while the verification page accepted only six. Updated the page's inputs, paste handling, auto-advance, validation, and copy to accept eight digits; updated the local auth adapter and responsive box sizing.
- The Supabase adapter still forwards the submitted code unchanged to `verifyOtp`; verification type, session handling, rate limiting, and migrations are unchanged.
- `npm --prefix web run typecheck` passed. Initial production build failed with Windows `EPERM` creating `web/.next/server/app/app/library`; retry outside sandbox is required to confirm build status.
- Next checkpoint: complete the web production build, then commit/push and wait for the configured production deployment before validating with a new 8-digit OTP.

- Validation completion: the permitted retry of `npm --prefix web run build` exited 0 and exported all 39 static routes, including `/verify-email`. The earlier `EPERM` was sandbox write access only.

### Required post-verification student profile setup — 2026-10-17

- OTP success now routes student accounts to a required one-time profile dialog (/complete-profile) with name, globally unique username, disabled email, and class 11/12/Dropper. Other roles continue to /app.
- Added profile_setup_completed independently of academic onboarding and case-insensitive global username uniqueness. Atomic completion uses a backend-authenticated RPC and server-derived user ID. Full academic onboarding also marks setup complete; existing fully-onboarded students are backfilled by migration.
- Added migration 20261017000001_required_student_profile_setup.sql; it has NOT been applied to Supabase. Apply before deploying these changes.
- Validation: all workspace typechecks passed; backend build/template copy passed; web production build exported 40 routes; focused profile route tests 3/3 passed after sandbox loopback restriction. Full backend suite was stopped after unrelated existing tests failed from sandbox loopback and external Supabase network errors; it was not rerun unrestricted because suites include external data-ingestion tests. Lint remains interactive due missing ESLint configuration. No frontend test script or browser E2E run.
- No production setting/data/migration was changed and no push/deployment was done.

## Signup availability and transient toast UX — 2026-10-18

- Root cause for duplicate OTPs: confirmed Supabase signup already sends its confirmation OTP; the web app then opened the verification page in its initial step, and Continue called the backend resend route, dispatching a second OTP. Signup now opens the OTP-entry step directly for Supabase-backed signup; the welcome-email link already enters that same step. Local auth retains Continue behavior.
- Added normalized email availability lookup before signup and duplicate-email handling for Supabase's obfuscated existing-account response. Added authenticated, case-insensitive username availability lookup during required profile setup; database uniqueness and completion RPC remain authoritative against races.
- Email availability responds with only `{available}` and receives the address in a POST body to avoid putting it in request URLs. This endpoint intentionally discloses whether an email exists and should have edge/WAF abuse controls; it fails closed if the DB lookup fails.
- Added global 5-second toast notifications with shrinking progress and close button, replacing inline status/error messages across signup/auth/profile and existing user-action surfaces. Action notices are global and transient; retry actions remain available where provided.
- No SQL migration or production setting change was made. Existing profile-setup migration `20261017000001_required_student_profile_setup.sql` is still required if it has not already been applied. OTP send rate limiting was not changed.
- Validation: `npm run typecheck:all` exit 0; focused backend tests (availability + required profile setup + OTP verification) 23/23 passed; `npm --prefix backend run build` exit 0 and copied email templates; `npm --prefix web run build` exit 0 and exported 40 routes; `git diff --check` passed (CRLF normalization warnings only). `npm --prefix web run lint` exit 1 because `next lint` prompted for initial ESLint configuration; none was created. No frontend test script or production/browser E2E is available/performed. Full backend suite was not run due existing tests that can access external Supabase/data ingestion.
- No production secrets/settings, data, deployment, or Git remote were changed.

### Next checkpoint

Review the complete diff, apply the existing profile-setup migration only if still pending, then deploy through the normal Git-triggered pipeline and verify signup email count, email/username availability behavior, toasts, and profile completion with a controlled account. Add platform-level abuse controls to the public email-availability endpoint before relying on it at scale.

## Monochrome whole-app UI refresh — 2026-10-18

- Reworked the public landing homepage with a responsive editorial hero, 70ms typewriter text with 35ms deletion and an 1800ms pause, labeled illustrative knowledge graph, requested metric strip, numbered feature cards, process steps, accessible expanding FAQ, and final CTA. Added compact mobile header navigation to the page sections.
- Applied monochrome design tokens and tactile primary/secondary/outline buttons across landing and signed-in web UI, including auth, settings, and academic workspace surfaces. Existing routes and data behavior remain intact; dedicated scientific visualization components retain their color encodings.
- Added Tailwind CSS 3/PostCSS/Autoprefixer in both independent frontend workspaces with per-root configs. Existing CSS modules remain supported. Replaced build-time Google font fetching with system/serif stacks to keep frontend builds independent of Google Fonts network access.
- No backend source, API, database, Supabase, Resend, auth, or deployment configuration was changed. No migration is required.
- Validation: `npm run typecheck:all` passed (landing, web, backend); full `npm run build` passed (landing 16 static routes, web 40 static routes, backend TypeScript/template build). After the final landing FAQ/step details, `npm --prefix landing run typecheck` and `npm --prefix landing run build` passed again. `npm run lint` exited 1 because the existing `next lint` script prompts for initial ESLint setup and no ESLint config exists. No frontend test script or browser E2E was available/run. `git diff --check` passed; output includes Windows line-ending normalization warnings only. No deployment/push performed.
- `npm install` completed after adding frontend toolchain packages and reported 9 audit advisories (3 moderate, 6 high); their baseline/new status has not been determined yet.

### Next checkpoint

Review the final diff and resolve/audit the reported npm advisories separately. After review, commit and push through the normal pipeline, then visually check the public homepage and signed-in workspace at desktop/mobile widths in the deployed preview. No production Vercel settings or external fonts need configuration; the system font fallback is intentional.

## App Navigation and PWA Entry Follow-up — 2026-10-19

- Fixed the monochrome contrast regression affecting active library filters, material actions, and other white primary controls: foreground text is now near-black wherever the primary surface is white.
- The authenticated workspace shell now lives in the shared `/app` layout, preserving its navigation during Next.js client transitions. App route loading and auth/profile restoration use responsive skeletons instead of full-screen spinners.
- The web app root routes an existing session to `/app` and signed-out users to `/login`; `web/public/manifest.json` starts the installed PWA at `/app/`.
- No backend, database, API, auth policy, or deployment config changed. ADR 0012 documents the routing/layout decision.
- Validation: `npm --prefix web run typecheck` exit 0; `npm --prefix web run build` exit 0 (40 static routes). `npm --prefix web run lint` exits 1 at the existing interactive `next lint` ESLint configuration prompt. In-app browser local preview timed out, so no visual browser check was completed.

## Legacy onboarding UI retirement — 2026-10-19

- Removed the obsolete web `/onboarding` wizard route and stylesheet, with no redirect or alias. Removed its command-palette link and dashboard completion branch; remaining academic-profile links point to `/app/profile`.
- Preserved the required `/complete-profile` gate and shared profile/domain logic, plus backend draft APIs and stored onboarding data for compatibility. No database migration or production data operation is required.
- Updated the project map, deployment route list, ADR 0009 context, and added ADR 0013.
- Pre-change `npm --prefix web run typecheck` passed. A sandbox build attempt hit Windows `EPERM` writing generated output; the permitted elevated rerun passed (`npm --prefix web run build`, exit 0) and exported 39 static routes with no `/onboarding`. Post-change `npm --prefix web run typecheck` passed. `npm --prefix web run lint` remains blocked at the existing interactive first-run ESLint setup prompt (exit 1); no web test script is configured. `git diff --check` passed. No deployment or production change was made.

## Windows Desktop Client — 2026-10-20

- Added `apps/desktop` as a standalone Electron package around the complete static `web/` export. It is intentionally outside root npm workspaces, with its own lockfile, so desktop dependencies do not enter existing Vercel target installs.
- Desktop shell uses `sharpmind://app`, a path/route allowlist, isolated preload bridge, sandboxed renderer, OS `safeStorage` for only Supabase Auth storage, validated auth callback deep links, and native Save As for downloads. Browser auth storage and redirects remain unchanged.
- Added static `/auth/callback/` and desktop signup/password-reset callback URLs. The existing backend, Supabase Auth, database, and RLS remain shared. No migration, production deployment setting, DNS, or production data was changed.
- Backend CORS defaults include `sharpmind://app`; any explicit production `CORS_ORIGIN` must be updated manually. Supabase must allow `sharpmind://app/auth/callback/` and `sharpmind://app/reset-password/`, and auth email templates must honor `{{ .RedirectTo }}`.
- Validation: `npm run build` passed (landing 16, web 40 routes, backend templates copied); `npm run typecheck:all` passed; desktop security tests 4/4; backend focused email/OTP tests 37/37; backend CORS tests 2/2; desktop static web export passed (40 routes). Lint remains blocked at the existing interactive `next lint` configuration prompt; web has no test script.
- Follow-up validation: desktop security tests now pass 5/5, including rejecting service-role JWTs in public build config; desktop JS typecheck/syntax checks pass. Root lockfile contains no desktop workspace or Electron packaging dependencies.
- Not verified: desktop GUI launch, installer generation/install/uninstall, or actual service authentication/file flows. Electron Builder validated configuration and entered packaging but produced no artifacts. One attempt returned `getaddrinfo ENOTFOUND github.com`; a retry downloaded Electron but packaging went silent before artifacts appeared and was interrupted. No `.exe` or `.msi` exists.
- Code signing and auto-update remain unconfigured. No schema migration is needed.

### Desktop Next Checkpoint

The Windows Actions workflow `.github/workflows/windows-desktop.yml` now builds the `.exe` and `.msi` on pushes to `main` or a manual Actions run, and uploads them as a downloadable artifact. Root Electron 45 was removed from the web/landing/backend workspace; the standalone desktop package keeps its pinned Electron 44.9.1. All local workspace builds/typechecks, lockfile dry-runs, desktop tests, and workflow YAML checks passed. The workflow has not run on GitHub and no installer artifact exists yet. Add the public `SHARPMIND_DESKTOP_*` repository variables, push to `main` or run the workflow manually, download the artifact, then verify install/uninstall and test auth callbacks/shared profile/file operations. Before production auth validation, allow exact callback URLs in Supabase and append `sharpmind://app` to backend `CORS_ORIGIN` while preserving both web origins.

## 2026-10-27 — Graphify agent memory integration

- Installed Graphify's project skill from `Graphify-Labs/graphify` under `.agents/skills/graphify`; the existing Strix skill installs remain intact. The user installed `graphifyy==0.9.96` and ran `graphify install --project --platform codex`, adding the Codex skill and hook. Root `AGENTS.md` now requires graph-first repository exploration and a graph refresh before final repository responses. `.ai/` remains the durable source for product decisions/session handoffs; Graphify is a code/project-content graph, not chat memory.
- The `graphify.exe` shim raises `ModuleNotFoundError: graphify` in this execution context, but the uv tool venv imports the package and `python -m graphify` works. Use `& (Join-Path (uv tool dir) 'graphifyy\Scripts\python.exe') -m graphify ...` on this Windows setup.
- Built the full code and semantic project graph from 484 code files, 41 documents, and 4 images: 3,273 nodes, 7,007 links, 195 communities. The Graphify report and HTML visualization were regenerated. `OtpRateLimitService` explain/query returned source-linked results. Graphify 0.9.96 stores the project graph as undirected; `path` and `explain` use directed source relationships, and `update` does not accept `--directed`.
- Exclusions in `.graphifyignore` keep `.agents/skills/`, `.codex/skills/`, `.ai/.agents/skills/`, `.ai/session/`, and `AGENTS.md` out of the graph. Graphify detected 14 SQL files and the optional SQL parser is importable. Semantic extraction covered all 41 documents and 4 images with seven validated chunks; all 45 source coverage entries matched. Community names remain generic because labeling was disabled. Two CSS token files were flagged as sensitive and omitted. Graph integrity reports zero dangling endpoints; eight self-loop edges remain.
- `graphify-out/graph.json`, `GRAPH_REPORT.md`, and `manifest.json` are shareable; local interpreter, cache, and analysis sidecars remain ignored. No application code or deployment target was changed by this setup.
- Next checkpoint: use the graph for future code navigation and run `graphify update .` before final responses; continue excluding credentials/student data, and consider whether community labels need manual curation.


## Cookie Consent System, Policy & Tab-Switch Reload Fix — 2026-12-19

- **Fixed continuous workspace reload / skeleton-flash on tab switch & auth events (`web/`):**
  - Root cause: Supabase JS fires `onAuthStateChange` (`SIGNED_IN` / `TOKEN_REFRESHED`) on browser tab focus/visibility change. `SupabaseAuthAdapter` created new `session` and `user` object references every time, and `AuthProvider` called `setSession` unconditionally. `WorkspaceShell` depended on the full `user` object and reset `profileSetupState` to `'checking'`, unmounting the entire workspace and flashing `<WorkspaceLoadingSkeleton>`.
  - `web/src/lib/auth/auth-context.tsx`: added `areUsersEqual` and `mergeSession` to preserve existing `session`/`user` object references when identity/fields are unchanged (and keep `user` ref stable across token refreshes).
  - `web/src/components/workspace/WorkspaceShell.tsx`: switched profile-setup check and unverified-email toast effects to stable primitive deps (`userId`, `userRole`, `userEmail`, `isEmailVerified`) with `checkedUserIdRef` and `warnedUnverifiedUserRef` guards.
  - Stabilized primitive deps and guards in `web/src/app/app/profile/page.tsx`, `web/src/app/complete-profile/page.tsx`, `web/src/components/ui/Toast/ActionToastContext.tsx`, `web/src/app/page.tsx`, and memoized `web/src/lib/theme/theme-context.tsx`.
- **Added self-contained Cookie Consent System & updated Cookie Policies (`landing/` and `web/`):**
  - Independent `src/lib/cookie-consent.ts` (`sharpmind_cookie_consent` first-party cookie `SameSite=Lax` + `localStorage` fallback, version `1.0`, `necessary`/`functional`/`analytics` categories, consent-change & preferences-open events).
  - Self-contained `CookieConsentProvider`, `CookieConsent.module.css`, and `CookiePolicyControls` in both `landing/` and `web/` (monochrome design, light/dark support on `web/`, accessible bottom-left confirmation popup with Accept all / Reject non-essential / Customize preferences modal).
  - Mounted `CookieConsentProvider` in both `RootLayout` files; added Cookie Preferences triggers in both Footers and inside `web/src/components/workspace/Sidebar.tsx`.
  - Gated optional `localStorage` persistence of `sharpmind_theme_v1`/`theme` and `sharpmind_sidebar_collapsed` when user explicitly denies `functional` consent.
  - Updated both `/cookies` policy pages (December 2026) with live consent status card, interactive Manage button, exact cookie/storage inventory table, third-party infrastructure summary, browser controls, and `privacy@sharpmind.live`.
- **Validation:**
  - `npm run typecheck:landing` (0), `npm run typecheck:web` (0), `npm run typecheck:backend` (0).
  - `npm --prefix landing run build`: exit 0 (16/16 static routes).
  - `npm --prefix web run build`: exit 0 (40/40 static routes).
  - `git diff --check`: exit 0 (CRLF normalization warnings only).
  - Live Supabase check confirmed `otp_send_logs`, `check_and_record_otp_send`, `cleanup_expired_otp_logs`, `profiles.username`, `student_profiles.profile_setup_completed`, and `complete_signup_profile` already exist in production.
  - Not verified: interactive browser E2E visual check / live tab-switch test on deployed URLs, `next lint` (still blocked by missing ESLint config).


## Complete Removal of AI Tutor / Doubt & AI Next Action (Home Page Added) — 2026-12-19

- **Permanent Engineering Rule:** Whenever removing a feature, remove it completely from codebase (UI, routes, components, adapters, API client, types, backend modules, tests, marketing copy) to database (live Supabase tables/columns/constraints + migration file).
- **Database (`infra/supabase/migrations/20261219000001_remove_tutor_and_next_action.sql` — APPLIED LIVE to `vscprtuinxopistikpcs`):**
  - Dropped `public.tutor_messages` and `public.tutor_sessions` (0 rows).
  - Dropped `public.student_profiles.next_action`.
  - Tightened `student_profiles_learning_style_preference_check` (removed `'socratic_tutor'`) and `evidence_logs_evidence_type_check` (removed `'tutor_interaction'`).
  - Preserved `public.ai_audit_logs` (shared by `backend/src/ai/router/model-router.ts` for non-tutor AI tasks).
- **AI Tutor / Doubt removed across monorepo:**
  - Deleted `backend/src/modules/tutor/`, `backend/src/__tests__/ai-tutor.test.ts`, `web/src/app/app/tutor/`, `web/src/components/tutor/`, `web/src/lib/adapters/tutor/`, `web/src/lib/types/tutor.ts`, and all 4 `tutor.ts` type files (replaced with shared `ai.ts` containing only non-tutor AI orchestration types).
  - Removed `/api/v1/tutor` mount in `backend/src/app.ts`, `tutor_session` ownership check in `backend/src/middleware/authorization.ts`, `tutor_*` task mappings/mocks/guardrails in `backend/src/ai/`, and `public readonly tutor` across all 3 `api-client` files.
  - Cleaned `'socratic_tutor'` and `'tutor_interaction'` from schemas/types, `'tutor'` icon from `web/` and `landing/` `Icon.tsx`, Sidebar/TopBar/CommandPalette entries, `TopicDetailView.tsx` tutor button/labels, settings/upgrade copy, and `web/` + `landing/` marketing copy/metadata.
- **AI Next Action removed & replaced with empty Home page:**
  - Replaced `web/src/app/app/page.tsx` with an empty Home page (`return <div />;`) and cleared `web/src/app/app/page.module.css`.
  - Updated Sidebar (`Home`), TopBar (`'/app': 'Home'`), CommandPalette (`Home`), and `WorkspacePlaceholder` default label (`Back to Home`).
  - Removed `nextAction` / `next_action` across backend services/schemas, shared `onboarding.ts` types, `complete-profile/page.tsx`, and both student profile adapters.
- **Verification:**
  - Live Supabase confirmed `tutor_sessions` & `tutor_messages` & `student_profiles.next_action` gone, constraints tightened, `ai_audit_logs` preserved.
  - Code audit confirmed 0 remaining `tutor`, `socratic`, `AI Next Action`, `next_action`, or `nextAction` hits across `web/src`, `backend/src`, `landing/src`, and `packages/`.
  - `npm run typecheck:landing` (0), `npm run typecheck:web` (0), `npm run typecheck:backend` (0).
  - Focused backend tests: 51/51 passed (`ai-guardrails`, `ai-orchestrator`, `otp-verification-flow`, `security-authorization`).
  - Production builds: `landing` 16/16 (0), `web` 39/39 (0, `/app` = 162 B, `/app/tutor` removed), `backend` `tsc` + template copy (0).
  - `git diff --check`: exit 0 (CRLF warnings only).
  - Note: historical ADR (`docs/architecture/adr/0007-ai-orchestration-tutor-and-guardrails.md`) and old migration history files were intentionally left intact as immutable historical records.


## Complete Removal of Study Planner & Analytics — 2026-12-19

- **Database (`infra/supabase/migrations/20261219000002_remove_planner_and_analytics.sql` — APPLIED LIVE to `vscprtuinxopistikpcs`):**
  - Dropped FK column `public.study_sessions.task_id` (0 non-null rows).
  - Dropped `public.plan_sessions`, `public.planner_tasks`, `public.study_plans`, and `public.academic_reviews` (all 0 rows).
  - Verified live via SQL: none of the 4 tables or `study_sessions.task_id` exist.
- **Codebase removal across monorepo:**
  - Deleted `backend/src/modules/planner/`, `backend/src/modules/analytics/`, `backend/src/ai/agents/review-analytics.agent.ts`, `backend/src/__tests__/planner.test.ts`, `backend/src/__tests__/academic-analytics.test.ts`, `web/src/app/app/planner/`, and `web/src/app/app/analytics/`.
  - Removed `/api/v1/planner` and `/api/v1/analytics` mounts from `backend/src/app.ts`; removed `planner_advisor` & `academic_review` from `model-router.ts` and all 4 `ai.ts` type files; removed `taskId` / `task_id` planner linkage from `focus.service.ts`, `focus.schema.ts`, and all 4 `phase7.ts` files.
  - Removed `planner` & `analytics` namespaces from all 3 `api-client` files; removed Analytics/Review types from all 4 `phase7.ts` files and Adaptive Planner types + `todaysPlan` from all 4 `student-model.ts` files.
  - Removed `Academic Intelligence` sidebar group (`Study Planner`, `Analytics`), `TopBar` titles, `CommandPalette` items, `'planner'`/`'analytics'` icons from `web/` and `landing/` `Icon.tsx` (`'calendar'` preserved), and Planner/Analytics entries in `upgrade/page.tsx` and both `features/page.tsx` files.
  - Preserved cookie-consent `analytics` preference category (separate from the removed Academic Analytics module).
- **Verification:**
  - Codebase audit: 0 remaining hits for removed Planner/Analytics symbols across `web/src`, `backend/src`, `landing/src`, `packages/` (excluding cookie consent).
  - `typecheck:landing` (0), `typecheck:web` (0), `typecheck:backend` (0).
  - Backend AI tests: 17/17 passed (`ai-agents`, `ai-orchestrator`, `ai-guardrails`).
  - Production builds: `landing` 16/16 (0), `web` 37/37 (0), `backend` (0).
  - `git diff --check`: exit 0 (CRLF warnings only).


## Interactive Brilliant.org-Style Home Page (`/app`) — 2026-12-19

- **Prior commit on `main`:** `a7678b6` (`fix email and complete profile`) already includes `supabase-auth-adapter.ts` friendly SMTP error mapping and isolated `/complete-profile` chrome suppression (`Layout.tsx`, `CookieConsentProvider.tsx`).
- **Home Page built (`web/src/app/app/page.tsx` + `web/src/components/home/`):**
  - `home-courses.ts`: 5 interactive STEM tracks (**18 lessons** total) from scratch to applied/mastery — **Calculus** (4 lessons, Foundation → Mastery), **Motion & Kinematics** (4 lessons, Foundation → Mastery), **Chemical Reactions** (4 lessons, Foundation → Mastery), **Waves & Trigonometry** (3 lessons, Foundation → Applied), **Vectors & Forces** (3 lessons, Foundation → Applied). Includes `DAILY_XP_GOAL = 50`, `DOMAIN_FILTERS`, `getLevelInfo()`, `getWeekDays()`, and `formatDateKey()`.
  - `use-learning-progress.ts`: Per-user `localStorage` persistence (`sharpmind_home_progress_v1_${userId || 'guest'}`) gated on `readCookieConsent()?.functional !== false`, computing current/best streak across active dates, daily XP by date, 25% XP on lesson replay, and resetting React state to `DEFAULT_PROGRESS` when `userId` changes to a user without saved data or when functional consent is denied.
  - `InteractiveLab.tsx`: 7 live interactive SVG labs (`CalculusSlopeLab`, `RiemannSumLab`, `ProjectileMotionLab`, `BalanceEquationLab` for water & methane, `WaveExplorerLab`, `UnitCircleLab`, `ForceVectorLab`).
  - `LessonPlayer.tsx`: Full-focus animated modal player with step progress bar, XP badge, interactive lab, choice cards, hint toggle, answer checking, shake/pop feedback, explanation, Escape-key close, and completion celebration screen with next-lesson action.
  - `HomeExperience.tsx` & `Home.module.css`: Greeting + streak counter + SVG daily XP goal ring + 7-day activity pills + level badge, Continue Learning hero card, connected course path nodes, domain filter tabs, animated courses grid, dark/light theme support (`html[data-theme='light']`), tactile 3D press buttons, responsive mobile layout, and `prefers-reduced-motion` support.
- **No backend, DB migration, or dependency changes:** Zero new npm packages; `web/` remains independently deployable.
- **Verification:**
  - `npm run typecheck:web`: exit 0 (`tsc --noEmit`).
  - `npm --prefix web run build`: exit 0 (`Compiled successfully in 7.9s`, `37/37` static routes exported; `/app` = `14.8 kB`, First Load JS `185 kB`).
  - `git diff --check`: exit 0 (CRLF normalization warning on `web/src/app/app/page.tsx` only).
- **Unverified / Known Limitations:** Not yet committed/pushed to Vercel or visually inspected in a live browser; `next lint` remains blocked by missing ESLint config; streaks/XP persist per-device in `localStorage` (not yet synced to Supabase); `graphify update .` previously refused to shrink `graph.json` due to missing `tree_sitter_sql`.


## Home Page v2 — Production Learning Engine Upgrade — 2026-12-19

- **Pedagogy & design grounded in Brilliant.org / PhET / Mathigon active learning** (`Predict → Explore → Hands-on Lab Target → Practice → Challenge`, misconception diagnostics, progressive hints, mastery stars, spaced mistake review).
- **Refactored modular architecture (`web/src/components/home/`):**
  - Replaced legacy `home-courses.ts` with `curriculum-types.ts`, `evaluate-answer.ts`, and `courses/` (`calculus.ts`, `motion.ts`, `reactions.ts`, `waves.ts`, `forces.ts`, `index.ts`).
  - **Exact curriculum scale:** **5 tracks · 23 lessons · 59 interactive steps · 21 live lab embeds** across 4 answer modes: **16** multiple choice (per-choice misconception feedback), **23** numeric input (unit + tolerance + common-mistake diagnostics), **17** hands-on `lab_target` verification challenges, **3** `order_steps` sequencing challenges.
  - **8 live animated SVG labs (`InteractiveLab.tsx`):** `CalculusSlopeLab` (secant→tangent `Δx`, rise/run triangle, `f'(x)` overlay, parabola/cubic modes), `RiemannSumLab` (Left/Mid/Right, exact integral overlay, live error meter), `ProjectileMotionLab` (animated Launch with `requestAnimationFrame`, live `vₓ`/`vᵧ` arrows, hit-the-target ring), `BalanceEquationLab` (bonded atom spheres for `H₂O`, `CH₄`, `NH₃` + tilting conservation beam), `WaveExplorerLab` (animated oscillating wave + ghost target matching), `UnitCircleLab` (3B1B-style unrolling sine wave sync), `ForceVectorLab` (2D FBD + acceleration readout + equilibrium ring), and new `EnergySkateLab` (oscillating track + live KE/PE/Total bars). All animations honor `prefers-reduced-motion`.
  - **Upgraded `LessonPlayer.tsx`, `use-learning-progress.ts`, `HomeExperience.tsx`, `Home.module.css`:** Progressive tiered hints, step status dots, collapsible worked steps & formula chips, 1–3 mastery stars & first-try accuracy summary, Key Takeaways Concept Card, per-track Concept Sheet drawer, Smart Practice bar (`Review missed questions` + `Quick hands-on lab`), `v2` `localStorage` persistence with legacy `v1` fallback and cookie-consent / user-switch isolation, keyboard shortcuts (`Escape`, `1–4`, `Enter`).
- **Verification:**
  - `npm run typecheck:web`: exit 0 (`tsc --noEmit`).
  - `npm --prefix web run build`: exit 0 (`Compiled successfully in 21.3s`, `37/37` static routes exported; `/app` = `37.2 kB`, First Load JS `208 kB`).
  - `git diff --check`: exit 0 (CRLF normalization warnings only).
  - Zero remaining references to removed `home-courses.ts`. Zero new npm dependencies; zero backend/DB changes.
- **Unverified / Next Checkpoint:** Visual browser verification (desktop/mobile, dark/light themes, lab animations, mistake review flow) and Vercel deployment not yet performed. `localStorage` remains per-device until user requests a Supabase sync migration for cross-device streaks, stars, and missed-step queues. `next lint` remains blocked by missing ESLint config.


## Localhost Full-Stack Setup (Vercel Pause Mode) — 2026-12-25

- **Goal:** Run the full SharpMind stack (`landing/`, `web/`, `backend/`) locally on the user's PC while Vercel projects are paused, connected directly to live Supabase (`vscprtuinxopistikpcs`).
- **Local gitignored env files configured (never committed):**
  - `landing/.env.local`: `NEXT_PUBLIC_APP_URL=http://localhost:3000`.
  - `web/.env.local`: preserved existing Supabase public keys and appended `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` and `NEXT_PUBLIC_LANDING_URL=http://localhost:3001`.
  - `backend/.env`: `PORT=4000`, `NODE_ENV=development`, `APP_MODE=development`, `CORS_ORIGIN=http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001,sharpmind://app`, `APP_URL=http://localhost:3000`, `LANDING_URL=http://localhost:3001` (Supabase credentials continue loading from root `.env`).
- **Minimal code updates (backward compatible on Vercel):**
  - `web/src/components/layout/Header.tsx`, `Footer.tsx`, and `web/src/components/workspace/TopBar.tsx`: changed hardcoded `https://sharpmind.live` links to `process.env.NEXT_PUBLIC_LANDING_URL || 'https://sharpmind.live'`.
  - Added `start-local.ps1` convenience launcher at repo root.
- **Verification (live localhost daemons running):**
  - `npm run typecheck:web`: exit 0.
  - `GET http://localhost:4000/api/v1/health`: HTTP 200 (`environment: "development"`).
  - `GET http://localhost:4000/api/v1/health/db`: HTTP 200 (`database: "connected"`).
  - `OPTIONS http://localhost:4000/api/v1/auth/request-otp` (`Origin: http://localhost:3000`): HTTP 204, `Access-Control-Allow-Origin: http://localhost:3000`.
  - `web` (`:3000`): `/`, `/login/`, `/signup/`, `/app/`, `/cookies/` all HTTP 200.
  - `landing` (`:3001`): `/`, `/cookies/` all HTTP 200.
- **Unverified / Notes for user:**
  - Keep Supabase active (do not pause `mindsharp`) for auth/database to work locally.
  - Add `http://localhost:3000/**` to Supabase Auth Redirect URLs for password reset / email callback links.
  - Copy optional `RESEND_API_KEY` and AI provider keys from Vercel into `backend/.env` before pausing if welcome emails or AI endpoints are needed locally.
  - Interactive browser login/UI verification was not yet performed in this turn.


## Study Ecosystem Zone, Theme Wipe Fix & Purposeful Micro-Interactions — 2026-12-25

- **Root light-mode bugs fixed:**
  - `web/src/styles/tokens.css`: completed `[data-theme="light"]` parity (`--brand-primary`, `--color-primary`, `--color-accent`, `--color-border-focus`, `--clay-shadow-*`, semantic colors).
  - `web/src/styles/globals.css`: fixed light-mode `::selection`, scrollbar thumb, `.btn-brilliant-primary`/`.btn-brilliant-secondary`, and added View Transitions API circular wipe (`::view-transition-new(root)` expanding from `--theme-wipe-x`/`--theme-wipe-y`) plus `.theme-wiping` fallback.
  - Fixed hardcoded dark backgrounds/text in `WorkspaceShell.module.css`, `Sidebar.module.css`, `TopBar.module.css`, `CommandPalette.module.css`, `NotificationsDrawer.module.css`, and `Home.module.css`.
- **Upgraded `web/src/lib/theme/theme-context.tsx`:** `setTheme(theme, origin?)` and `toggleTheme(origin?)` now trigger a circular View Transitions API wipe from the click point (with fallback crossfade & `prefers-reduced-motion` bypass).
- **Added reusable interaction primitives (`web/src/components/ui/interactions/`):**
  - `ThemeSquashToggle` (spring squash-and-stretch thumb + circular wipe) — placed in `TopBar` and `ProfilePage`.
  - `MagneticButton` (subtle cursor drift preserving original push-down `:active` lip) — wraps hero primary CTA on `/app`.
  - `HoldToConfirmButton` (animated fill sweep + percentage) — placed on **Sign Out** (`TopBar`) and **Reset local progress** (`HomeExperience` Concept Sheet).
  - `GlideTabs` (sliding indicator pill with `ResizeObserver`) — placed on **Domain Filters** (`HomeExperience`), **Riemann Left/Midpoint/Right** (`InteractiveLab`), and **Current Class** (`ProfilePage`).
  - `ProgressActionButton` (button → spinner → checkmark → button morph preserving push-down lip) — placed on **Save Profile Changes** (`ProfilePage`) and **Check answer / Verify lab goal** (`LessonPlayer`).
- **Study Ecosystem Zone (`web/src/components/home/`):** added ambient dual-radial backdrop on workspace shell, ecosystem header badge with live dot, time-of-day greeting, 3-tile ecosystem jump strip (`Classroom Stream`, `Curriculum Library`, `Student Identity`), and `resetProgress()` in `use-learning-progress.ts`.
- **Verification:** `npm run typecheck:web` (exit 0), `git diff --check` (exit 0), live dev server compiled cleanly and returned HTTP 200 on `/`, `/app/`, `/app/profile/`, `/login/`. Production `next build` was intentionally NOT run while `next dev` (`localhost:3000`) holds `web/.next`.
- **Unverified / Next Checkpoint:** Visual inspection in browser (dark ↔ light wipe animation, toggle squash, hold-to-confirm, magnetic drift, pill glide, progress morph, mobile widths) and final `next build` once dev server is stopped before re-deploying to Vercel.


## Classroom Overhaul (Strict Class Scoping, Math Formatting, Conditional Visuals, PYQ/NCERT/Practice) — 2026-12-25

- **Live Supabase audit (truthful baseline):**
  - `subjects`: 6; `curriculum_nodes`: 106 chapters (56 Class 11, 50 Class 12); `questions`: 52 rows total (**~40 rows** are `Unique Test PYQ: ...` unit-test artifacts with `curriculum_node_id: null` — filtered out in UI, NOT silently deleted from DB).
  - Real `simulationId` mappings exist on **16 topics** (32 lines across `artifacts` & `concepts` in `ncert-topics-data.ts`).
- **Changes made (`web/` only):**
  - `web/src/app/app/classroom/page.tsx`: Reads `grade` (`class_11` / `class_12` / `dropper`) and `targetExams` from `settingsAdapter.getSettings(user.id)`. Strictly scopes chapters to the student's enrolled class and hides all `All Grades` / `Class 11` / `Class 12` filter pills. Supports persisted `Boards` / `JEE` exam track switch.
  - `web/src/components/classroom/ChapterListView.tsx` & `TopicListView.tsx`: Removed noisy internal jargon (`Uncalibrated (p=0.10)`, `Retention: 100% (Cold State)`). Groups Dropper syllabus into `Class 11 Foundations` & `Class 12 Core`. Shows subtle `3D Visual` badge ONLY on topics with a real `simulationId`.
  - `web/src/components/classroom/TopicDetailView.tsx`:
    - **Detailed Notes**: Clean overview, structured sections, takeaways, exam tips, and common mistakes.
    - **Formula Sheet**: Formatted word-equations via upgraded `MathFormula` & `FormulaCard` (`\oint`, `\partial`, `\nabla`, `\propto`, `\perp`, `\parallel`, variable legends rendered through `MathFormula`, full light-mode styles).
    - **Visual Artifact tab**: **Strictly hidden** when a topic has no real registered `simulationId` (bounces `?tab=artifacts` back to `notes`). Enhanced with `SIMULATION_GUIDES` observation checklists & key equation block when present.
    - **Exam PYQs & Practice**: `GlideTabs` sub-tabs — **Boards**: `PYQ` (2026–2019 year accordions with set/pattern labels & honest empty state for unindexed years) · `NCERT` · `Practice` (Easy → Moderate → Advanced). **JEE**: `PYQ` (year accordions) · `Practice`. Every question has **`Show step-by-step solution`** toggle + optional hint & MCQ feedback.
  - `web/src/lib/curriculum/curated-topic-bank.ts`: Seeded verified flagship entries for **Class 12 Physics Ch 1 (`Electric Charges and Fields`)** from web searches (CBSE 2019–2025 recurring verified problems/patterns, NCERT exercises, JEE Main 2021/2022/2024 verified Gauss-law questions, Easy → Advanced practice) plus `SIMULATION_GUIDES` for 8 real simulations.
- **Verification:** `npm run typecheck:web` (exit 0), `git diff --check` (exit 0), live HTTP 200 on `/app/classroom/`, `?subject=physics`, and `?subject=physics&chapter=c0000001-0000-0000-0000-000000000003&topic=top-phy-12-01-04&tab=questions`. Production `next build` skipped while dev server runs on `:3000`.
- **Honest scope gap / Next checkpoint:** Only flagship Chapter 1 (`Electric Charges and Fields`) + ~12 clean DB rows have curated PYQs/NCERT/Practice right now; remaining 105 chapters need bulk verified ingestion (never fabricated). Confirm if you want the ~40 `Unique Test PYQ:` rows deleted from live Supabase `questions`.


## Sitewide Inline Math Formatting (`RichMathText`) — 2026-12-25

- Added `<RichMathText text="..." />` to `web/src/components/ui/MathFormula.tsx` (+ `.inlineMath`/`.inlineSym` in `MathFormula.module.css`) reusing `renderMathFormulaNodes` via pure React JSX (zero `dangerouslySetInnerHTML`).
- Enhanced superscript/subscript parsing (`10^-6`, `x^(1/2)`, `q_enc`, `F_net`, `E_L`), dimensional brackets (`[M^0 L^0 T^0]`), explicit `$...$` / `\(...\)`, raw LaTeX macros (`\frac`, `\sqrt`, `\vec`, `\oint`, `\int`, Greek), and `=>`/`<=`/`>=`/`!=` arrows while preserving normal English prose.
- Wired `<RichMathText />` across **FormulaCard** (`description`, `variables[].meaning`), **Classroom** (`TopicDetailView`: notes overview/paragraphs/takeaways/tips/misconceptions, simulation observations, questions, options, hints, step-by-step solutions, final answers; `ChapterListView` & `TopicListView` descriptions), and **Home** (`LessonPlayer`: prompts, concept notes, questions, choices, lab goals, order steps, hints, explanations, formula chips, worked steps, takeaways; `HomeExperience`: hero hook & Concept Sheet).
- **Verified:** `npm run typecheck:web` (exit 0), `git diff --check` (exit 0 after removing EOF blank line in `TopicDetailView.module.css`), HTTP 200 on `/app/`, `/app/classroom/`, topic notes & questions routes.


## Regain-Style Focus Suite (Desktop Only) & Expo Mobile App (`apps/mobile`) — 2026-12-27

- **Web browser app stays clean:** `Focus` is intentionally **hidden** from `Sidebar.tsx` & `CommandPalette.tsx` in regular browsers, and `/app/focus` redirects back to `/app` unless `window.sharpMindDesktop` is present.
- **Desktop Focus (`apps/desktop/` + `web/src/components/focus/`):**
  - Added safe, origin-guarded Electron IPC handlers in `apps/desktop/main.cjs` & `preload.cjs` (`sharp:focus:set-strict`, `set-fullscreen`, `notify`, `get-status`) supporting Always-on-Top Strict Mode, `powerSaveBlocker`, close-guard notification, fullscreen focus, and OS break notifications.
  - Built full 4-tab Regain-style Focus Suite: `FocusSuite.tsx`, `FocusSuite.module.css`, `focus-audio.ts` (Web Audio synthesized soundscapes: Brown noise, Soft Rain, Alpha 10 Hz binaural, White noise), `focus-store.ts` (per-user persistence).
  - Tabs: **Timer** (Pomodoro / Countdown / Stopwatch + subject tags + Strict Mode + Focus Guard + soundscapes), **Block & Limits** (Reels/Shorts/app toggles, daily caps, YouTube Study Mode allowlist, Smart Schedules), **Focus Rooms** (private code + room lobby preview), **Insights** (daily/total hours, streak, strict %, guard nudges, 7-day bar chart, subject breakdown).
- **Standalone Expo Mobile App (`apps/mobile/` — outside root workspaces, Vercel builds untouched):**
  - Expo SDK 53 + Expo Router (`src/app/`) wired to the **same Supabase Auth & backend API** (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_URL` in gitignored `apps/mobile/.env`).
  - Added `query-string` transitive dependency required by `expo-router@5.0.0`.
  - Screens: `login`, `signup`, and 5 bottom tabs: **Home** (streaks, XP, 5 STEM quick labs), **Classroom** (live Supabase subjects, strict profile-class chapters, Boards/JEE switch), **Focus** (full Regain-style suite: Timer, Focus Guard via `AppState`, Blocker rules & YouTube Study Mode, Rooms, Insights), **Library** (live Supabase `study_materials`), **Profile** (class/board badges, Dark/Light switch, Sign Out).
- **Honest platform limitation:** True OS-level blocking of other apps/Instagram Reels/YouTube Shorts requires a native dev build (`eas build --profile development`) with Android `AccessibilityService` + `UsageStatsManager` (or iOS `FamilyControls`) wired behind `apps/mobile/src/lib/focus-blocker.ts`. Study room presence counts are illustrative local placeholders until Supabase Realtime is added.
- **Verification:**
  - `npm --prefix apps/desktop run typecheck` (exit 0) & `npm --prefix apps/desktop test` (`5/5` passed).
  - `npm run typecheck:web` (exit 0).
  - `npm --prefix apps/mobile run typecheck` (exit 0).
  - `npm --prefix apps/mobile run export:web` (exit 0, `788` modules, exported `dist/`).
  - `git diff --check` (exit 0, CRLF warnings only).
- **Next checkpoint:** Preview Expo mobile app live on `http://localhost:8081` (or Expo Go QR code), visually inspect Desktop Focus (`npm --prefix apps/desktop run dev` with web running), and optionally wire Focus sessions/rooms to Supabase Realtime + build native Android dev client for OS-level Reels/Shorts blocking.


## Expo SDK 53 Alignment & Phone Compatibility Fixes — 2026-12-27

- **Root causes fixed (`apps/mobile/` + `.gitignore`):**
  - Added missing `.expo/` and `apps/mobile/dist/` entries to root `.gitignore`.
  - Installed missing required peer dependency `expo-font` (`~13.3.2`, auto-registered in `apps/mobile/app.json` plugins) and aligned all SDK 53 packages: `expo-router@~5.1.11`, `react-native@0.79.6`, `react-native-screens@~4.11.1`, plus `react-native-url-polyfill@^4.0.0`.
- **Phone / Expo Go runtime fixes:**
  - `apps/mobile/src/lib/supabase.ts`: loads `react-native-url-polyfill/auto` on native (`Platform.OS !== 'web'`) so Supabase JS URL parsing works reliably on Hermes.
  - `apps/mobile/src/lib/api.ts`: rewrites `localhost`/`127.0.0.1` in `EXPO_PUBLIC_API_URL` to the dev PC's LAN IP via `Constants.expoConfig?.hostUri` when running on a physical phone.
  - `apps/mobile/src/app/(tabs)/_layout.tsx`: applies `useSafeAreaInsets()` bottom padding (`bottomPad = Math.max(insets.bottom, 10)`, `height: 58 + bottomPad`) so the tab bar label (`Library`, etc.) never clips on gesture nav bars.
  - `apps/mobile/src/app/(tabs)/{index,classroom,library,focus,profile}.tsx`: added `edges={['top']}` to `SafeAreaView` for proper Android edge-to-edge layout.
  - `apps/mobile/src/app/(tabs)/{profile,focus}.tsx`: explicit `trackColor`, `thumbColor`, and `ios_backgroundColor` on all `Switch` controls so unchecked switches stay visible across Android, iOS, and Web.
  - `apps/mobile/src/app/(tabs)/focus.tsx`: switched timer completion log save to functional `setSessions((current) => ...)` and removed `sessions` from the `setInterval` effect dependency array.
- **Verification:**
  - `npx expo-doctor` (in `apps/mobile`): exit 0 — **`18/18 checks passed. No issues detected!`**
  - `npm --prefix apps/mobile run typecheck`: exit 0 (`tsc --noEmit`).
  - `npm --prefix apps/mobile run export:web`: exit 0 (`794` modules, `37` assets, `dist/` exported).
  - `npx expo export --platform android --no-bytecode --output-dir dist-android`: exit 0 (`1072` modules bundled, `43` assets; temp `dist-android` deleted — prior to `query-string@7.1.3` downgrade).
  - **Hermes regex fix (`query-string@10.0.1` → `7.1.3`):** Phone Expo Go reported `[runtime not ready]: SyntaxError: 120739:73:Invalid regular expression: Invalid flags, js engine: hermes`. Root cause was `query-string@10.0.1` using ES2024 `/v`, `/gv`, and `/ivy` RegExp flags (plus `.toSorted()`), unsupported by Hermes on SDK 53. Downgraded to CommonJS/ES2019-safe `query-string@7.1.3` (matching `expo-router`'s `queryString.stringify` calls) and cleared Metro cache. Verified live on both fresh Metro bundles:
    - Android: HTTP `200`, `132,449` lines, `0` `/v` flags, `0` `toSorted()`, `0` non-`gimsuy` `new RegExp` flags.
    - iOS: HTTP `200`, `132,762` lines, `0` `/v` flags, `0` `toSorted()`.
  - `git diff --check`: exit 0 (CRLF normalization warnings only).
- **Known Windows environment note / Next checkpoint:** Local Windows `expo export --platform android` fails only at the final `hermesc.exe` bytecode compilation step (`Error: spawn UNKNOWN`) after bundling all 1072/1072 modules. This does not affect Expo Go on a real phone (Metro serves the JS bundle directly over HTTP) or EAS cloud builds (which compile Hermes bytecode on Linux). Test on a physical phone via `Set-Location apps/mobile; npx expo start --clear` (add `--tunnel` if Wi-Fi firewall blocks LAN).


## Full Cross-Platform Audit, Real OS Focus Shield & Mobile Feature Parity — 2026-12-27

- **Critical bugs discovered & fixed during audit:**
  1. **`apps/mobile/src/app/(tabs)/library.tsx` queried non-existent table `study_materials`** and swallowed errors silently (`public.materials` is the real live Supabase table with 0 rows today). Fixed to query `public.materials`, surface errors honestly with Retry, and show verified NCERT/CBSE/NTA official portal references when empty. Also wired `web/src/lib/adapters/curriculum/supabase-curriculum-adapter.ts` `getAllMaterials()`/`getMaterial()` to check `public.materials` first with static curated fallback.
  2. **`backend/src/lib/logger.ts`** lacked header redaction — added `pino` `redact` for `authorization`, `cookie`, `x-retention-secret`, and `set-cookie` (verified `[REDACTED]` in test output).
  3. **`backend/src/modules/focus/focus.service.ts`** rejected completing a paused session (`.eq('status', 'active')`) — widened to `.in('status', ['active', 'paused'])`.
  4. **`web/src/packages/api-client/index.ts`** removed stale `taskId?: string` leftover from dropped Study Planner.
  5. **`web/src/components/focus/FocusSuite.tsx`** moved timer completion & backend `startSession`/`pauseSession`/`resumeSession` side effects out of React state updaters (StrictMode safe), wired real backend session persistence + history hydration, replaced hardcoded fake room counts (`142`/`89`/`64`/`37`) with **real Supabase Realtime Presence** (`sharpmind:focus-rooms:presence`), and connected the new Windows Focus Shield bridge.
- **Desktop App (`apps/desktop/` — real Windows Focus Shield):**
  - Added zero-dependency `focus-monitor.cjs` (Win32 `GetForegroundWindow` + process/title probe spawned only while Focus is active on Windows). Detects Instagram Reels, YouTube Shorts, Snapchat Spotlight, Facebook Reels, X/Twitter, Reddit, Discord, Steam/games, and non-study YouTube titles in Study Mode; fires native OS notifications, snaps SharpMind back to front in Strict Mode, and emits `sharp:focus:distraction` IPC events.
  - Added unit tests `apps/desktop/test/focus-monitor.test.cjs` (**8/8** total desktop tests pass).
- **Android App (`apps/mobile/` — real native Kotlin Reels/Shorts Blocker + Play Store readiness):**
  - Built real Expo Native Module `apps/mobile/modules/sharpmind-blocker/` (`ReelsBlockerService.kt` `AccessibilityService`, `BlockerOverlayActivity.kt`, `BlockerConfigStore.kt`, `SharpMindBlockerModule.kt` with `UsageStatsManager` daily app usage & real blocked events log) — 100% on-device privacy, zero screen text transmitted.
  - Added Expo Config Plugin `apps/mobile/plugins/withSharpMindBlocker.js` (minimal `<queries>` instead of `QUERY_ALL_PACKAGES`, `PACKAGE_USAGE_STATS`, `SYSTEM_ALERT_WINDOW`, `POST_NOTIFICATIONS`).
  - Added Play-Store-compliant **Prominent Accessibility Disclosure modal** inside `focus.tsx` before opening Accessibility Settings.
  - Generated real PNG assets (`assets/icon.png`, `adaptive-icon.png`, `splash-icon.png`), updated `app.json` (`versionCode: 1`) & `eas.json` (`production` Android `app-bundle` `.aab`), added `.github/workflows/android-build.yml` (`expo prebuild` + Gradle APK/AAB on `ubuntu-latest`), and ignored `apps/mobile/android/` & `apps/mobile/ios/` in `.gitignore`.
  - Upgraded Mobile parity: **Home** (real date-based streaks, daily XP goal bar, 5 tracks × 2 multi-step lessons = 10 lessons, MC + numeric, hints, anti-spam XP), **Classroom** (Subjects → Class-scoped Chapters → Concepts/Topics → Notes · Formulas · Exam Qs with Boards/JEE tracks & step-by-step solutions, filtering `Unique Test PYQ:`), **Focus** (wall-clock persisted timer, backend API sync, real native permissions/usage/blocked log, YouTube Study Mode allowlist, Smart Schedules, live Supabase Realtime Presence rooms shared with Desktop, 7-day chart + subject insights), **Library** (`public.materials` + search + official links), **Profile** (editable Name/Username/Class/Board + Password change + Theme), **Auth** (8-digit OTP verification + Forgot Password).
- **Download pages (`landing/` & `web/`):** Updated `download/page.tsx` with honest status badges and env-configurable `NEXT_PUBLIC_WINDOWS_DOWNLOAD_URL` / `NEXT_PUBLIC_PLAYSTORE_URL`.
- **Verification results:**
  - `npm run typecheck:landing` (0), `typecheck:backend` (0), `typecheck:web` (0 after `FocusSuite.tsx` optional-method guard fix).
  - `npm --prefix backend run build` (0, templates copied); focused backend tests `otp-verification-flow` + `security-authorization`: **38/38 passed**.
  - `npm --prefix landing run build` (0, **16/16** routes); `npm --prefix web run build` (0, **37/37** routes).
  - `npm --prefix apps/desktop run typecheck` (0) & `test` (**8/8 passed**).
  - `npm --prefix apps/mobile run typecheck` (0), `npx expo-doctor` (**18/18 passed**), `npx expo config --type introspect` verified plugin & permissions, `export:web` (0, **803** modules, **37** assets), `expo export --platform android --no-bytecode` (0, **1076** modules, **43** assets).
- **Honest environment / release blockers remaining (cannot be verified on this PC):**
  - Local PC lacks JDK (`java`/`javac`), Android SDK (`adb`/`gradle`), and local `electron.exe`. Real signed Play Store `.aab` / test `.apk` must be built via `.github/workflows/android-build.yml` or `eas build --platform android`, and Windows `.exe`/`.msi` via `.github/workflows/windows-desktop.yml`.
  - Release signing keystore (Play Store upload key / Windows Authenticode certificate) and Google Play Console AccessibilityService declaration video must be provided before public store release.
  - Real on-device blocking verification of Instagram Reels / YouTube Shorts requires installing the compiled APK/AAB on a physical Android phone and enabling Accessibility + Usage Access + Overlay permissions (Expo Go cannot load native `AccessibilityService`).
  - Curated Classroom content is seeded in full for Class 12 Physics Ch 1 (`Electric Charges and Fields`); remaining chapters use live DB concepts/questions and honest empty states (never fabricated).
  - Live Supabase `public.materials` currently has 0 rows; `public.questions` still contains ~40 `Unique Test PYQ:` test artifacts filtered out in UI (not deleted from DB without explicit confirmation).
