const KPIS = ["k1", "k2", "k3", "k4"];
const BARS = ["b1", "b2", "b3", "b4", "b5", "b6", "b7"];
const ROWS = ["r1", "r2", "r3"];

export default function Loading() {
  return (
    <div className="min-h-screen" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading your FirstRupee workbench…</span>

      {/* Header */}
      <header className="app-header">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="skeleton h-7 w-36" />
          <div className="skeleton ml-auto h-9 w-28 rounded-full" />
          <div className="skeleton h-9 w-9 rounded-full" />
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1440px] space-y-4 px-4 py-5 sm:px-6">
        {/* KPI strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {KPIS.map((k) => (
            <div key={k} className="bento-card space-y-3 p-5">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton h-8 w-32" />
              <div className="skeleton h-3 w-20" />
            </div>
          ))}
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="bento-card space-y-5 p-5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="skeleton h-5 w-40" />
              <div className="skeleton h-5 w-16" />
            </div>
            <div className="flex h-48 items-end gap-2 sm:gap-3">
              {BARS.map((b, i) => (
                <div
                  key={b}
                  className="skeleton flex-1 rounded-md"
                  style={{ height: `${40 + ((i * 37) % 60)}%` }}
                />
              ))}
            </div>
          </div>

          <div className="bento-card space-y-4 p-5">
            <div className="skeleton h-5 w-28" />
            {ROWS.map((r) => (
              <div key={r} className="flex items-center gap-3">
                <div className="skeleton h-11 w-11 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3.5 w-full" />
                  <div className="skeleton h-3 w-2/3" />
                </div>
              </div>
            ))}
            <div className="skeleton h-11 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
