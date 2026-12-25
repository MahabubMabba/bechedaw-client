"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatPrice } from "@/lib/utils";

const TOOLTIP_STYLE = {
  background: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  fontSize: 12,
  color: "var(--foreground)",
  boxShadow: "var(--shadow-card)",
};

const TOOLTIP_LABEL_STYLE = { color: "var(--foreground)", fontWeight: 600, marginBottom: 4 };
const AXIS_TICK = { fontSize: 11, fill: "var(--muted-foreground)" };

/** Charts only render after mount so ResponsiveContainer measures a real browser viewport. */
function ChartFrame({ height, children }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <div className="w-full" style={{ height }}>
      {mounted ? (
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      ) : (
        <div className="size-full animate-pulse rounded-[var(--radius)] bg-muted" aria-hidden="true" />
      )}
    </div>
  );
}

function compactCurrency(value) {
  const number = Number(value) || 0;
  if (number >= 1000) return `$${(number / 1000).toFixed(number % 1000 === 0 ? 0 : 1)}k`;
  return `$${number}`;
}

export function RevenueAreaChart({ data, height = 280, label = "Revenue" }) {
  return (
    <ChartFrame height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="bechedawRevenueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.38} />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tick={AXIS_TICK} interval="preserveStartEnd" />
        <YAxis tickLine={false} axisLine={false} width={52} tick={AXIS_TICK} tickFormatter={compactCurrency} />
        <Tooltip
          formatter={(value) => [formatPrice(value), label]}
          labelStyle={TOOLTIP_LABEL_STYLE}
          contentStyle={TOOLTIP_STYLE}
          cursor={{ stroke: "var(--border)" }}
        />
        <Area type="monotone" dataKey="revenue" name={label} stroke="var(--chart-1)" strokeWidth={2.25} fill="url(#bechedawRevenueFill)" activeDot={{ r: 4 }} />
      </AreaChart>
    </ChartFrame>
  );
}

export function TrendBarChart({ data, dataKey = "orders", label = "Orders", color = "var(--chart-1)", height = 260, xKey = "month" }) {
  return (
    <ChartFrame height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={AXIS_TICK} interval="preserveStartEnd" />
        <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} tick={AXIS_TICK} />
        <Tooltip formatter={(value) => [value, label]} labelStyle={TOOLTIP_LABEL_STYLE} contentStyle={TOOLTIP_STYLE} cursor={{ fill: "var(--secondary)", opacity: 0.5 }} />
        <Bar dataKey={dataKey} name={label} fill={color} radius={[6, 6, 0, 0]} maxBarSize={34} />
      </BarChart>
    </ChartFrame>
  );
}

/**
 * Donut chart with an accessible legend. `data` is [{ status, count }].
 * `colors` maps a status to a CSS color; `labels` maps a status to a readable label.
 */
export function StatusDonut({ data, colors = {}, labels = {}, height = 220, emptyLabel = "No data yet" }) {
  const rows = (data || []).filter((item) => item.count > 0);
  const total = rows.reduce((sum, item) => sum + item.count, 0);

  if (!total) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[var(--radius)] border border-dashed border-border px-4 text-center" style={{ height }}>
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      </div>
    );
  }

  const palette = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "#b08968"];
  const colorFor = (status, index) => colors[status] || palette[index % palette.length];

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative shrink-0" style={{ width: height, height }}>
        <ChartFrame height={height}>
          <PieChart>
            <Pie data={rows} dataKey="count" nameKey="status" innerRadius="62%" outerRadius="94%" paddingAngle={2} stroke="none">
              {rows.map((entry, index) => (
                <Cell key={entry.status} fill={colorFor(entry.status, index)} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [value, labels[name] || name]}
              contentStyle={TOOLTIP_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
            />
          </PieChart>
        </ChartFrame>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-semibold text-foreground">{total}</span>
          <span className="text-[11px] text-muted-foreground">total</span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-2">
        {rows.map((entry, index) => (
          <li key={entry.status} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: colorFor(entry.status, index) }} aria-hidden="true" />
              <span className="truncate text-foreground/85">{labels[entry.status] || entry.status}</span>
            </span>
            <span className="shrink-0 font-semibold text-foreground">
              {entry.count}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">{Math.round((entry.count / total) * 100)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const STATUS_COLORS = {
  pending: "var(--chart-5)",
  approved: "var(--chart-1)",
  rejected: "var(--destructive)",
  sold: "var(--chart-4)",
  confirmed: "var(--chart-2)",
  shipped: "var(--chart-4)",
  delivered: "var(--chart-1)",
  cancelled: "var(--chart-3)",
  refunded: "var(--destructive)",
  unpaid: "var(--chart-5)",
  paid: "var(--chart-1)",
  failed: "var(--destructive)",
};
