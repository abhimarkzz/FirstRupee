"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SimulationResult } from "@/types/contracts";
import { CHART_TOOLTIP_STYLE, inr } from "./format";

type Kind = "price" | "obvious" | "quiet" | "naive" | "true";
interface Row {
  label: string;
  range: [number, number];
  amount: number;
  kind: Kind;
}

const COLOR: Record<Kind, string> = {
  price: "url(#wfPrice)",
  obvious: "url(#wfObvious)",
  quiet: "url(#wfQuiet)",
  naive: "url(#wfNaive)",
  true: "url(#wfTrue)",
};

const LEGEND_COLOR: Record<"obvious" | "quiet" | "true", string> = {
  obvious: "#9CA3AF",
  quiet: "#FBBF24",
  true: "#34D399",
};

const SHORT: Record<string, string> = {
  raw_material: "Product cost",
  packaging: "Packaging",
  outbound_shipping: "Delivery shipping",
  pg_fee: "Online payment fee",
  shipping_cod_gst: "Delivery GST & COD fee",
  marketplace_fee: "Platform fee + GST",
  rto_loss: "Returned-order loss",
  wastage: "Damaged / spoiled",
  cac: "Ad cost / order",
  ad_gst: "GST on ads (18%)",
  fixed_overhead: "Fixed monthly bills",
  founder_opportunity: "Your time value",
};

function buildRows(r: SimulationResult, price: number): Row[] {
  const rows: Row[] = [{ label: "Selling price", range: [0, price], amount: price, kind: "price" }];
  let run = price;
  const step = (label: string, cost: number, kind: Kind) => {
    rows.push({ label, range: [Math.min(run, run - cost), Math.max(run, run - cost)], amount: -cost, kind });
    run -= cost;
  };
  r.breakdown
    .filter((b) => b.category === "obvious" && b.perUnitINR > 0)
    .forEach((b) => step(SHORT[b.key] ?? b.label, b.perUnitINR, "obvious"));
  rows.push({ label: "Expected profit", range: [Math.min(0, run), Math.max(0, run)], amount: run, kind: "naive" });
  r.breakdown
    .filter((b) => b.category === "quiet" && b.perUnitINR > 0)
    .forEach((b) => step(b.key === "marketplace_fee" ? b.label : (SHORT[b.key] ?? b.label), b.perUnitINR, "quiet"));
  rows.push({
    label: "Real profit",
    range: [Math.min(0, run), Math.max(0, run)],
    amount: run,
    kind: "true",
  });
  return rows;
}

const LABEL_W = 224;

function Tick({ x, y, payload, rows }: { x?: number; y?: number; payload?: { value: string }; rows: Row[] }) {
  const row = rows.find((r) => r.label === payload?.value);
  if (!row || x === undefined || y === undefined) return null;
  const bold = row.kind !== "obvious" && row.kind !== "quiet";
  const leftX = Math.max(4, x - LABEL_W + 4);
  return (
    <g>
      <text x={leftX} y={y} dy={4} fontSize={12} fontWeight={bold ? 600 : 400} fill={bold ? "#F5F7FA" : "#D1D5DB"} fontFamily="var(--font-body)">
        {row.label}
      </text>
      <text
        x={x - 6}
        y={y}
        dy={4}
        fontSize={12}
        textAnchor="end"
        fill={row.amount < 0 ? "#9CA3AF" : "#F5F7FA"}
        fontFamily="var(--font-num)"
        fontWeight={bold ? 600 : 400}
      >
        {inr(row.amount)}
      </text>
    </g>
  );
}

export function QuietCostWaterfall({ result, price }: { result: SimulationResult; price: number }) {
  const rows = buildRows(result, price);
  const height = rows.length * 30 + 30;
  return (
    <section className="sheet min-w-0" aria-labelledby="wf-h">
      <div className="sheet-head">
        <h2 id="wf-h">Where every rupee goes</h2>
        <span className="sheet-note">Exact 2026 India Rate-Card Math</span>
      </div>
      <figure className="m-0 px-2 pt-3 pb-1">
        <figcaption className="sr-only">
          Waterfall from selling price {inr(price)} down to real profit {inr(result.trueMarginPerUnitINR)}.
        </figcaption>
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 360, height }}>
            <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 8 }} barCategoryGap={6}>
              <defs>
                <linearGradient id="wfPrice" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#6366F1" />
                </linearGradient>
                <linearGradient id="wfObvious" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#64748B" />
                  <stop offset="100%" stopColor="#94A3B8" />
                </linearGradient>
                <linearGradient id="wfQuiet" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#FBBF24" />
                </linearGradient>
                <linearGradient id="wfNaive" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4F46E5" />
                  <stop offset="100%" stopColor="#818CF8" />
                </linearGradient>
                <linearGradient id="wfTrue" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
                <linearGradient id="wfLoss" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#F43F5E" />
                  <stop offset="100%" stopColor="#FB7185" />
                </linearGradient>
              </defs>
              <XAxis type="number" hide domain={["dataMin", "dataMax"]} />
              <YAxis type="category" dataKey="label" width={LABEL_W} axisLine={false} tickLine={false} interval={0} tick={<Tick rows={rows} />} />
              <Tooltip
                cursor={false}
                formatter={(_v, _n, p) => [inr((p.payload as Row).amount), (p.payload as Row).label]}
                separator=": "
                contentStyle={CHART_TOOLTIP_STYLE}
              />
              <Bar dataKey="range" isAnimationActive={false} radius={4}>
                {rows.map((row) => (
                  <Cell key={row.label} fill={row.kind === "true" && row.amount < 0 ? "url(#wfLoss)" : COLOR[row.kind]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 px-3 pt-1 pb-3 text-[0.8125rem] text-muted">
          <li><span className="legend-dot" style={{ background: LEGEND_COLOR.obvious }} />Upfront costs</li>
          <li><span className="legend-dot" style={{ background: LEGEND_COLOR.quiet }} />Hidden costs</li>
          <li><span className="legend-dot" style={{ background: LEGEND_COLOR.true }} />Real profit</li>
        </ul>
        {result.cashLockupPerUnitINR > 0 && (
          <p className="m-0 px-3 pb-3 text-xs text-muted">
            Note: <span className="num">{inr(result.cashLockupPerUnitINR)}</span>/order is temporarily held as refundable Amazon TCS/TDS tax credit (not subtracted from profit).
          </p>
        )}
      </figure>
    </section>
  );
}
