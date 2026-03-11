import { NextRequest, NextResponse } from "next/server";
import {
  HOSPITALS,
  generateLocalWeights,
  federatedAverage,
  computeMetrics,
  computeGlobalMetrics,
  computePrivacyBudget,
  type ModelWeights,
  type TrainingMetrics,
} from "@/lib/federated-engine";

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

    // Phase 1: Each hospital trains locally
    const nodeWeights = new Map<string, ModelWeights>();
    const nodeMetrics = new Map<string, TrainingMetrics>();
    const logs: string[] = [];

    logs.push(`[ROUND ${round}/${totalRounds}] Distributing global model to ${HOSPITALS.length} nodes...`);

    HOSPITALS.forEach((hospital, idx) => {
      // Local training
      const localW = generateLocalWeights(globalWeights, hospital.id, round, hospital.patients);
      nodeWeights.set(hospital.id, localW);

      // Compute local metrics
      const metrics = computeMetrics(round, idx + 1);
      nodeMetrics.set(hospital.id, metrics);

      logs.push(
        `[${hospital.name}] Local training complete — ${hospital.patients} records | Acc: ${(metrics.accuracy * 100).toFixed(1)}%`
      );
    });

    // Phase 2: Federated averaging
    const newGlobalWeights = federatedAverage(nodeWeights, HOSPITALS);
    logs.push(`[AGGREGATOR] FedAvg complete — weighted by patient volume`);

    // Phase 3: Evaluate global model
    const globalMetrics = computeGlobalMetrics(nodeMetrics, HOSPITALS);
    const privacy = computePrivacyBudget(round, totalRounds);

    logs.push(
      `[GLOBAL] Accuracy: ${(globalMetrics.accuracy * 100).toFixed(1)}% | Loss: ${globalMetrics.loss.toFixed(4)} | F1: ${globalMetrics.f1.toFixed(3)}`
    );
    logs.push(
      `[PRIVACY] ε used: ${privacy.epsilonUsed.toFixed(1)} / ${privacy.epsilonTotal.toFixed(1)} (${privacy.percentUsed.toFixed(0)}%)`
    );

    // Serialize Maps to plain objects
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
    return NextResponse.json({ error: "Training round failed" }, { status: 500 });
  }
}
