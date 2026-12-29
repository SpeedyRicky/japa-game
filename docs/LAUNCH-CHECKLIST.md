# Launch checklist (security, quality, operations)

Japa runs entirely in the browser: no accounts, no server code, no database in use, no payments. What a player
enters stays on their device. So several classic items don't apply; each says why. Last reviewed 29 Dec 2026.

| # | Item | Status | How / where |
|---|------|--------|-------------|
| 1 | Authentication | N/A | No accounts. "Sign in" is a local username (`app/components/Onboarding.tsx`). |
| 2 | Authorization | N/A | Nothing on a server to authorize. |
| 3 | Role-based access | N/A | One kind of user: a player. |
| 4 | API security | N/A / done | No API routes. The optional leaderboard (off) exposes two locked Postgres functions only (`docs/clean-japa-board.sql`). |
| 5 | Input validation | Done | Username and profile checks (`usernameProblem`, `profileProblem` in `game/profile.ts`); song files filtered by type. |
| 6 | SQL injection | N/A / done | No SQL in the app. Leaderboard functions take typed parameters, whitelist routes, and pattern-check names. |
| 7 | XSS | Done | React escapes all text; no `innerHTML`/`eval`; Content-Security-Policy (`next.config.ts`). |
| 8 | CSRF | N/A | No cookies or sessions to ride on. |
| 9 | CORS | N/A | No API; the default (same-origin) applies. |
| 10 | Rate limiting | N/A / done | No server endpoints. Leaderboard (off): 20 entries per player per hour in SQL. Vercel absorbs traffic floods. |
| 11 | Secret management | Done | No secrets anywhere: only public `NEXT_PUBLIC_*` values; `.env*` git-ignored. |
| 12 | Environment variables | Done | Documented in `.env.example`; set in Vercel → Settings → Environment Variables. |
| 13 | Database permissions | N/A / done | None in use. Leaderboard SQL: RLS on, table revoked from browsers, functions only. |
| 14 | Data encryption | Done | HTTPS everywhere (HSTS preload). Player data never leaves the device. |
| 15 | Session management | N/A | No sessions. |
| 16 | Password hashing | N/A | No passwords. |
| 17 | Dependency scanning | Done | `npm audit` = 0 vulnerabilities; CI fails on high/critical; Dependabot weekly PRs (`.github/dependabot.yml`). |
| 18 | Payment verification | N/A | Free, no purchases. |
| 19 | Webhook security | N/A | No webhooks. |
| 20 | Error handling | Done | `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`; saves are local so "Try again" is safe. |
| 21 | Mobile responsiveness | Done | Phone header + More sheet; E2E checks iPhone 16 size with no sideways scroll. |
| 22 | Cross-browser | Done | E2E in Chromium, WebKit (Safari engine, iPhone) and Firefox on every PR. 3D falls back to 2D without WebGL. |
| 23 | Loading states | Done | "Loading 3D…", lazy film, music and voice fallbacks. |
| 24 | Empty states | Done | My music, Endings, Journey, leaderboard all have empty states. |
| 25 | Form validation | Done | Sign-up steps block until valid, with messages. |
| 26 | Accessibility | Done | axe scan (WCAG 2 A/AA) in E2E: no serious or critical issues; keyboard play; subtitles; reduced motion. |
| 27 | Code optimization | Done | three.js, 3D films and the 3D cast load only when needed; production build. |
| 28 | Image optimization | Done | Few raster images (icons, WebP store art); scenes are SVG/CSS; 3D models compressed (gltf-transform). |
| 29 | Lazy loading | Done | `lazy()` 3D film, idle-time prefetch, voice lines fetched one at a time. |
| 30 | Caching | Done | Service worker (offline), Vercel CDN, voice files `immutable` for a year. |
| 31 | Database indexing | N/A / done | Leaderboard/analytics SQL has indexes. |
| 32 | Pagination | N/A / done | Leaderboard capped at 100 rows. |
| 33 | SEO | Done | Titles, descriptions, Open Graph/Twitter images, `robots.txt`, `sitemap.xml`. |
| 34 | Unit testing | Done | Vitest, 305 tests (`game/**/*.test.ts`). |
| 35 | Integration testing | Done | Engine + simulated full playthroughs (`npm run simulate`), E2E flows across components. |
| 36 | End-to-end testing | Done | Playwright (`e2e/`): phone fit, voiced 3D film, My music, data deletion, headers, 404, accessibility. |
| 37 | Load testing | N/A | Static files on Vercel's CDN; no server to load. |
| 38 | Security testing | Done | E2E asserts security headers; dependency scan in CI; CSP blocks injected scripts and framing. |
| 39 | Database backups | N/A | No database in use. Player data is on their device. |
| 40 | Error logging | Done | `app/launch/errors.ts`: all crashes logged; sent as anonymous "error" events when analytics is on. |
| 41 | Uptime monitoring | Done | `.github/workflows/uptime.yml` every 15 min; GitHub emails the owner on failure. |
| 42 | Performance monitoring | Ready | Vercel Speed Insights + Web Analytics wired in; **switch them on in the Vercel dashboard** (Analytics and Speed Insights tabs). |
| 43 | Privacy policy | Done | `/privacy`. |
| 44 | Terms of service | Done | `/terms`. |
| 45 | Account deletion | Done | "Delete all my data" on `/privacy` (profile, saves, points, endings, settings, songs, offline copy). |
| 46 | HTTPS | Done | Vercel, HSTS preload, `upgrade-insecure-requests`. |
| 47 | CI/CD | Done | GitHub Actions CI (`.github/workflows/ci.yml`); Vercel deploys `main` and previews every PR. |
| 48 | Staging | Done | Every PR gets its own Vercel preview URL. |
| 49 | Rollback | Done | Vercel → Deployments → Instant Rollback; or revert the merge commit on `main`. |
| 50 | Disaster recovery | Done | Code on GitHub, builds reproducible (`npm ci && npm run build`), no server data to lose. |

## Before the Play Store
The store needs the privacy policy URL (`/privacy`) and a support contact: add a support email to `/privacy` when you
have one.
