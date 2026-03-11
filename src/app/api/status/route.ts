import { NextResponse } from "next/server";
import { HOSPITALS, FEATURE_NAMES } from "@/lib/federated-engine";

export async function GET() {
  return NextResponse.json({
    status: "ready",
    task: "Diabetes Risk Prediction (Binary Classification)",
    algorithm: "Federated Averaging (FedAvg)",
    privacyMechanism: "Gaussian Differential Privacy (ε=1.0 per round)",
    features: FEATURE_NAMES,
    nodes: HOSPITALS.map((h) => ({
      id: h.id,
      name: h.name,
      city: h.city,
      patients: h.patients,
    })),
    totalPatients: HOSPITALS.reduce((s, h) => s + h.patients, 0),
    compliance: ["HIPAA", "PIPEDA", "GDPR Art. 25"],
  });
}
