"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";

interface MetricsChartProps {
  data: { round: number; accuracy: number; loss: number }[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="font-mono text-xs p-2 rounded-lg border"
      style={{ background: "#1F2937", borderColor: "#374151" }}
    >
      <div className="text-gray-400 mb-1">Round {label}</div>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-gray-300">
            {p.name}: {p.name === "accuracy" ? `${(p.value * 100).toFixed(1)}%` : p.value.toFixed(4)}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function MetricsChart({ data }: MetricsChartProps) {
  if (data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-gray-600 font-mono text-sm">
        Awaiting training data...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Accuracy Chart */}
      <div>
        <div className="font-mono text-[10px] text-gray-500 tracking-widest mb-2">
          GLOBAL ACCURACY
        </div>
        <ResponsiveContainer width="100%" height={130}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="accGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
            <XAxis
              dataKey="round"
              tick={{ fill: "#6B7280", fontSize: 10, fontFamily: "JetBrains Mono" }}
              stroke="#374151"
            />
            <YAxis
              domain={[0.4, 1]}
              tick={{ fill: "#6B7280", fontSize: 10, fontFamily: "JetBrains Mono" }}
              stroke="#374151"
              tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="accuracy"
              stroke="#10B981"
              strokeWidth={2}
              fill="url(#accGrad)"
              dot={{ r: 3, fill: "#10B981", stroke: "#080E1A", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Loss Chart */}
      <div>
        <div className="font-mono text-[10px] text-gray-500 tracking-widest mb-2">
          GLOBAL LOSS
        </div>
        <ResponsiveContainer width="100%" height={130}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="lossGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EF4444" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#EF4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
            <XAxis
              dataKey="round"
              tick={{ fill: "#6B7280", fontSize: 10, fontFamily: "JetBrains Mono" }}
              stroke="#374151"
            />
            <YAxis
              tick={{ fill: "#6B7280", fontSize: 10, fontFamily: "JetBrains Mono" }}
              stroke="#374151"
              tickFormatter={(v: number) => v.toFixed(2)}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="loss"
              stroke="#EF4444"
              strokeWidth={2}
              fill="url(#lossGrad)"
              dot={{ r: 3, fill: "#EF4444", stroke: "#080E1A", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
