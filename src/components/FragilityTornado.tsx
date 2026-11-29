"use client";

import { Bar, BarChart, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FragilityFactor } from "@/types/contracts";
import { CHART_TOOLTIP_STYLE, inr } from "./format";

interface Row {
  label: string;
  down: number;
  up: number;
  swingINR: number;
  severity: FragilityFactor["severity"];
}

const SEV: Record<FragilityFactor["severity"], string> = {
  critical: "High Risk",
  high: "Medium Risk",
  moderate: "Low Risk",
};

const SHORT_FACTOR: Record<string, string> = {
  returnRtoPct: "Returned Orders (±25%)",
  marketingSpendMonthlyINR: "Monthly Ads (±25%)",
  sellingPriceINR: "Selling Price (±25%)",
  rawMaterialCostINR: "Product Cost (±25%)",
  wastagePct: "Spoiled Stock (±25%)",
  monthlyFixedCostINR: "Fixed Bills (±25%)",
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
          fill="#FB7185"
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
        fill="#34D399"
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
        <h2 id="tor-h">What hurts your profit most</h2>
        <span className="sheet-note">Profit change per order (±25% shift)</span>
      </div>
      <figure className="m-0 px-2 pt-3 pb-1">
        <figcaption className="sr-only">
          Tornado chart. Largest downside: {rows[0]?.label} at {inr(rows[0]?.down ?? 0)} per unit.
        </figcaption>
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 360, height }}>
            <BarChart data={rows} layout="vertical" stackOffset="sign" margin={{ top: 4, right: 44, bottom: 0, left: 6 }} barCategoryGap={10}>
              <defs>
                <linearGradient id="torDown" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#F43F5E" />
                  <stop offset="100%" stopColor="#FB7185" />
                </linearGradient>
                <linearGradient id="torUp" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
              </defs>
              <XAxis type="number" hide domain={[-pad, pad]} />
              <YAxis type="category" dataKey="label" width={136} axisLine={false} tickLine={false} interval={0} tick={{ fontSize: 12, fill: "#D1D5DB" }} />
              <ReferenceLine x={0} stroke="rgba(255, 255, 255, 0.14)" />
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
                contentStyle={CHART_TOOLTIP_STYLE}
              />
              <Bar dataKey="down" name="Downside" stackId="s" fill="url(#torDown)" isAnimationActive={false} radius={[4, 0, 0, 4]}>
                <LabelList dataKey="down" content={renderSideLabel("down")} />
              </Bar>
              <Bar dataKey="up" name="Upside" stackId="s" fill="url(#torUp)" isAnimationActive={false} radius={[0, 4, 4, 0]}>
                <LabelList dataKey="up" content={renderSideLabel("up")} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 px-3 pt-1 pb-3 text-[0.8125rem] text-muted">
          <li><span className="legend-dot" style={{ background: "#FB7185" }} />If it goes wrong</li>
          <li><span className="legend-dot" style={{ background: "#34D399" }} />If it goes right</li>
          {rows[0] && <li>Biggest risk: {rows[0].label} ({SEV[rows[0].severity]})</li>}
        </ul>
      </figure>
    </section>
  );
}
