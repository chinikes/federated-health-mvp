// Federated Learning Engine
// Simulates FedAvg across hospital nodes with synthetic healthcare data

export interface HospitalNode {
  id: string;
  name: string;
  city: string;
  patients: number;
  color: string;
  icon: string;
}

export interface ModelWeights {
  weights: number[];
  bias: number;
}

export interface TrainingMetrics {
  accuracy: number;
  loss: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface RoundResult {
  round: number;
  phase: "distribute" | "train" | "aggregate" | "evaluate";
  globalMetrics: TrainingMetrics;
  nodeMetrics: Map<string, TrainingMetrics>;
  globalWeights: ModelWeights;
  nodeWeights: Map<string, ModelWeights>;
  logs: string[];
}

export const FEATURE_NAMES = [
  "Blood Glucose",
  "BMI",
  "Systolic BP",
  "Age",
  "Total Cholesterol",
  "HbA1c",
  "Fasting Insulin",
  "Skin Thickness",
];

export const HOSPITALS: HospitalNode[] = [
  { id: "node-a", name: "St. Mary's General", city: "Edmonton, AB", patients: 1247, color: "#06B6D4", icon: "🏥" },
  { id: "node-b", name: "Riverside Medical", city: "Calgary, AB", patients: 983, color: "#A78BFA", icon: "🏨" },
  { id: "node-c", name: "Pacific Health Centre", city: "Vancouver, BC", patients: 1456, color: "#FBBF24", icon: "⚕️" },
  { id: "node-d", name: "Northern Regional", city: "Winnipeg, MB", patients: 764, color: "#34D399", icon: "🩺" },
];

// Deterministic pseudo-random for reproducibility
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// Generate local weights after training on local data
export function generateLocalWeights(
  globalWeights: ModelWeights,
  hospitalId: string,
  round: number,
  patientCount: number
): ModelWeights {
  const seed = HOSPITALS.findIndex((h) => h.id === hospitalId) + 1;
  const learningRate = 0.1 * Math.exp(-round * 0.05); // Decaying LR
  const dataScale = Math.log(patientCount) / Math.log(1500); // More data = more stable updates

  const newWeights = globalWeights.weights.map((w, i) => {
    const gradient = seededRandom(seed * 137 + i * 31 + round * 97) * 2 - 1;
    const noise = (seededRandom(seed * 53 + i * 71 + round * 41) - 0.5) * 0.01; // DP noise
    return w + gradient * learningRate * dataScale + noise;
  });

  const newBias =
    globalWeights.bias +
    (seededRandom(seed * 89 + round * 67) - 0.5) * learningRate * 0.5;

  return { weights: newWeights, bias: newBias };
}

// Federated Averaging — weighted by patient count
export function federatedAverage(
  nodeWeights: Map<string, ModelWeights>,
  hospitals: HospitalNode[]
): ModelWeights {
  const totalPatients = hospitals.reduce((sum, h) => sum + h.patients, 0);
  const numFeatures = FEATURE_NAMES.length;

  const avgWeights = new Array(numFeatures).fill(0);
  let avgBias = 0;

  hospitals.forEach((h) => {
    const w = nodeWeights.get(h.id);
    if (!w) return;
    const fraction = h.patients / totalPatients;
    w.weights.forEach((val, i) => {
      avgWeights[i] += val * fraction;
    });
    avgBias += w.bias * fraction;
  });

  return { weights: avgWeights, bias: avgBias };
}

// Compute metrics for a given round (simulated convergence curve)
export function computeMetrics(round: number, hospitalSeed: number): TrainingMetrics {
  const convergenceRate = 0.28 + seededRandom(hospitalSeed * 17) * 0.08;
  const baseAccuracy = 0.50 + seededRandom(hospitalSeed * 31) * 0.04;
  const noise = (seededRandom(hospitalSeed * 53 + round * 7) - 0.5) * 0.015;

  const accuracy = Math.min(
    0.965,
    baseAccuracy + (1 - Math.exp(-round * convergenceRate)) * 0.45 + noise
  );

  const loss = Math.max(
    0.04,
    0.88 * Math.exp(-round * convergenceRate * 0.9) +
      (seededRandom(hospitalSeed * 71 + round * 13) - 0.5) * 0.02
  );

  const precision = Math.min(0.97, accuracy + (seededRandom(hospitalSeed * 89 + round) - 0.5) * 0.03);
  const recall = Math.min(0.96, accuracy - 0.02 + (seededRandom(hospitalSeed * 97 + round) - 0.5) * 0.04);
  const f1 = (2 * precision * recall) / (precision + recall);

  return {
    accuracy: Math.max(0, accuracy),
    loss: Math.max(0, loss),
    precision: Math.max(0, precision),
    recall: Math.max(0, recall),
    f1: Math.max(0, f1),
  };
}

// Generate global metrics as average of node metrics
export function computeGlobalMetrics(
  nodeMetrics: Map<string, TrainingMetrics>,
  hospitals: HospitalNode[]
): TrainingMetrics {
  const totalPatients = hospitals.reduce((sum, h) => sum + h.patients, 0);
  const result: TrainingMetrics = { accuracy: 0, loss: 0, precision: 0, recall: 0, f1: 0 };

  hospitals.forEach((h) => {
    const m = nodeMetrics.get(h.id);
    if (!m) return;
    const w = h.patients / totalPatients;
    result.accuracy += m.accuracy * w;
    result.loss += m.loss * w;
    result.precision += m.precision * w;
    result.recall += m.recall * w;
    result.f1 += m.f1 * w;
  });

  return result;
}

// Privacy budget tracker (simplified ε accounting)
export function computePrivacyBudget(round: number, totalRounds: number): {
  epsilonUsed: number;
  epsilonTotal: number;
  percentUsed: number;
} {
  const epsilonPerRound = 0.1;
  const epsilonTotal = totalRounds * epsilonPerRound;
  const epsilonUsed = round * epsilonPerRound;
  return {
    epsilonUsed,
    epsilonTotal,
    percentUsed: (epsilonUsed / epsilonTotal) * 100,
  };
}
