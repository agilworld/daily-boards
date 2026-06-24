# Plan: daily-boards — PWA Scaffolding (MVP Frontend)

> Status: **Proposed** · Phase: **Scaffold** · Date: 2026-06-19
> Scope: **Frontend-first MVP UI**, desktop-app-like, clean & simple. Real API integration is deferred to a later phase.

---

## 1. Goals & Non-Goals

### Goals

- Scaffold a working **Progressive Web App** foundation with the chosen stack that builds, type-checks, lints, and runs.
- Deliver an **MVP frontend**: multi-user local accounts (login), a slim vertical sidebar shell, and a categorized daily-news **dashboard**.
- Let a user **add a news/blog source by URL or RSS feed** and surface its articles on the dashboard, **categorized**.
- Make it **offline-capable** (PWA): installable, service-worker caching with Workbox strategies (CacheFirst for static, NetworkFirst / StaleWhileRevalidate for API).
- Provide a clean **abstraction layer** so the (later) real backend API drops in without UI churn.

### Non-Goals (this phase)

- Production authentication / authorization (use local-only MVP auth).
- Real backend API, server, or database.
- Social features, comments, sharing.
- Mobile-first responsive tuning beyond a desktop-app-like layout (responsive polish is a later phase).
- Push notifications.

---

## 2. Tech Stack Decisions

| Concern          | Choice                                                              | Rationale                                          |
| ---------------- | ------------------------------------------------------------------- | -------------------------------------------------- |
| Build tool       | **Vite** (latest stable ^6)                                         | Fast HMR, first-class PWA plugin.                  |
| UI framework     | **React 19** + **TypeScript** ^5.6                                  | As requested.                                      |
| Router           | **TanStack Router** ^1 (file-based)                                 | Type-safe, code-split, great DX.                   |
| Server state     | **TanStack Query** ^5                                               | Caching, background refetch, swappable sources.    |
| Local DB         | **Dexie.js** ^4 (IndexedDB)                                         | As requested; offline persistence.                 |
| PWA              | **vite-plugin-pwa** ^1 (`generateSW`) + Workbox runtimeCaching      | As requested; maps directly to Workbox strategies. |
| Styling          | **Tailwind CSS v4**                                                 | Clean utility styling for desktop-app UI.          |
| UI primitives    | **shadcn/ui** (copy-in) + **lucide-react** icons                    | Accessible, clean, simple; not a heavy dependency. |
| Forms/validation | **react-hook-form** + **zod**                                       | Add-feed & login forms.                            |
| Package manager  | **pnpm** ^10                                                        | Fast, disk-efficient, available in env.            |
| Lint/format      | **ESLint** + **Prettier** (flat config)                             | Set conventions early per AGENTS.md.               |
| Type-check       | `tsc --noEmit`                                                      | Quality gate.                                      |
| RSS parsing      | **client-side parser** (`rss-parser` or DOMParser) behind a service | Enables URL/RSS pull now; swappable for API later. |
| Test runner      | **Vitest** + **Testing Library**                                    | Optional in scaffold; wire config, defer suites.   |

---

## 3. Project Structure

