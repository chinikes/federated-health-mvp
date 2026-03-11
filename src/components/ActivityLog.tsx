"use client";

import { useRef, useEffect } from "react";

interface ActivityLogProps {
  logs: string[];
}

function getLogColor(log: string): string {
  if (log.includes("[COMPLETE]")) return "#10B981";
  if (log.includes("[GLOBAL]")) return "#F472B6";
  if (log.includes("[AGGREGATOR]")) return "#FBBF24";
  if (log.includes("[PRIVACY]")) return "#A78BFA";
  if (log.includes("[ROUND")) return "#06B6D4";
  if (log.includes("[SYSTEM]")) return "#6B7280";
  // Hospital names
  if (log.includes("St. Mary")) return "#06B6D4";
  if (log.includes("Riverside")) return "#A78BFA";
  if (log.includes("Pacific")) return "#FBBF24";
  if (log.includes("Northern")) return "#34D399";
  return "#4B5563";
}

export default function ActivityLog({ logs }: ActivityLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div>
      <div className="font-mono text-[10px] text-gray-500 tracking-widest mb-3">ACTIVITY LOG</div>
      <div
        ref={scrollRef}
        className="rounded-lg p-3 font-mono text-[11px] leading-relaxed overflow-y-auto"
        style={{
          background: "#080E1A",
          maxHeight: 310,
          border: "1px solid #1F2937",
        }}
      >
        {logs.map((log, i) => (
          <div
            key={i}
            className="animate-slide-up"
            style={{
              color: getLogColor(log),
              marginBottom: 2,
            }}
          >
            {log}
          </div>
        ))}
        {logs.length === 0 && (
          <div className="text-gray-700 italic">Waiting for training to begin...</div>
        )}
      </div>
    </div>
  );
}
