import { NextResponse } from "next/server";
import { HOSPITALS, FEATURE_NAMES } from "@/lib/federated-engine";
import { getDataSummary } from "@/lib/data-loader";

export async function GET() {
  const dataSummary = getDataSummary();

  return NextResponse.json({
    status: "ready",
    dataMode: "mock-patient-data",
    task: "Diabetes Risk Prediction (Binary Classification)",
    model: "Logistic Regression (Mini-batch SGD)",
    algorithm: "Federated Averaging (FedAvg)",
    privacyMechanism: "Gaussian Differential Privacy (ε=0.1 per round)",
    features: FEATURE_NAMES,
    nodes: HOSPITALS.map((h) => {
      const data = dataSummary.find((d) => d.hospitalId === h.id);
      return {
        id: h.id,
        name: h.name,
        city: h.city,
        patients: data?.totalPatients ?? 0,
        diabeticCount: data?.diabeticCount ?? 0,
        healthyCount: data?.healthyCount ?? 0,
      };
    }),
    totalPatients: dataSummary.reduce((s, d) => s + d.totalPatients, 0),
    compliance: ["HIPAA", "PIPEDA", "GDPR Art. 25"],
  });
}
