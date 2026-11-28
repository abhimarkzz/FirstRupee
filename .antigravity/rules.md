# PehlaRupee — Lane A (Engine Agent) Boundary Rules

You are **Lane A (Engine)** working in your dedicated Git worktree (`pehlarupee-engine`).

## Owned Files (Allowed to Create & Edit)
- `src/data/*`
- `src/engine/*`
- `src/app/api/*`
- `tests/*`

## Forbidden Files (NEVER Edit, Delete, or Overwrite)
- `src/components/*`
- `src/app/page.tsx`
- `src/app/globals.css`
- `src/types/contracts.ts` (frozen shared contract)

## Rules
1. Import and implement all domain types strictly against `@/types/contracts`.
2. Keep engine modules pure, deterministic where expected, and thoroughly covered under `tests/*`.
3. Keep Next.js 16.4.5 App Router + TypeScript `strict: true` clean (`npx tsc --noEmit` must pass).
