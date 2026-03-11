import { NextRequest, NextResponse } from "next/server";
import {
  HOSPITALS,
  federatedAverage,
  computePrivacyBudget,
  type ModelWeights,
  type TrainingMetrics,
} from "@/lib/federated-engine";
import { trainLocal } from "@/lib/data-engine";
import { loadHospitalData } from "@/lib/data-loader";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      round,
      totalRounds,
      globalWeights,
    }: {
      round: number;
      totalRounds: number;
      globalWeights: ModelWeights;
    } = body;

    if (round < 1 || round > totalRounds) {
      return NextResponse.json({ error: "Invalid round number" }, { status: 400 });
    }

    // Phase 1: Each hospital trains locally on its OWN patient data
    const nodeWeights = new Map<string, ModelWeights>();
    const nodeMetrics = new Map<string, TrainingMetrics>();
    const logs: string[] = [];

    logs.push(`[ROUND ${round}/${totalRounds}] Distributing global model to ${HOSPITALS.length} nodes...`);

    HOSPITALS.forEach((hospital, idx) => {
      // Load this hospital's actual patient records
      const patients = loadHospitalData(hospital.id);

      if (patients.length === 0) {
        logs.push(`[${hospital.name}] WARNING: No patient data found — skipping`);
        return;
      }

      // Train logistic regression locally on real data
      const result = trainLocal(patients, globalWeights, round, idx, {
        learningRate: 0.1,
        epochs: 3,
        batchSize: 32,
        dpNoiseScale: 0.01,
      });

      nodeWeights.set(hospital.id, result.weights);
      nodeMetrics.set(hospital.id, result.metrics);

      logs.push(
        `[${hospital.name}] Local training on ${patients.length} patient records | ` +
        `Acc: ${(result.metrics.accuracy * 100).toFixed(1)}% | ` +
        `Loss: ${result.metrics.loss.toFixed(4)} | ` +
        `F1: ${result.metrics.f1.toFixed(3)}`
      );
    });

    // Phase 2: Federated averaging (weighted by patient volume)
    const participatingHospitals = HOSPITALS.filter((h) => nodeWeights.has(h.id));
    const newGlobalWeights = federatedAverage(nodeWeights, participatingHospitals);
    logs.push(
      `[AGGREGATOR] FedAvg complete — ${participatingHospitals.length} nodes, weighted by patient volume`
    );

    // Phase 3: Compute global metrics (weighted average of node metrics)
    const totalPatients = participatingHospitals.reduce((s, h) => s + h.patients, 0);
    const globalMetrics: TrainingMetrics = { accuracy: 0, loss: 0, precision: 0, recall: 0, f1: 0 };

    participatingHospitals.forEach((h) => {
      const m = nodeMetrics.get(h.id);
      if (!m) return;
      const w = h.patients / totalPatients;
      globalMetrics.accuracy += m.accuracy * w;
      globalMetrics.loss += m.loss * w;
      globalMetrics.precision += m.precision * w;
      globalMetrics.recall += m.recall * w;
      globalMetrics.f1 += m.f1 * w;
    });

    const privacy = computePrivacyBudget(round, totalRounds);

    logs.push(
      `[GLOBAL] Accuracy: ${(globalMetrics.accuracy * 100).toFixed(1)}% | ` +
      `Loss: ${globalMetrics.loss.toFixed(4)} | F1: ${globalMetrics.f1.toFixed(3)}`
    );
    logs.push(
      `[PRIVACY] ε used: ${privacy.epsilonUsed.toFixed(1)} / ${privacy.epsilonTotal.toFixed(1)} (${privacy.percentUsed.toFixed(0)}%)`
    );

    // Serialize Maps
    const nodeWeightsObj: Record<string, ModelWeights> = {};
    const nodeMetricsObj: Record<string, TrainingMetrics> = {};
    nodeWeights.forEach((v, k) => (nodeWeightsObj[k] = v));
    nodeMetrics.forEach((v, k) => (nodeMetricsObj[k] = v));

    return NextResponse.json({
      round,
      globalWeights: newGlobalWeights,
      globalMetrics,
      nodeWeights: nodeWeightsObj,
      nodeMetrics: nodeMetricsObj,
      privacy,
      logs,
    });
  } catch (err) {
    console.error("Training error:", err);
    return NextResponse.json(
      { error: "Training round failed", details: String(err) },
      { status: 500 }
    );
  }
}
