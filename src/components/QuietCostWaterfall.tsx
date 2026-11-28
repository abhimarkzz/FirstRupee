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
  price: "#1D4ED8",
  obvious: "#475569",
  quiet: "#B45309",
  naive: "#0F172A",
  true: "#047857",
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
      <text x={leftX} y={y} dy={4} fontSize={12} fontWeight={bold ? 700 : 400} fill="#0F172A" fontFamily="var(--font-body)">
        {row.label}
      </text>
      <text
        x={x - 6}
        y={y}
        dy={4}
        fontSize={12}
        textAnchor="end"
        fill={row.amount < 0 ? "#475569" : "#0F172A"}
        fontFamily="var(--font-num)"
        fontWeight={bold ? 700 : 400}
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
            <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 14, bottom: 4, left: 8 }} barCategoryGap={5}>
              <XAxis type="number" hide domain={["dataMin", "dataMax"]} />
              <YAxis type="category" dataKey="label" width={LABEL_W} axisLine={false} tickLine={false} interval={0} tick={<Tick rows={rows} />} />
              <Tooltip
                cursor={false}
                formatter={(_v, _n, p) => [inr((p.payload as Row).amount), (p.payload as Row).label]}
                separator=": "
                contentStyle={CHART_TOOLTIP_STYLE}
              />
              <Bar dataKey="range" isAnimationActive={false} radius={2}>
                {rows.map((row) => (
                  <Cell key={row.label} fill={row.kind === "true" && row.amount < 0 ? "#BE123C" : COLOR[row.kind]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 px-3 pt-1 pb-3 text-[0.8125rem] text-muted">
          <li><span className="legend-dot" style={{ background: COLOR.obvious }} />Upfront costs</li>
          <li><span className="legend-dot" style={{ background: COLOR.quiet }} />Hidden costs</li>
          <li><span className="legend-dot" style={{ background: COLOR.true }} />Real profit</li>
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
