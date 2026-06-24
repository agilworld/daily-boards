# Plan: Fix TypeScript Errors & Build Without Error

**Date:** 2025-06-23
**Status:** In Progress
**Author:** Engineering Lead

---

## [Assessment]

Running `tsc -b` (the build command: `tsc -b && vite build`) reveals **6 TypeScript errors** across 2 files:

| # | Error Code | File | Line | Description |
|---|-----------|------|------|-------------|
| 1 | TS6133 | `src/lib/feeds/feed.parser.ts` | 8 | Unused import: `Item` from `rss-parser` |
| 2 | TS2307 | `src/routes/__authed.dashboard.tsx` | 2 | Cannot find module `../../../hooks/use-articles` |
| 3 | TS2307 | `src/routes/__authed.dashboard.tsx` | 3 | Cannot find module `../../../hooks/use-feeds` |
| 4 | TS2307 | `src/routes/__authed.dashboard.tsx` | 5 | Cannot find module `../../../components/dashboard/DashboardGrid` |
| 5 | TS2307 | `src/routes/__authed.dashboard.tsx` | 6 | Cannot find module `../../../components/dashboard/EmptyState` |
| 6 | TS2307 | `src/routes/__authed.dashboard.tsx` | 7 | Cannot find module `../../../components/ui/button` |

### Root Cause Analysis

**Error 1:** `Item` type is imported but never used. The `rss-parser` types are inferred from the `Parser` instance, so `Item` is unnecessary.

**Errors 2-6:** The file `src/routes/__authed.dashboard.tsx` uses relative paths `../../../hooks/...` and `../../../components/...`. The file is at `src/routes/__authed.dashboard.tsx`, which is 1 level deep from `src/`. The correct relative path should be `../hooks/...` and `../components/...` (going up from `src/routes/` to `src/`). The `../../../` prefix goes up 3 levels from `src/routes/` → `src/` → project root → parent dir, which is wrong.

### Additional Issues Found During Review

| # | Severity | File | Issue |
|---|----------|------|-------|
| A | **High** | `src/hooks/use-feeds.ts` | Missing `refreshAllFeedsIsPending` in return object — used by `__authed.dashboard.tsx` line 68 |
| B | **Medium** | `src/components/feeds/AddFeedDialog.tsx` | Line 5 imports `Button` from `../../components/ui/button` — should be `../ui/button` (file is at `src/components/feeds/AddFeedDialog.tsx`) |
| C | **Low** | `src/components/dashboard/DashboardGrid.tsx` | Line 1 imports `Article` as value import — should be `import type` |
| D | **Low** | `src/components/dashboard/CategoryColumn.tsx` | Line 1 imports `Article` as value import — should be `import type` |
| E | **Low** | `src/components/dashboard/ArticleCard.tsx` | Line 3 imports `Article` as value import — should be `import type` |

---

## [Architecture/Approach]

### Fix Strategy

1. **Fix relative imports** in `__authed.dashboard.tsx` — change `../../../` to `../`
2. **Remove unused import** in `feed.parser.ts`
3. **Export missing `refreshAllFeedsIsPending`** from `use-feeds.ts`
4. **Fix relative import** in `AddFeedDialog.tsx`
5. **Convert value imports to type-only imports** where applicable (clean code, no runtime impact)

### Trade-off: `@/` Path Alias vs Relative Imports

The `tsconfig.json` already defines `@/*` → `./src/*`, and `vite.config.ts` has the alias. However, the codebase uses relative imports. We could switch to `@/` aliases, but that would be a larger refactor. For this fix, we stick with correcting relative paths since it's the minimal change.

---

## [Implementation Steps]

### Step 1: Fix `src/lib/feeds/feed.parser.ts` — Remove unused `Item` import
- Remove line 8: `import type { Item } from 'rss-parser';`

### Step 2: Fix `src/routes/__authed.dashboard.tsx` — Correct relative imports
- Change `../../../hooks/use-articles` → `../hooks/use-articles`
- Change `../../../hooks/use-feeds` → `../hooks/use-feeds`
- Change `../../../components/dashboard/DashboardGrid` → `../components/dashboard/DashboardGrid`
- Change `../../../components/dashboard/EmptyState` → `../components/dashboard/EmptyState`
- Change `../../../components/ui/button` → `../components/ui/button`

### Step 3: Fix `src/hooks/use-feeds.ts` — Export `refreshAllFeedsIsPending`
- Add `refreshAllFeedsIsPending: refreshAllFeedsMutation.isPending` to the return object

### Step 4: Fix `src/components/feeds/AddFeedDialog.tsx` — Correct relative import
- Change `../../components/ui/button` → `../ui/button`

### Step 5: Fix type-only imports (clean code)
- `DashboardGrid.tsx`: `import { Article }` → `import type { Article }`
- `CategoryColumn.tsx`: `import { Article }` → `import type { Article }`
- `ArticleCard.tsx`: `import { Article }` → `import type { Article }`

### Step 6: Verify
- Run `tsc -b` — should pass with 0 errors
- Run `vite build` — should complete successfully

---

## [Verification]

```bash
# Type check
npx tsc -b

# Full build
npm run build

# Expected: both commands exit 0 with no errors
```