```
daily-boards/
├─ index.html
├─ package.json
├─ pnpm-lock.yaml
├─ tsconfig.json
├─ tsconfig.node.json
├─ vite.config.ts
├─ tailwind.config (via CSS v4)        # Tailwind v4 uses CSS-based config
├─ .eslintrc / eslint.config.js
├─ .prettierrc
├─ .gitignore
├─ public/
│  ├─ icons/                          # PWA icons (192/512/maskable)
│  └─ favicon.svg
└─ src/
   ├─ main.tsx                        # App entry; mount RouterProvider + QueryClient
   ├─ app.css                         # Tailwind import + theme tokens
   ├─ router.tsx                      # createRouter + routeTree
   ├─ query-client.ts                 # QueryClient + default options
   ├─ vite-env.d.ts
   │
   ├─ routes/                         # TanStack Router file-based routes
   │  ├─ __root.tsx                   # Root layout (auth guard + providers)
   │  ├─ login.tsx                    # Login/Register (local auth)
   │  ├─ _authed.tsx                  # Authed layout: Sidebar + <Outlet/>
   │  │  ├─ dashboard.tsx            # /dashboard  (default landing)
   │  │  ├─ feeds.tsx                # /feeds      (manage sources)
   │  │  ├─ favorites.tsx            # /favorites
   │  │  └─ settings.tsx             # /settings
   │
   ├─ components/
   │  ├─ ui/                          # shadcn/ui primitives
   │  ├─ layout/
   │  │  ├─ AppShell.tsx             # desktop-app frame
   │  │  ├─ Sidebar.tsx              # slim vertical icon sidebar
   │  │  └─ TopBar.tsx
   │  ├─ dashboard/
   │  │  ├─ DashboardGrid.tsx
   │  │  ├─ CategoryColumn.tsx
   │  │  ├─ ArticleCard.tsx
   │  │  └─ EmptyState.tsx
   │  └─ feeds/
   │     ├─ AddFeedDialog.tsx
   │     └─ FeedList.tsx
   │
   ├─ db/
   │  ├─ index.ts                     # Dexie DB instance + schema (v1)
   │  └─ seed.ts                      # optional demo seed
   │
   ├─ lib/
   │  ├─ auth/
   │  │  ├─ auth.service.ts          # register/login/logout/session
   │  │  └─ password.ts             # simple hashing (note: MVP only)
   │  ├─ feeds/
   │  │  ├─ feed.service.ts          # add/list/delete feeds, fetch articles
   │  │  ├─ feed.parser.ts          # RSS/HTML parsing
   │  │  └─ feed.fetcher.ts         # network layer (CORS proxy for MVP)
   │  ├─ data-source.ts              # <-- THE swap seam (mock vs real API)
   │  ├─ query-keys.ts               # centralized Query key factory
   │  └─ utils.ts                    # cn(), formatters
   │
   ├─ types/
   │  └─ domain.ts                    # User, Feed, Article, Category
   │
   └─ hooks/
      ├─ use-session.ts
      ├─ use-feeds.ts                 # Query wrappers
      └─ use-articles.ts
```

---

## 4. Dependencies (pnpm)

**Runtime:**

```
react react-dom
@tanstack/react-router @tanstack/router-plugin @tanstack/react-query
dexie
react-hook-form zod @hookform/resolvers
clsx tailwind-merge class-variance-authority
lucide-react
```

**Dev:**

```
typescript
vite @vitejs/plugin-react
vite-plugin-pwa
tailwindcss @tailwindcss/vite
eslint @eslint/js typescript-eslint eslint-plugin-react-hooks eslint-plugin-react-refresh
prettier prettier-plugin-tailwindcss
vitest @testing-library/react jsdom
rss-parser   # (or use DOMParser) for client RSS parsing
```

> Init: `pnpm create vite . --template react-ts` then install the above.

---

## 5. Key Configuration

### 5.1 `vite.config.ts` (Vite + TanStack Router + PWA)

- **`@vitejs/plugin-react`**.
- **`@tanstack/router-plugin/vite`** for file-based routes (generates `routeTree.gen.ts`).
- **`tailwindcss` + `@tailwindcss/vite`**.
- **`VitePWA`** plugin with `registerType: 'autoUpdate'`, manifest, and **runtimeCaching** (see §10):
  - **CacheFirst** → static assets (`*/assets/*`, fonts, images, `style`, `script`, `font`).
  - **NetworkFirst** (with cache fallback) → API/document calls.
  - **StaleWhileRevalidate** → RSS feed fetches / `https://corsproxy/*` image CDN.

### 5.2 `tsconfig.json`

- `strict: true`, `noUnusedLocals`, `noUncheckedIndexedAccess`.
- Path alias `@/*` → `src/*` (also configured in Vite `resolve.alias`).

### 5.3 Tailwind v4

- CSS-first config in `src/app.css` with `@import "tailwindcss"`.
- Define a small set of **theme tokens** (desktop-app neutrals, single accent) for a clean, simple look. Keep the palette tight.

### 5.4 ESLint (flat) + Prettier

