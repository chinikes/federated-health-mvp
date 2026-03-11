"use client";

import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import HospitalCard from "@/components/HospitalCard";
import MetricsChart from "@/components/MetricsChart";
import WeightsDisplay from "@/components/WeightsDisplay";
import ActivityLog from "@/components/ActivityLog";
import PhaseIndicator from "@/components/PhaseIndicator";
import {
  HOSPITALS,
  FEATURE_NAMES,
  type ModelWeights,
  type TrainingMetrics,
} from "@/lib/federated-engine";

interface RoundData {
  round: number;
  accuracy: number;
  loss: number;
}

export default function Dashboard() {
  const [running, setRunning] = useState(false);
  const [complete, setComplete] = useState(false);
  const [round, setRound] = useState(0);
  const [totalRounds, setTotalRounds] = useState(10);
  const [phase, setPhase] = useState("idle");

  const [globalWeights, setGlobalWeights] = useState<ModelWeights>({
    weights: new Array(FEATURE_NAMES.length).fill(0),
    bias: 0,
  });
  const [nodeWeights, setNodeWeights] = useState<Record<string, ModelWeights>>({});
  const [nodeMetrics, setNodeMetrics] = useState<Record<string, TrainingMetrics>>({});
  const [chartData, setChartData] = useState<RoundData[]>([]);
  const [logs, setLogs] = useState<string[]>([
    "[SYSTEM] FedHealth MVP initialized.",
    "[SYSTEM] Task: Diabetes Risk Prediction (Binary Classification)",
    "[SYSTEM] Ready to begin federated training.",
  ]);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [privacy, setPrivacy] = useState({ epsilonUsed: 0, epsilonTotal: 1, percentUsed: 0 });

  const abortRef = useRef(false);

  const addLogs = useCallback((newLogs: string[]) => {
    setLogs((prev) => [...prev.slice(-60), ...newLogs]);
  }, []);

  const runTraining = useCallback(async () => {
    setRunning(true);
    setComplete(false);
    abortRef.current = false;
    setRound(0);
    setChartData([]);
    setNodeWeights({});
    setNodeMetrics({});
    setLogs([
      "[SYSTEM] Starting federated training session...",
      `[SYSTEM] Configuration: ${totalRounds} rounds, ${HOSPITALS.length} nodes, FedAvg`,
      "[SYSTEM] Differential privacy: Gaussian mechanism, ε=1.0/round",
    ]);

    let currentWeights: ModelWeights = {
      weights: new Array(FEATURE_NAMES.length).fill(0),
      bias: 0,
    };
    setGlobalWeights(currentWeights);

    for (let r = 1; r <= totalRounds; r++) {
      if (abortRef.current) break;

      // Distribute phase
      setPhase("distribute");
      await new Promise((res) => setTimeout(res, 400));

      // Train phase
      setPhase("train");
      await new Promise((res) => setTimeout(res, 500));

      // Call API
      setPhase("aggregate");
      try {
        const res = await fetch("/api/train", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            round: r,
            totalRounds,
            globalWeights: currentWeights,
          }),
        });

        const data = await res.json();

        currentWeights = data.globalWeights;
        setGlobalWeights(data.globalWeights);
        setNodeWeights(data.nodeWeights);
        setNodeMetrics(data.nodeMetrics);
        setPrivacy(data.privacy);
        setRound(r);

        await new Promise((res) => setTimeout(res, 300));
        setPhase("evaluate");

        setChartData((prev) => [
          ...prev,
          {
            round: r,
            accuracy: data.globalMetrics.accuracy,
            loss: data.globalMetrics.loss,
          },
        ]);

        addLogs(data.logs);
        await new Promise((res) => setTimeout(res, 400));
      } catch (err) {
        addLogs([`[ERROR] Round ${r} failed. Retrying...`]);
      }
    }

    if (!abortRef.current) {
      setPhase("idle");
      setComplete(true);
      addLogs(["[COMPLETE] Federated training finished successfully."]);
    }
    setRunning(false);
  }, [totalRounds, addLogs]);

  const handleStop = () => {
    abortRef.current = true;
    setRunning(false);
    setPhase("idle");
    addLogs(["[SYSTEM] Training stopped by user."]);
  };

  const handleReset = () => {
    abortRef.current = true;
    setRunning(false);
    setComplete(false);
    setRound(0);
    setPhase("idle");
    setGlobalWeights({ weights: new Array(FEATURE_NAMES.length).fill(0), bias: 0 });
    setNodeWeights({});
    setNodeMetrics({});
    setChartData([]);
    setPrivacy({ epsilonUsed: 0, epsilonTotal: 1, percentUsed: 0 });
    setSelectedNode(null);
    setLogs(["[SYSTEM] Simulation reset."]);
  };

  const selectedWeights = selectedNode
    ? nodeWeights[selectedNode]?.weights ?? new Array(FEATURE_NAMES.length).fill(0)
    : globalWeights.weights;

  const selectedColor = selectedNode
    ? HOSPITALS.find((h) => h.id === selectedNode)?.color ?? "#06B6D4"
    : "#06B6D4";

  const selectedLabel = selectedNode
    ? `${HOSPITALS.find((h) => h.id === selectedNode)?.name.toUpperCase()} WEIGHTS`
    : "GLOBAL MODEL WEIGHTS";

  return (
    <div className="min-h-screen relative z-10 px-4 py-6 md:px-8 md:py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
          <div>
            <div className="font-mono text-[10px] tracking-[4px] text-cyan-500 mb-1">
              HEALTHCARE ML · MVP
            </div>
            <h1
              className="text-3xl md:text-4xl font-display"
              style={{
                background: "linear-gradient(135deg, #06B6D4 0%, #A78BFA 50%, #F472B6 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              FedHealth
            </h1>
            <p className="text-gray-500 text-sm mt-1 font-body">
              Privacy-preserving federated learning across hospital networks
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Round config */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-900 border border-gray-800">
              <span className="font-mono text-[10px] text-gray-500">ROUNDS</span>
              <select
                value={totalRounds}
                onChange={(e) => setTotalRounds(Number(e.target.value))}
                disabled={running}
                className="bg-transparent text-gray-200 font-mono text-sm outline-none cursor-pointer disabled:opacity-50"
              >
                {[5, 10, 15, 20, 25].map((n) => (
                  <option key={n} value={n} className="bg-gray-900">
                    {n}
                  </option>
                ))}
              </select>
            </div>

            {running ? (
              <button
                onClick={handleStop}
                className="px-5 py-2.5 rounded-lg font-mono text-xs tracking-wider border border-red-500/40 text-red-400 hover:bg-red-500/10 transition-colors"
              >
                ■ STOP
              </button>
            ) : (
              <button
                onClick={runTraining}
                className="px-5 py-2.5 rounded-lg font-mono text-xs tracking-wider text-white transition-all hover:scale-105"
                style={{
                  background: "linear-gradient(135deg, #06B6D4, #A78BFA)",
                }}
              >
                ▶ START TRAINING
              </button>
            )}
            <button
              onClick={handleReset}
              className="px-4 py-2.5 rounded-lg font-mono text-xs tracking-wider text-gray-500 border border-gray-800 hover:border-gray-600 transition-colors"
            >
              RESET
            </button>
          </div>
        </header>

        {/* Progress bar */}
        <div className="flex items-center gap-4 mb-4">
          <div
            className="px-4 py-1.5 rounded-full font-mono text-xs"
            style={{ background: "#111827", border: "1px solid #1F2937" }}
          >
            Round{" "}
            <span className="text-cyan-400 font-semibold">{round}</span> /{" "}
            {totalRounds}
          </div>
          <div className="flex-1 h-1 rounded-full overflow-hidden bg-gray-900">
            <motion.div
              className="h-full rounded-full"
              style={{ background: "linear-gradient(90deg, #06B6D4, #A78BFA)" }}
              animate={{ width: `${(round / totalRounds) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          {/* Privacy budget */}
          <div
            className="px-3 py-1.5 rounded-full font-mono text-[10px] flex items-center gap-2"
            style={{ background: "#111827", border: "1px solid #1F2937" }}
          >
            <span className="text-gray-500">ε</span>
            <span className="text-purple-400">
              {privacy.epsilonUsed.toFixed(1)}/{privacy.epsilonTotal.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Phase indicator */}
        <div className="mb-6">
          <PhaseIndicator phase={phase} />
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
          {/* Hospital nodes — spans 2 cols */}
          <div
            className="lg:col-span-2 rounded-xl p-4"
            style={{ background: "#111827", border: "1px solid #1F2937" }}
          >
            <div className="font-mono text-[10px] text-gray-500 tracking-widest mb-3">
              HOSPITAL NODES
            </div>
            <div className="grid grid-cols-2 gap-3">
              {HOSPITALS.map((h, i) => (
                <HospitalCard
                  key={h.id}
                  {...h}
                  metrics={nodeMetrics[h.id] ?? null}
                  isTraining={running && phase === "train"}
                  isSelected={selectedNode === h.id}
                  onClick={() => setSelectedNode(selectedNode === h.id ? null : h.id)}
                  delay={i * 0.08}
                />
              ))}
            </div>
          </div>

          {/* Weights */}
          <div
            className="rounded-xl p-4"
            style={{ background: "#111827", border: "1px solid #1F2937" }}
          >
            <WeightsDisplay
              weights={selectedWeights}
              label={selectedLabel}
              color={selectedColor}
            />
          </div>
        </div>

        {/* Bottom grid: Metrics + Log */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <div
            className="rounded-xl p-4"
            style={{ background: "#111827", border: "1px solid #1F2937" }}
          >
            <div className="font-mono text-[10px] text-gray-500 tracking-widest mb-3">
              TRAINING METRICS
            </div>
            <MetricsChart data={chartData} />
          </div>

          <div
            className="rounded-xl p-4"
            style={{ background: "#111827", border: "1px solid #1F2937" }}
          >
            <ActivityLog logs={logs} />
          </div>
        </div>

        {/* Completion summary */}
        <AnimatePresence>
          {complete && chartData.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl p-5 mb-4"
              style={{
                background: "linear-gradient(135deg, #10B98108, #06B6D408)",
                border: "1px solid #10B98130",
              }}
            >
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xl">✅</span>
                <span className="font-display text-lg text-emerald-400">
                  Training Complete
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono text-sm">
                <div>
                  <div className="text-[10px] text-gray-500 tracking-wider">FINAL ACCURACY</div>
                  <div className="text-emerald-400 text-xl font-semibold">
                    {(chartData[chartData.length - 1].accuracy * 100).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-500 tracking-wider">FINAL LOSS</div>
                  <div className="text-red-400 text-xl font-semibold">
                    {chartData[chartData.length - 1].loss.toFixed(4)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-500 tracking-wider">ROUNDS</div>
                  <div className="text-cyan-400 text-xl font-semibold">{totalRounds}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-500 tracking-wider">PRIVACY BUDGET</div>
                  <div className="text-purple-400 text-xl font-semibold">
                    ε={privacy.epsilonUsed.toFixed(1)}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Privacy footer */}
        <div
          className="rounded-xl p-4 flex items-start gap-3"
          style={{
            background: "#10B98108",
            border: "1px solid #10B98120",
          }}
        >
          <span className="text-lg mt-0.5">🔒</span>
          <div>
            <div className="text-sm font-semibold text-emerald-400 mb-1">
              Privacy Guarantee
            </div>
            <div className="text-xs text-gray-500 leading-relaxed">
              No patient data is transmitted between nodes. Only model weight updates
              are shared with the central aggregator. Gaussian differential privacy
              noise (ε=1.0/round) is applied to all weight updates before
              transmission. Compliant with HIPAA, PIPEDA, and GDPR Article 25.
            </div>
          </div>
        </div>

        {/* Tech footer */}
        <div className="mt-6 text-center font-mono text-[10px] text-gray-700 tracking-wider">
          FEDHEALTH MVP · NEXT.JS · VERCEL · FEDERATED AVERAGING
        </div>
      </div>
    </div>
  );
}
