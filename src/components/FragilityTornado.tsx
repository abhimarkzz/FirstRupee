"use client";

import { Bar, BarChart, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FragilityFactor } from "@/types/contracts";
import { inr } from "./format";

interface Row {
  label: string;
  down: number;
  up: number;
  severity: FragilityFactor["severity"];
}

const SEV: Record<FragilityFactor["severity"], string> = {
  critical: "Critical",
  high: "High",
  moderate: "Moderate",
};

export function FragilityTornado({ factors }: { factors: FragilityFactor[] }) {
  const rows: Row[] = factors.map((f) => ({
    label: f.label,
    down: Math.min(0, f.downsideProfitPerUnitINR - f.baseProfitPerUnitINR),
    up: Math.max(0, f.upsideProfitPerUnitINR - f.baseProfitPerUnitINR),
    severity: f.severity,
  }));
  const maxAbs = Math.max(10, ...rows.flatMap((r) => [Math.abs(r.down), r.up]));
  const pad = maxAbs * 1.5;
  const height = rows.length * 46 + 24;

  return (
    <section className="sheet min-w-0" aria-labelledby="tor-h">
      <div className="sheet-head">
        <h2 id="tor-h">What breaks the margin</h2>
        <span className="sheet-note">Change in profit per unit</span>
      </div>
      <figure className="m-0 px-2 pt-3 pb-1">
        <figcaption className="sr-only">
          Tornado chart. Largest downside: {rows[0]?.label} at {inr(rows[0]?.down ?? 0)} per unit.
        </figcaption>
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 360, height }}>
            <BarChart data={rows} layout="vertical" stackOffset="sign" margin={{ top: 4, right: 8, bottom: 0, left: 0 }} barCategoryGap={8}>
              <XAxis type="number" hide domain={[-pad, pad]} />
              <YAxis type="category" dataKey="label" width={108} axisLine={false} tickLine={false} interval={0} tick={{ fontSize: 12, fill: "#0F172A" }} />
              <ReferenceLine x={0} stroke="#0F172A" />
              <Tooltip cursor={false} formatter={(v) => inr(Number(v))} contentStyle={{ border: "1px solid #E2E6EE", borderRadius: 6, boxShadow: "none", fontSize: 13 }} />
              <Bar dataKey="down" name="Downside" stackId="s" fill="#BE123C" isAnimationActive={false} radius={2}>
                <LabelList dataKey="down" position="left" formatter={(v) => (Number(v) === 0 ? "" : inr(Number(v)))} style={{ fontSize: 12, fill: "#BE123C", fontFamily: "var(--font-num)" }} />
              </Bar>
              <Bar dataKey="up" name="Upside" stackId="s" fill="#047857" isAnimationActive={false} radius={2}>
                <LabelList dataKey="up" position="right" formatter={(v) => (Number(v) === 0 ? "" : `+${inr(Number(v))}`)} style={{ fontSize: 12, fill: "#047857", fontFamily: "var(--font-num)" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 px-3 pt-1 pb-3 text-[0.8125rem] text-muted">
          <li><span className="legend-dot" style={{ background: "#BE123C" }} />If it goes wrong</li>
          <li><span className="legend-dot" style={{ background: "#047857" }} />If it goes right</li>
          {rows[0] && <li>Biggest risk: {rows[0].label} ({SEV[rows[0].severity]})</li>}
        </ul>
      </figure>
    </section>
  );
}