- `typescript-eslint` recommended, React hooks rules, React refresh rule.
- Prettier with `prettier-plugin-tailwindcss` for class sorting.
- Quality gate script: `pnpm run check` → `tsc --noEmit && eslint . && prettier --check .`.

### 5.5 `package.json` scripts

```
dev        vite
build      tsc -b && vite build
preview    vite preview
check      tsc --noEmit && eslint . && prettier --check .
check:fix  eslint . --fix && prettier --write .
test       vitest
```

---

## 6. Data Model (Dexie / IndexedDB)

> MVP local persistence. The same shapes become the API DTOs later.

```ts
// src/types/domain.ts
type SourceKind = 'rss' | 'url';

interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}
interface Feed {
  id: string;
  userId: string;
  title: string;
  url: string;
  kind: SourceKind;
  category: string; // free-text category → grouped on dashboard
  siteUrl?: string;
  createdAt: number;
  lastFetchedAt?: number;
}
interface Article {
  id: string;
  feedId: string;
  userId: string;
  title: string;
  link: string;
  summary?: string;
  content?: string;
  image?: string;
  publishedAt: number;
  fetchedAt: number;
  read: boolean;
  favorite: boolean;
}
```

**Dexie schema (`src/db/index.ts`):**

- `users`: `++id, &email, &username` (unique email/username for local multi-user).
- `feeds`: `++id, userId, category, [userId+category]`.
- `articles`: `++id, feedId, userId, publishedAt, [userId+publishedAt]`, `&[feedId+link]` (dedupe by link).

**Versioning:** start `version(1).stores({...})`; bump versions as schema evolves.

---

## 7. Routing Map (TanStack Router, file-based)

| Path         | Route file                                        | Auth         | Purpose                          |
| ------------ | ------------------------------------------------- | ------------ | -------------------------------- |
| `/`          | redirect → `/dashboard` (if authed) else `/login` | —            | Entry routing                    |
| `/login`     | `routes/login.tsx`                                | public       | Local register + login           |
| (layout)     | `routes/_authed.tsx`                              | **required** | Sidebar shell + `<Outlet/>`      |
| `/dashboard` | `_authed/dashboard.tsx`                           | yes          | Categorized daily news           |
| `/feeds`     | `_authed/feeds.tsx`                               | yes          | Manage sources (add/edit/delete) |
| `/favorites` | `_authed/favorites.tsx`                           | yes          | Saved articles                   |
| `/settings`  | `_authed/settings.tsx`                            | yes          | Profile + cache/PWA info         |

- `__root.tsx` wires `QueryClientProvider` + a `beforeLoad` auth check reading the local session; unauthorized users redirect to `/login`.
- Code-split per route; loaders prefetch Query data where useful.

---

## 8. State & Data Strategy

Three layers, deliberately separated:

1. **Local persistence → Dexie** (offline truth): users, feeds, articles.
2. **Server/cache state → TanStack Query** wraps **operations** that read/write Dexie and (when networked) fetch fresh articles. Keys centralized in `lib/query-keys.ts` (e.g., `['feeds', userId]`, `['articles', userId, category]`).
3. **Swap seam → `lib/data-source.ts`**: a single interface the UI talks to.
   - `MVPDataSource` (now): Dexie + client RSS fetcher.
   - `ApiDataSource` (later): real backend HTTP calls via TanStack Query.
   - Components never import Dexie directly — only the data-source. This is the key decision that keeps API integration a drop-in change.

### Query patterns (MVP)

- `useFeeds()` → `useQuery({ queryKey, queryFn: () => dataSource.listFeeds(userId) })`.
- `useAddFeed()` → `useMutation` that writes a Feed row then triggers a **background article fetch** (`feed.fetcher`).
- `useArticles(category?)` → reads from Dexie, grouped/sorted by `publishedAt`.
- Background **daily refresh**: a route-level effect (on dashboard mount + interval) calls `dataSource.refreshAllFeeds(userId)`; the actual "daily" schedule is owned by the later backend, but the PWA can refresh on launch.

---

## 9. Authentication (Local MVP only)

