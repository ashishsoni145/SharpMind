# Project Map

Product areas and implementation status across platforms and workspaces:

| Area | Intended location/platform | Status |
|---|---|---|
| Public landing & marketing | `landing/` (`https://sharpmind.live`) | Implemented (Phase 01 + Deployment Boundaries + Tailwind monochrome UI) |
| Web Workspace & Shell | `web/src/app/app` (`https://app.sharpmind.live`) | Implemented (Phase 01 + Phase 04 + Tailwind monochrome UI; persistent shell, skeleton navigation, PWA app entry) |
| Web Auth & Required Profile Setup | `web/src/app/login`, `web/src/app/complete-profile` | Implemented; legacy academic wizard UI retired |
| Backend Foundation & Server | `backend/src/app.ts`, `backend/src/server.ts`, `backend/api/index.ts` | Implemented (Phase 02 + Vercel Serverless) |
| Auth & Authorization | `backend/src/middleware/auth.ts`, `backend/src/middleware/roles.ts`, `tenant.ts` | Implemented (Phase 02) |
| User & Student Profile API | `backend/src/modules/users` | Implemented (Phase 02) |
| Onboarding & Draft API | `backend/src/modules/onboarding` | Implemented (Phase 02) |
| Files Subsystem & Storage | `backend/src/modules/files`, Supabase Storage (`sharpmind_files`) | Implemented (Phase 02) |
| Search Engine (Full-Text & Vector) | `backend/src/modules/search` | Implemented (Phase 02) |
| Curriculum & Syllabus Engine | `backend/src/modules/curriculum` | Implemented (Phase 03) |
| Academic Knowledge Graph & DAG | `backend/src/modules/knowledge-graph` | Implemented (Phase 03) |
| Authentic PYQ Bank & Pattern Analysis | `backend/src/modules/questions` | Implemented (Phase 03) |
| Persistent Student Model (BKT/Decay) | `backend/src/modules/student-model` | Implemented (Phase 04) |
| Diagnostic Assessment Flow | `backend/src/modules/diagnostic` | Implemented (Phase 04) |
| Adaptive Academic Backlog | `backend/src/modules/backlog` | Implemented (Phase 04) |
| Adaptive Study Planner & Agenda | — | **Removed** (2026-12-19, codebase + live DB) |
| Spaced Repetition (SM-2) Engine | `backend/src/modules/revision` | Implemented (Phase 04) |
| Question Domain & Adaptive Selection | `backend/src/modules/questions` | Implemented (Phase 05) |
| Assessment Engine & NTA Test Runner | `backend/src/modules/assessments`, `web/src/app/app/tests` | Implemented (Phase 05) |
| Post-Test Diagnostics & Intelligence | `backend/src/modules/assessments/post-test.rules.ts` | Implemented (Phase 05) |
| Mistake Engine & Remediation Notebook | `backend/src/modules/mistakes`, `web/src/app/app/mistakes` | Implemented (Phase 05) |
| Grounded Exam Readiness & Simulation | `backend/src/modules/readiness`, `web/src/app/app/readiness` | Implemented (Phase 05) |
| Study Material Intelligence | `backend/src/modules/materials`, `backend/src/ai/agents/study-material.agent.ts` | Implemented (Phase 07) |
| Interactive Visual-Learning Framework | `web/src/components/visual/visual-simulation.contract.ts` | Implemented (Phase 07) |
| Focus Mode & Effort Telemetry | `backend/src/modules/focus`, `web/src/app/app/focus` | Implemented (Phase 07) |
| Academic Analytics & Health Score | — | **Removed** (2026-12-19, codebase + live DB) |
| Notification & Reminder Infrastructure | `backend/src/modules/notifications`, `web/src/components/ui/Toast` | Implemented (Phase 07) |
| Action Required Toast System | `web/src/components/ui/Toast/ActionToast.tsx` | Implemented (Phase 07) |
| Shared Domain Types | `packages/types` (`@sharpmind/types`) | Implemented (Phase 02–07) |
| Shared API Client SDK | `packages/api-client` (`@sharpmind/api-client`) | Implemented (Phase 02–07) |
| Database & Persistence (Supabase) | `infra/supabase/migrations/` (41 tables, 100% RLS) | Implemented (Phase 01–07) |
| AI Orchestration & Model Router | `backend/src/ai/router`, `backend/src/ai/providers` | Implemented (Phase 06–07; AI Tutor removed 2026-12-19) |
| Selective Context Retrieval & Provenance | `backend/src/ai/retrieval/context-assembler.ts` | Implemented (Phase 06) |
| AI Tutor / Doubt | — | **Removed** (2026-12-19, codebase + live DB) |
| Home Page (`/app`) | `web/src/app/app/page.tsx`, `web/src/components/home/` | Implemented v2 (2026-12-19: Brilliant-style active learning engine — 5 tracks, 23 lessons, 59 steps, 8 animated SVG labs, 4 answer modes, misconception diagnostics, tiered hints, mastery stars, concept sheet, mistake review queue; localStorage gated on functional cookie consent) |
| Specialized Domain AI Agents | `backend/src/ai/agents/` | Implemented (Phase 06–07) |
| AI Guardrails & Evaluation Suite | `backend/src/ai/guardrails/`, `backend/src/ai/evaluation/` | Implemented (Phase 06) |
| Classroom Collaboration & Mentorship | `backend/src/modules/classroom` | Planned (Phase 08) |
| Roles/Admin/Billing Workflows | `backend/src/modules/admin`, `billing` | Planned (Phase 09) |
| Windows desktop client | `apps/desktop` (standalone Electron package around the full `web/` export) | GitHub Actions Windows x64 installer workflow added; awaiting first run and artifact/install verification |
| Agent codebase memory | `.agents/skills/graphify`, `.codex/skills/graphify`, `graphify-out/` | Graphify project instructions and Codex hook installed; full code+semantic graph generated from 484 code files, 41 docs and 4 images (3,273 nodes/7,007 links); two sensitive CSS files excluded (see current state) |
| Mobile clients | `apps/mobile` (standalone Expo SDK 53 + Expo Router app) | Implemented v1 (2026-12-27: Login/Signup, Home, Classroom, Focus Regain-clone, Library, Profile wired to shared Supabase + backend; web export passes; native OS app/Reels blocking requires EAS dev build + Kotlin module) |
