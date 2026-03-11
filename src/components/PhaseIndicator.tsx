"use client";

import { motion } from "framer-motion";

const PHASES = [
  { key: "idle", label: "IDLE", icon: "○" },
  { key: "distribute", label: "DISTRIBUTE", icon: "⟶" },
  { key: "train", label: "LOCAL TRAIN", icon: "⟳" },
  { key: "aggregate", label: "AGGREGATE", icon: "⊕" },
  { key: "evaluate", label: "EVALUATE", icon: "✓" },
];

interface PhaseIndicatorProps {
  phase: string;
}

export default function PhaseIndicator({ phase }: PhaseIndicatorProps) {
  const activeIdx = PHASES.findIndex((p) => p.key === phase);

  return (
    <div className="flex gap-1">
      {PHASES.map((p, i) => {
        const isActive = p.key === phase;
        const isPast = activeIdx > i;

        return (
          <motion.div
            key={p.key}
            className="flex-1 text-center rounded-lg py-2 px-1"
            style={{
              background: isActive ? "#06B6D415" : isPast ? "#10B98108" : "#111827",
              border: `1px solid ${isActive ? "#06B6D4" : isPast ? "#10B98130" : "#1F2937"}`,
            }}
            animate={{
              scale: isActive ? 1.02 : 1,
            }}
            transition={{ duration: 0.2 }}
          >
            <div className="text-sm mb-0.5">{p.icon}</div>
            <div
              className="font-mono text-[8px] tracking-widest"
              style={{
                color: isActive ? "#06B6D4" : isPast ? "#10B981" : "#4B5563",
              }}
            >
              {p.label}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