- Local-only, multi-user on the device via Dexie `users` table.
- `register(username, email, password)` → store a **hashed** password (e.g., Web Crypto `SHA-256` + salt; clearly documented as **non-production**).
- `login(email, password)` → verify, set a session (`localStorage` session token with `userId`).
- `logout()` → clear session.
- `useSession()` hook + root `beforeLoad` guard enforce the auth boundary.
- **Flag for later:** replace `auth.service` + guard with real API tokens; the route guard stays identical.

---

## 10. PWA & Offline Strategy (vite-plugin-pwa)

**Manifest** (`public` icons, name `Daily Boards`, theme color, `display: standalone`, desktop-app-like).
**`registerType: 'autoUpdate'`**; show a "refresh to update" toast when a new SW is active.

**Workbox runtimeCaching (the requested strategies):**

| Matcher                                                                        | Strategy                 | Options                              |
| ------------------------------------------------------------------------------ | ------------------------ | ------------------------------------ |
| Static assets: `assets/*`, JS/CSS, fonts, `style`/`script`/`font` destinations | **CacheFirst**           | `cacheName: 'db-static'`, expiration |
| Navigation / documents + future API (`/api/*`)                                 | **NetworkFirst**         | fallback to cache when offline       |
| RSS feed fetches + remote images                                               | **StaleWhileRevalidate** | `cacheName: 'db-feeds'`              |

- Articles are also **mirrored in Dexie**, so the dashboard renders fully offline even without the SW.
- `skipWaiting`/`clientsClaim` enabled for auto-update.

> Note: PWA caching of _dynamic_ third-party RSS is limited by cross-origin/CORS; client fetch goes through a CORS proxy (§11), which is itself SWRevalidate-cached.

---

## 11. Feed / RSS Fetching (Frontend-first, swappable)

Since the backend is later, RSS fetching happens **client-side** in the MVP:

- `feed.fetcher.ts`: fetch via a **CORS proxy** for MVP demo (e.g., `https://api.allorigins.win/raw?url=`). Document this is temporary.
- `feed.parser.ts`: parse with `rss-parser` (RSS/Atom) or `DOMParser` for HTML `<meta>`/`<article>` extraction (for `url` sources without a feed).
- Dedupe articles by `link` per feed; persist newest N into Dexie.
- All wrapped behind `dataSource` so the later API replaces fetcher+parser wholesale.
- **Fallback:** if fetching fails (offline/CORS), the dashboard reads cached Dexie articles and shows a non-blocking "offline — showing cached" notice.

---

## 12. UI / UX Design (Desktop-app-like, clean, simple)

**Layout — `AppShell`:**

- Fixed desktop frame: max content width, subtle windowed chrome, generous whitespace.
- **Slim vertical icon sidebar** (~56–64px) — icons only, tooltips on hover, active state indicator. Items: **Dashboard, Feeds, Favorites, Settings**, and a bottom **Add** (+) button + avatar/logout.
- Top bar: current view title, refresh button, simple search/filter.

**Dashboard (`/dashboard`):**

