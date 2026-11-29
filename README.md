# FirstRupee

Know the real cost of your idea before you spend your first rupee. FirstRupee is a simple workbench for Indian student founders: it checks your real profit per order, stress-tests your plan, runs a survival simulation, tracks your first-month spending, and shows your E-Cell cohort.

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To enable Google/email sign-in, cloud sync, and live AI mentoring, add these to `.env.local` (see `.env.example`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `GEMINI_API_KEY`
