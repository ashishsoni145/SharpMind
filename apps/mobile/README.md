# SharpMind Mobile (Expo + React Native)

Standalone Expo Router app living outside root npm workspaces (just like `apps/desktop/`) so Vercel deployments for `landing/`, `web/`, and `backend/` remain completely unaffected.

## Screens Included
- **Auth:** `/login`, `/signup` (connected to the same Supabase Auth instance)
- **Home (`/`):** Streaks, XP, and 5 quick STEM interactive labs (Calculus, Motion, Chemical Reactions, Waves, Forces)
- **Classroom (`/classroom`):** Live Supabase subjects & class-scoped chapters (`class_11`, `class_12`, `dropper`), Boards/JEE track switch
- **Focus (`/focus`):** Regain-style Focus Suite — Pomodoro/Countdown/Stopwatch timer, subject tagging, Strict Mode, Focus Guard (`AppState` background detection), Reels/Shorts blocker rules, YouTube Study Mode toggle, Focus Rooms, and Insights
- **Library (`/library`):** Live Supabase `study_materials` browser
- **Profile (`/profile`):** Student identity, class/board badges, Dark/Light mode toggle, Sign Out

## Preview Commands
```powershell
cd apps/mobile
Copy-Item .env.example .env   # Already created locally with public Supabase + local API URL
npm install
npm run web                   # Live browser preview via Expo Web
npm start                     # Scan QR code with Expo Go on Android / iOS
```

## Important Note on System-Wide Blocking
Expo Go cannot intercept other apps (Instagram Reels, YouTube Shorts, Snapchat Spotlight). For real OS-level blocking on Android, create a development build (`eas build --profile development`) and attach a native Kotlin Expo Module implementing `AccessibilityService` + `UsageStatsManager` behind `src/lib/focus-blocker.ts`.
