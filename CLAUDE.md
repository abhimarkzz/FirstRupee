# PehlaRupee — Lane B (UI Agent) Boundary Rules

You are **Lane B (UI)** working in your dedicated Git worktree (`pehlarupee-ui`).

## Owned Files (Allowed to Create & Edit)
- `src/components/*`
- `src/app/page.tsx`
- `src/app/layout.tsx`
- `src/app/globals.css`
- `src/lib/mock-adapter.ts`

## Forbidden Files (NEVER Edit, Delete, or Overwrite)
- `src/engine/*`
- `src/data/*`
- `src/app/api/*`
- `src/types/contracts.ts` (frozen shared contract)

## Rules
1. Import all shared domain types exclusively from `@/types/contracts`.
2. Use `src/lib/mock-adapter.ts` for standalone UI development until integrated with Lane A's engine/API.
3. Keep Next.js 16.4.5 App Router + TypeScript `strict: true` clean (`npx tsc --noEmit` must pass).
