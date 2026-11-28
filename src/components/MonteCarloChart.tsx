"use client";

import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { MonteCarloResult } from "@/types/contracts";
import { count, inr } from "./format";

export function MonteCarloChart({ mc }: { mc: MonteCarloResult }) {
  const data = mc.histogram.map((b) => ({ x: b.bucketINR, n: b.count }));
  const k = (v: number) => (Math.abs(v) >= 1000 ? `${inr(v / 1000)}k` : inr(v));
  return (
    <section className="sheet min-w-0" aria-labelledby="mc-h">
      <div className="sheet-head">
        <h2 id="mc-h">Monthly profit outcomes</h2>
        <span className="sheet-note">
          <span className="num">{count(mc.trials)}</span> simulated months, <span className="num">{Math.round(mc.profitProbabilityPct)}%</span> end in profit
        </span>
      </div>
      <figure className="m-0 px-2 pt-3 pb-1">
        <figcaption className="sr-only">
          Distribution of monthly profit. P10 {inr(mc.p10MonthlyProfitINR)}, median {inr(mc.medianMonthlyProfitINR)}, P90 {inr(mc.p90MonthlyProfitINR)}.
        </figcaption>
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 260 }}>
            <AreaChart data={data} margin={{ top: 16, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="#E2E6EE" vertical={false} />
              <XAxis type="number" dataKey="x" domain={[(m: number) => Math.min(m, 0), (m: number) => Math.max(m, 0)]} tickFormatter={k} tick={{ fontSize: 12, fill: "#475569", fontFamily: "var(--font-num)" }} tickLine={false} axisLine={{ stroke: "#E2E6EE" }} />
              <YAxis width={36} tick={{ fontSize: 12, fill: "#475569", fontFamily: "var(--font-num)" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip cursor={{ stroke: "#475569" }} labelFormatter={(v) => `Around ${inr(Number(v))}`} formatter={(v) => [`${v} months`, "Count"]} contentStyle={{ border: "1px solid #E2E6EE", borderRadius: 6, boxShadow: "none", fontSize: 13 }} />
              <Area type="monotone" dataKey="n" stroke="#1D4ED8" strokeWidth={2} fill="#1D4ED8" fillOpacity={0.12} isAnimationActive={false} />
              <ReferenceLine x={0} stroke="#BE123C" strokeWidth={2} label={{ value: "₹0 break-even", position: "insideTopRight", fill: "#BE123C", fontSize: 12 }} />
              <ReferenceLine x={mc.p10MonthlyProfitINR} stroke="#B45309" strokeDasharray="4 3" />
              <ReferenceLine x={mc.medianMonthlyProfitINR} stroke="#0F172A" strokeDasharray="4 3" />
              <ReferenceLine x={mc.p90MonthlyProfitINR} stroke="#047857" strokeDasharray="4 3" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <dl className="m-0 grid grid-cols-3 gap-2 border-t border-rule px-2 py-3 text-sm">
          {[
            ["P10 (bad month)", mc.p10MonthlyProfitINR, "#B45309"],
            ["P50 (typical)", mc.medianMonthlyProfitINR, "#0F172A"],
            ["P90 (good month)", mc.p90MonthlyProfitINR, "#047857"],
          ].map(([label, v, c]) => (
            <div key={label as string}>
              <dt className="text-[0.8125rem] text-muted">
                <span className="legend-dot" style={{ background: c as string }} />
                {label}
              </dt>
              <dd className="num m-0 font-semibold" style={{ color: (v as number) < 0 ? "#BE123C" : "#0F172A" }}>
                {inr(v as number)}
              </dd>
            </div>
          ))}
        </dl>
      </figure>
    </section>
  );
}
