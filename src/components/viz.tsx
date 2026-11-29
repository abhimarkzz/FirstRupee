/**
 * Small presentational SVG visualizations for the bento analytics cards.
 * Purely decorative — the underlying numbers are always rendered as text
 * alongside, so each graphic is aria-hidden.
 */
import type { ReactNode } from "react";

interface RadialRingProps {
  /** 0–100 */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  children?: ReactNode;
}

export function RadialRing({
  value,
  size = 72,
  stroke = 8,
  color = "#818cf8",
  trackColor = "rgba(255, 255, 255, 0.1)",
  children,
}: RadialRingProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);
  return (
    <div
      aria-hidden="true"
      style={{ position: "relative", width: size, height: size, flex: "none" }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {children != null && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

interface SemiGaugeProps {
  /** 0–100 */
  value: number;
  width?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
}

export function SemiGauge({
  value,
  width = 132,
  stroke = 11,
  color = "#818cf8",
  trackColor = "rgba(255, 255, 255, 0.1)",
}: SemiGaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const h = width / 2;
  const r = (width - stroke) / 2;
  const cx = width / 2;
  const cy = h;
  // Semicircle arc path from left (180°) to right (0°)
  const arc = (from: number, to: number) => {
    const p = (deg: number) => {
      const rad = (Math.PI * deg) / 180;
      return [cx + r * Math.cos(rad), cy - r * Math.sin(rad)];
    };
    const [x1, y1] = p(from);
    const [x2, y2] = p(to);
    const large = Math.abs(to - from) > 180 ? 1 : 0;
    const sweep = to > from ? 0 : 1;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} ${sweep} ${x2} ${y2}`;
  };
  const endDeg = 180 - (clamped / 100) * 180;
  return (
    <svg
      aria-hidden="true"
      width={width}
      height={h + stroke / 2}
      viewBox={`0 0 ${width} ${h + stroke / 2}`}
      style={{ flex: "none" }}
    >
      <path d={arc(180, 0)} fill="none" stroke={trackColor} strokeWidth={stroke} strokeLinecap="round" />
      <path d={arc(180, endDeg)} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
    </svg>
  );
}

interface SparklineProps {
  points: number[];
  width?: number;
  height?: number;
  color?: string;
  fill?: string;
}

export function Sparkline({
  points,
  width = 96,
  height = 32,
  color = "#818cf8",
  fill = "rgba(129,140,248,0.14)",
}: SparklineProps) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const stepX = width / (points.length - 1);
  const coords = points.map((p, i) => {
    const x = i * stepX;
    const y = height - ((p - min) / span) * (height - 4) - 2;
    return [x, y] as const;
  });
  const line = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;
  return (
    <svg aria-hidden="true" width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ flex: "none" }}>
      <path d={area} fill={fill} stroke="none" />
      <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
