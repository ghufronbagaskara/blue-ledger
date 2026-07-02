"use client";

/* Recharts wrappers themed to the Ocean Ink + Gold tokens. One place to keep
   axis/grid/tooltip styling consistent so pages just pass data. */

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const CYAN = "#38bdf8";
const GOLD = "#d4af37";
const GRID = "#1e293b";
const MUTED = "#94a3b8";

type Point = Record<string, number | string>;

function tip(unit = "") {
  return {
    cursor: { stroke: "#334155", strokeWidth: 1 },
    contentStyle: {
      background: "#0d1622",
      border: "1px solid #2a3542",
      borderRadius: 12,
      fontSize: 12,
      color: "#f8fafc",
    },
    labelStyle: { color: MUTED },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    formatter: ((v: number) => [`${v.toLocaleString("id-ID")}${unit ? ` ${unit}` : ""}`]) as any,
  };
}

export function AreaTrend({
  data,
  x,
  y,
  color = CYAN,
  height = 240,
  unit = "",
  yTickFormatter,
}: {
  data: Point[];
  x: string;
  y: string;
  color?: string;
  height?: number;
  unit?: string;
  yTickFormatter?: (v: number) => string;
}) {
  const id = `grad-${y}-${color.replace("#", "")}`;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey={x} stroke={MUTED} fontSize={11} tickLine={false} axisLine={false} />
        <YAxis
          stroke={MUTED}
          fontSize={11}
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={yTickFormatter}
        />
        <Tooltip {...tip(unit)} />
        <Area type="monotone" dataKey={y} stroke={color} strokeWidth={2} fill={`url(#${id})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function Bars({
  data,
  x,
  y,
  color = GOLD,
  height = 240,
  unit = "",
}: {
  data: Point[];
  x: string;
  y: string;
  color?: string;
  height?: number;
  unit?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey={x} stroke={MUTED} fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke={MUTED} fontSize={11} tickLine={false} axisLine={false} width={44} />
        <Tooltip {...tip(unit)} cursor={{ fill: "rgba(148,163,184,0.06)" }} />
        <Bar dataKey={y} fill={color} radius={[4, 4, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Tiny axis-less line for inline trends (KPI cards, MRV studio). */
export function Sparkline({
  data,
  y,
  color = CYAN,
  height = 48,
}: {
  data: Point[];
  y: string;
  color?: string;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 4 }}>
        <Line type="monotone" dataKey={y} stroke={color} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
