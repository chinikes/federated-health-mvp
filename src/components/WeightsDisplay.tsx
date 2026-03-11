"use client";

import { motion } from "framer-motion";
import { FEATURE_NAMES } from "@/lib/federated-engine";

interface WeightsDisplayProps {
  weights: number[];
  label: string;
  color: string;
}

export default function WeightsDisplay({ weights, label, color }: WeightsDisplayProps) {
  const maxW = Math.max(...weights.map(Math.abs), 0.01);

  return (
    <div>
      <div className="font-mono text-[10px] text-gray-500 tracking-widest mb-3">{label}</div>
      <div className="space-y-1.5">
        {FEATURE_NAMES.map((feature, i) => {
          const val = weights[i] ?? 0;
          const pct = (Math.abs(val) / maxW) * 100;
          const isNeg = val < 0;

          return (
            <div key={feature} className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-gray-500 w-24 text-right shrink-0">
                {feature}
              </span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: `${color}15` }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    background: isNeg
                      ? `linear-gradient(90deg, ${color}40, ${color}80)`
                      : `linear-gradient(90deg, ${color}80, ${color})`,
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, pct)}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              </div>
              <span className="font-mono text-[10px] text-gray-600 w-12 text-right">
                {val.toFixed(3)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
