"use client";

import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonteCarloResult } from "@/types/contracts";
import { CHART_TOOLTIP_STYLE, count, inr } from "./format";

export function MonteCarloChart({ mc }: { mc: MonteCarloResult }) {
  const data = mc.histogram.map((b) => ({ x: b.bucketINR, n: b.count }));
  const k = (v: number) => (Math.abs(v) >= 1000 ? `${inr(v / 1000)}k` : inr(v));
  return (
    <section className="sheet min-w-0" aria-labelledby="mc-h">
      <div className="sheet-head">
        <h2 id="mc-h">Monthly profit range</h2>
        <span className="sheet-note">
          Probabilistic Range · <span className="num">{count(mc.trials)}</span> months · <span className="num">{Math.round(mc.profitProbabilityPct)}%</span> profitable
        </span>
      </div>
      <figure className="m-0 px-2 pt-3 pb-1">
        <figcaption className="sr-only">
          Distribution of monthly profit. P10 {inr(mc.p10MonthlyProfitINR)}, median {inr(mc.medianMonthlyProfitINR)}, P90 {inr(mc.p90MonthlyProfitINR)}.
        </figcaption>
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 260 }}>
            <AreaChart data={data} margin={{ top: 18, right: 20, bottom: 4, left: 0 }}>
              <defs>
                <linearGradient id="mcStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#6366F1" />
                </linearGradient>
                <linearGradient id="mcFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.34} />
                  <stop offset="55%" stopColor="#6366F1" stopOpacity={0.16} />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255, 255, 255, 0.08)" strokeDasharray="3 4" vertical={false} />
              <XAxis type="number" dataKey="x" domain={[(m: number) => Math.min(m, 0), (m: number) => Math.max(m, 0)]} tickFormatter={k} tick={{ fontSize: 12, fill: "#9CA3AF", fontFamily: "var(--font-num)" }} tickLine={false} axisLine={{ stroke: "rgba(255, 255, 255, 0.1)" }} />
              <YAxis width={40} tick={{ fontSize: 12, fill: "#9CA3AF", fontFamily: "var(--font-num)" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip cursor={{ stroke: "#9CA3AF", strokeDasharray: "4 3" }} labelFormatter={(v) => `Around ${inr(Number(v))}`} formatter={(v) => [`${v} months`, "Count"]} contentStyle={CHART_TOOLTIP_STYLE} />
              <Area type="monotone" dataKey="n" stroke="url(#mcStroke)" strokeWidth={2.5} fill="url(#mcFill)" isAnimationActive={false} />
              <ReferenceLine x={0} stroke="#FB7185" strokeWidth={2} label={{ value: "₹0 break-even", position: "insideTopRight", fill: "#FB7185", fontSize: 12 }} />
              <ReferenceLine x={mc.p10MonthlyProfitINR} stroke="#FBBF24" strokeDasharray="4 3" />
              <ReferenceLine x={mc.medianMonthlyProfitINR} stroke="#F5F7FA" strokeDasharray="4 3" />
              <ReferenceLine x={mc.p90MonthlyProfitINR} stroke="#34D399" strokeDasharray="4 3" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <dl className="m-0 grid grid-cols-1 gap-3 border-t border-rule p-5 text-sm sm:grid-cols-3">
          {[
            ["Bad Month (bottom 10%)", mc.p10MonthlyProfitINR, "#FBBF24", "rgba(251, 191, 36, 0.10)"],
            ["Normal Month (typical)", mc.medianMonthlyProfitINR, "#818CF8", "rgba(129, 140, 248, 0.10)"],
            ["Good Month (top 10%)", mc.p90MonthlyProfitINR, "#34D399", "rgba(52, 211, 153, 0.10)"],
          ].map(([label, v, c, wash]) => (
            <div
              key={label as string}
              className="rounded-xl border border-white/10 p-3.5"
              style={{
                background: `linear-gradient(90deg, ${wash as string} 0%, #171923 62%)`,
                borderLeft: `3px solid ${c as string}`,
              }}
            >
              <dt className="flex items-center gap-1.5 text-[0.8125rem] text-secondary">
                <span className="legend-dot" style={{ background: c as string, marginRight: 0 }} />
                {label}
              </dt>
              <dd
                className="num m-0 mt-1 text-lg font-semibold"
                style={{ color: (v as number) < 0 ? "#FB7185" : c === "#818CF8" ? "#F5F7FA" : (c as string) }}
              >
                {inr(v as number)}
              </dd>
            </div>
          ))}
        </dl>
      </figure>
    </section>
  );
}