- Articles **grouped by category** (derived from feeds' `category`). Options to render as columns (mini Kanban-ish per category) or a masonry/grid of `ArticleCard`s — start with a clean **category sections + card grid** (simplest), upgrade later.
- `ArticleCard`: image, source title, headline, snippet, time-ago, favorite ★, open-in-new. Read state styling.
- `EmptyState` when no feeds yet → CTA to add a source.

**Add Feed (`AddFeedDialog`):**

- Single field: paste **URL or RSS feed**.
- Auto-detect kind (RSS if feed XML, else treat as site URL).
- Category field (free text with suggestions) → drives dashboard grouping.
- On submit: create feed, fetch articles in background, optimistic UI.

**Visuals:** neutral base, one accent, consistent radius/shadow scale via Tailwind tokens; lucide icons throughout; subtle transitions. Keep it **simple** — fewer chrome elements, content-forward.

---

## 13. Phased Implementation Plan

Each phase ends with a **verification step**.

### Phase 0 — Init & Tooling

1. `pnpm create vite . --template react-ts`; create `package.json`.
2. Install all deps (§4). Configure `tsconfig` (strict + `@/*` alias), Tailwind v4, ESLint flat, Prettier, Vitest.
3. Add scripts (§5.5). Verify: `pnpm dev` serves, `pnpm run check` passes on a clean app.

### Phase 1 — Providers, Routing, Shell

4. Wire `QueryClientProvider` + `RouterProvider` in `main.tsx`; enable TanStack Router plugin.
5. Create `__root.tsx`, `_authed.tsx` (with auth `beforeLoad` guard), and stub route files.
6. Build `AppShell` + **Sidebar** + `TopBar`. Verify: navigate between routes; unauthenticated → `/login`.

### Phase 2 — Local DB & Auth

7. Implement Dexie schema (`db/index.ts`) + domain types.
8. Implement `auth.service` (register/login/logout/session) + `password.ts`; `useSession()` hook.
9. Build `/login` (register + login tabs) with react-hook-form/zod. Verify: register two users, login, logout, route guard works.

### Phase 3 — Data-Source + Feeds UI

10. Implement `lib/data-source.ts` interface + `MVPDataSource` over Dexie.
11. `useFeeds`/`useAddFeed` queries/mutations; `lib/query-keys.ts`.
12. Build `/feeds` + `AddFeedDialog` + `FeedList` (add/edit/delete). Verify: add a feed, persists across reload, logout/login scoped per user.

### Phase 4 — Article Fetch & Dashboard

13. Implement `feed.fetcher.ts` (CORS proxy) + `feed.parser.ts` (RSS + URL).
14. Wire background refresh on dashboard mount + manual refresh; dedupe + persist to Dexie.
15. Build dashboard: category sections + `ArticleCard` grid, favorite + read toggles, `EmptyState`. Verify: add an RSS URL → articles appear grouped by category; works offline after first load.

### Phase 5 — PWA & Offline

16. Configure `vite-plugin-pwa`: manifest, icons, `generateSW`, runtimeCaching per §10.
17. Add "update available" toast; verify installable + correct caches via DevTools Application tab (CacheFirst for assets, SWR for feeds, NetworkFirst for nav).

### Phase 6 — Polish & Quality Gate

18. Favorites view, settings view (profile + cache size/clear + PWA status), empty/loading/error states, skeletons.
19. Final pass: `pnpm run check` clean; `pnpm build` + `pnpm preview` works; Lighthouse PWA check.

---

## 14. Commands Reference

```
pnpm install
pnpm dev          # start dev server
pnpm run check    # tsc --noEmit + eslint + prettier --check
pnpm run check:fix
pnpm build        # production build (generates SW + manifest)
pnpm preview      # preview production PWA
pnpm test         # vitest
```

---

## 15. Decisions, Risks & Open Questions

**Key decisions (to confirm)**

- **pnpm** as package manager (also have bun; pnpm picked for ecosystem/monorepo friendliness).
- **shadcn/ui** for primitives (clean/simple, copy-in). Alternative: headless Radix directly or plain Tailwind.
- **Tailwind v4** (CSS-first config) vs v3 (JS config) — v4 chosen as current default.
- **`generateSW`** for PWA (simplest mapping to requested Workbox strategies). If more custom control is needed later, migrate to `injectManifest`.

**Risks**

- **CORS on client-side RSS** → mitigated via temporary proxy; must be replaced by backend fetch in the API phase.
- **IndexedDB multi-user is local only** → not real auth; clearly scoped as MVP. Replace guard internals later, not the UI.
- **Tailwind v4 + shadcn/ui** may require minor config adaptation for the latest shadcn generator.

**Open questions (for the implementer / next session)**

1. Confirm **pnpm** and **shadcn/ui** selections.
2. Should the dashboard be **category columns** (Kanban-ish) or **category sections + card grid** (default chosen here)?
3. Confirm the temporary **CORS proxy** choice for MVP RSS, or prefer **fully mocked sample data** until the API exists.

---

## 16. Out of Scope (tracked for later phase)

- Real backend API + production auth + server-side RSS fetching & scheduling.
- Push notifications / true "daily scheduled" background sync (needs backend or periodic sync).
- Mobile-first responsive design, accessibility audit, i18n.
- Article reader view, full-text search, tagging beyond category.
- Sync across devices.

```

(Plan complete.)
```
