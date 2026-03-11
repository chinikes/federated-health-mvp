// Data-Driven Federated Learning Engine
// Trains logistic regression on actual patient records using mini-batch SGD
// Replaces the formula-based simulation with real gradient computation

import type { ModelWeights, TrainingMetrics } from "./federated-engine";

// ─── Patient Data Types ────────────────────────────────────────────────

export interface PatientRecord {
  patient_id: string;
  encounter_id: string;
  hospital_id: string;
  hospital_name: string;
  admission_date: string;
  department: string;
  age: number;
  sex: string;
  ethnicity: string;
  blood_glucose_mg_dl: number;
  hba1c_percent: number;
  bmi: number;
  systolic_bp_mmhg: number;
  diastolic_bp_mmhg: number;
  total_cholesterol_mg_dl: number;
  hdl_mg_dl: number;
  ldl_mg_dl: number;
  triglycerides_mg_dl: number;
  fasting_insulin_uU_ml: number;
  skin_thickness_mm: number;
  diabetes_pedigree_function: number;
  pregnancies: number;
  diabetes_diagnosis: number;
}

export interface HospitalDataFile {
  hospital: {
    id: string;
    name: string;
    city: string;
    total_patients: number;
    diabetic_count: number;
  };
  patients: PatientRecord[];
}

// ─── Feature Extraction ────────────────────────────────────────────────

// The 8 clinical features used for training (matches FEATURE_NAMES in federated-engine.ts)
export const FEATURE_KEYS: (keyof PatientRecord)[] = [
  "blood_glucose_mg_dl",
  "bmi",
  "systolic_bp_mmhg",
  "age",
  "total_cholesterol_mg_dl",
  "hba1c_percent",
  "fasting_insulin_uU_ml",
  "skin_thickness_mm",
];

// Normalization ranges (approximate min/max from realistic clinical values)
const FEATURE_RANGES: Record<string, { min: number; max: number }> = {
  blood_glucose_mg_dl: { min: 50, max: 400 },
  bmi: { min: 15, max: 55 },
  systolic_bp_mmhg: { min: 80, max: 220 },
  age: { min: 18, max: 95 },
  total_cholesterol_mg_dl: { min: 100, max: 400 },
  hba1c_percent: { min: 3, max: 15 },
  fasting_insulin_uU_ml: { min: 1, max: 80 },
  skin_thickness_mm: { min: 5, max: 60 },
};

// Normalize a feature value to [0, 1]
function normalize(value: number, key: string): number {
  const range = FEATURE_RANGES[key];
  if (!range) return value;
  return Math.max(0, Math.min(1, (value - range.min) / (range.max - range.min)));
}

// Extract normalized feature vector from a patient record
export function extractFeatures(patient: PatientRecord): number[] {
  return FEATURE_KEYS.map((key) => normalize(patient[key] as number, key as string));
}

// ─── Logistic Regression Primitives ────────────────────────────────────

function sigmoid(z: number): number {
  if (z > 500) return 1;
  if (z < -500) return 0;
  return 1 / (1 + Math.exp(-z));
}

// Forward pass: compute prediction
function predict(features: number[], weights: number[], bias: number): number {
  let z = bias;
  for (let i = 0; i < features.length; i++) {
    z += features[i] * weights[i];
  }
  return sigmoid(z);
}

// Binary cross-entropy loss for a single sample
function binaryCrossEntropy(yTrue: number, yPred: number): number {
  const eps = 1e-7;
  const p = Math.max(eps, Math.min(1 - eps, yPred));
  return -(yTrue * Math.log(p) + (1 - yTrue) * Math.log(1 - p));
}

// ─── Local Training (runs at each hospital node) ──────────────────────

export interface LocalTrainingConfig {
  learningRate: number;
  epochs: number;       // local epochs per round
  batchSize: number;
  dpNoiseScale: number; // Gaussian noise σ for differential privacy
}

const DEFAULT_CONFIG: LocalTrainingConfig = {
  learningRate: 0.1,
  epochs: 3,
  batchSize: 32,
  dpNoiseScale: 0.01,
};

// Shuffle array in place (Fisher-Yates) with seeded randomness
function shuffleArray<T>(arr: T[], seed: number): T[] {
  const result = [...arr];
  let s = seed;
  for (let i = result.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) & 0x7fffffff;
    const j = s % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Train logistic regression locally on a hospital's patient data.
 * Returns updated weights and training metrics.
 */
export function trainLocal(
  patients: PatientRecord[],
  globalWeights: ModelWeights,
  round: number,
  hospitalIndex: number,
  config: Partial<LocalTrainingConfig> = {}
): { weights: ModelWeights; metrics: TrainingMetrics } {
  const cfg = { ...DEFAULT_CONFIG, ...config };

  // Decay learning rate over rounds
  const lr = cfg.learningRate * Math.exp(-round * 0.04);

  // Initialize from global weights
  const weights = [...globalWeights.weights];
  let bias = globalWeights.bias;

  // Extract all features and labels
  const dataset = patients.map((p) => ({
    features: extractFeatures(p),
    label: p.diabetes_diagnosis,
  }));

  // Train for multiple local epochs
  for (let epoch = 0; epoch < cfg.epochs; epoch++) {
    const shuffled = shuffleArray(dataset, round * 1000 + epoch * 100 + hospitalIndex);

    // Mini-batch SGD
    for (let batchStart = 0; batchStart < shuffled.length; batchStart += cfg.batchSize) {
      const batch = shuffled.slice(batchStart, batchStart + cfg.batchSize);
      const gradW = new Array(weights.length).fill(0);
      let gradB = 0;

      for (const sample of batch) {
        const pred = predict(sample.features, weights, bias);
        const error = pred - sample.label;

        for (let i = 0; i < weights.length; i++) {
          gradW[i] += error * sample.features[i];
        }
        gradB += error;
      }

      // Average gradients and update
      const batchLen = batch.length;
      for (let i = 0; i < weights.length; i++) {
        gradW[i] /= batchLen;
        // Add DP noise
        const noise = gaussianNoise(cfg.dpNoiseScale, round * 137 + i * 31 + hospitalIndex * 71);
        weights[i] -= lr * (gradW[i] + noise);
      }
      bias -= lr * (gradB / batchLen);
    }
  }

  // ─── Evaluate on full dataset ──────────────────────────────────
  let totalLoss = 0;
  let correct = 0;
  let tp = 0, fp = 0, fn = 0;

  for (const sample of dataset) {
    const pred = predict(sample.features, weights, bias);
    totalLoss += binaryCrossEntropy(sample.label, pred);

    const predicted = pred >= 0.5 ? 1 : 0;
    if (predicted === sample.label) correct++;
    if (predicted === 1 && sample.label === 1) tp++;
    if (predicted === 1 && sample.label === 0) fp++;
    if (predicted === 0 && sample.label === 1) fn++;
  }

  const accuracy = correct / dataset.length;
  const loss = totalLoss / dataset.length;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    weights: { weights, bias },
    metrics: { accuracy, loss, precision, recall, f1 },
  };
}

// Simple deterministic Gaussian-ish noise using Box-Muller with seeded RNG
function gaussianNoise(scale: number, seed: number): number {
  const u1 = ((seed * 1664525 + 1013904223) & 0x7fffffff) / 0x7fffffff;
  const u2 = ((seed * 22695477 + 1) & 0x7fffffff) / 0x7fffffff;
  const z = Math.sqrt(-2 * Math.log(Math.max(u1, 1e-10))) * Math.cos(2 * Math.PI * u2);
  return z * scale;
}
