"use client";

import { Bar, BarChart, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FragilityFactor } from "@/types/contracts";
import { inr } from "./format";

interface Row {
  label: string;
  down: number;
  up: number;
  swingINR: number;
  severity: FragilityFactor["severity"];
}

const SEV: Record<FragilityFactor["severity"], string> = {
  critical: "Critical",
  high: "High",
  moderate: "Moderate",
};

const SHORT_FACTOR: Record<string, string> = {
  returnRtoPct: "RTO rate (±25%)",
  marketingSpendMonthlyINR: "Marketing CAC (±25%)",
  sellingPriceINR: "Selling price (±25%)",
  rawMaterialCostINR: "Raw material (±25%)",
  wastagePct: "Wastage (±25%)",
  monthlyFixedCostINR: "Fixed costs (±25%)",
};

interface CustomLabelProps {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
  value?: string | number | boolean | null;
}

function renderSideLabel(side: "down" | "up") {
  return function SideLabel(props: CustomLabelProps) {
    const val = Number(props.value ?? 0);
    if (!Number.isFinite(val) || Math.round(val) === 0) return <g />;
    const x = Number(props.x ?? 0);
    const y = Number(props.y ?? 0);
    const width = Number(props.width ?? 0);
    const height = Number(props.height ?? 0);

    if (side === "down") {
      const leftEdge = Math.min(x, x + width);
      return (
        <text
          x={leftEdge - 6}
          y={y + height / 2 + 4}
          textAnchor="end"
          fontSize={11}
          fill="#BE123C"
          fontFamily="var(--font-num)"
        >
          {inr(val)}
        </text>
      );
    }

    const rightEdge = Math.max(x, x + width);
    return (
      <text
        x={rightEdge + 6}
        y={y + height / 2 + 4}
        textAnchor="start"
        fontSize={11}
        fill="#047857"
        fontFamily="var(--font-num)"
      >
        +{inr(val)}
      </text>
    );
  };
}

export function FragilityTornado({ factors }: { factors: FragilityFactor[] }) {
  const rows: Row[] = factors.map((f) => ({
    label: SHORT_FACTOR[f.variable] ?? f.label,
    down: Math.min(0, f.downsideProfitPerUnitINR - f.baseProfitPerUnitINR),
    up: Math.max(0, f.upsideProfitPerUnitINR - f.baseProfitPerUnitINR),
    swingINR: f.swingINR,
    severity: f.severity,
  }));
  const maxAbs = Math.max(10, ...rows.flatMap((r) => [Math.abs(r.down), r.up]));
  const pad = maxAbs * 1.7;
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
            <BarChart data={rows} layout="vertical" stackOffset="sign" margin={{ top: 4, right: 20, bottom: 0, left: 6 }} barCategoryGap={8}>
              <XAxis type="number" hide domain={[-pad, pad]} />
              <YAxis type="category" dataKey="label" width={126} axisLine={false} tickLine={false} interval={0} tick={{ fontSize: 12, fill: "#0F172A" }} />
              <ReferenceLine x={0} stroke="#0F172A" />
              <Tooltip
                cursor={false}
                formatter={(v, name) => {
                  const n = Number(v);
                  const prefix = name === "Upside" && n > 0 ? "+" : "";
                  return [`${prefix}${inr(n)}`, name];
                }}
                labelFormatter={(label, payload) => {
                  const row = payload?.[0]?.payload as Row | undefined;
                  return row ? `${label} · Swing ${inr(row.swingINR)} (${SEV[row.severity]})` : String(label);
                }}
                contentStyle={{ border: "1px solid #E2E6EE", borderRadius: 6, boxShadow: "none", fontSize: 13 }}
              />
              <Bar dataKey="down" name="Downside" stackId="s" fill="#BE123C" isAnimationActive={false} radius={2}>
                <LabelList dataKey="down" content={renderSideLabel("down")} />
              </Bar>
              <Bar dataKey="up" name="Upside" stackId="s" fill="#047857" isAnimationActive={false} radius={2}>
                <LabelList dataKey="up" content={renderSideLabel("up")} />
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
