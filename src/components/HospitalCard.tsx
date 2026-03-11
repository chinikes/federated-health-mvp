"use client";

import { motion } from "framer-motion";
import type { TrainingMetrics } from "@/lib/federated-engine";

interface HospitalCardProps {
  name: string;
  city: string;
  patients: number;
  color: string;
  icon: string;
  metrics: TrainingMetrics | null;
  isTraining: boolean;
  isSelected: boolean;
  onClick: () => void;
  delay?: number;
}

export default function HospitalCard({
  name,
  city,
  patients,
  color,
  icon,
  metrics,
  isTraining,
  isSelected,
  onClick,
  delay = 0,
}: HospitalCardProps) {
  const accuracy = metrics?.accuracy ?? 0;
  const accPercent = (accuracy * 100).toFixed(1);
  const accColor = accuracy > 0.85 ? "#10B981" : accuracy > 0.7 ? "#FBBF24" : "#EF4444";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      onClick={onClick}
      className="relative cursor-pointer group"
      style={{
        background: isSelected ? `${color}08` : "var(--color-surface)",
        border: `1px solid ${isSelected ? color : "var(--color-border)"}`,
        borderRadius: 12,
        padding: 16,
        transition: "all 0.3s ease",
      }}
    >
      {/* Training pulse */}
      {isTraining && (
        <div className="absolute top-3 right-3">
          <span
            className="block w-2 h-2 rounded-full animate-pulse"
            style={{ background: color, boxShadow: `0 0 8px ${color}` }}
          />
        </div>
      )}

      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">{icon}</span>
        <div>
          <div className="font-semibold text-sm" style={{ color }}>
            {name}
          </div>
          <div className="text-xs text-gray-500 font-mono">{city}</div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
        <span>{patients.toLocaleString()} patients</span>
        <span className="font-mono font-semibold text-sm" style={{ color: accColor }}>
          {accPercent}%
        </span>
      </div>

      {/* Accuracy bar */}
      <div className="h-1 rounded-full overflow-hidden" style={{ background: `${color}20` }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${accuracy * 100}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>

      {/* Expanded metrics */}
      {isSelected && metrics && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="mt-3 pt-3 border-t font-mono text-xs space-y-1"
          style={{ borderColor: `${color}30` }}
        >
          <div className="flex justify-between">
            <span className="text-gray-500">Precision</span>
            <span className="text-gray-300">{(metrics.precision * 100).toFixed(1)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Recall</span>
            <span className="text-gray-300">{(metrics.recall * 100).toFixed(1)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">F1 Score</span>
            <span className="text-gray-300">{metrics.f1.toFixed(3)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Loss</span>
            <span className="text-gray-300">{metrics.loss.toFixed(4)}</span>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
