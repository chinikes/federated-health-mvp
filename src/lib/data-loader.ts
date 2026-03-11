// Hospital Data Loader
// Reads patient JSON files and caches them in memory for the API

import { readFileSync } from "fs";
import { join } from "path";
import type { HospitalDataFile, PatientRecord } from "./data-engine";

// In-memory cache (persists across requests in the same serverless instance)
const dataCache = new Map<string, PatientRecord[]>();

const HOSPITAL_IDS = ["node-a", "node-b", "node-c", "node-d"];

/**
 * Load patient records for a given hospital.
 * Uses process.cwd() which points to the project root on Vercel.
 */
export function loadHospitalData(hospitalId: string): PatientRecord[] {
  if (dataCache.has(hospitalId)) {
    return dataCache.get(hospitalId)!;
  }

  const filePath = join(process.cwd(), "src", "data", `${hospitalId}_patients.json`);

  try {
    const raw = readFileSync(filePath, "utf-8");
    const parsed: HospitalDataFile = JSON.parse(raw);
    dataCache.set(hospitalId, parsed.patients);
    return parsed.patients;
  } catch (err) {
    console.error(`Failed to load data for ${hospitalId}:`, err);
    return [];
  }
}

/**
 * Load all hospitals' data at once.
 */
export function loadAllHospitalData(): Map<string, PatientRecord[]> {
  const allData = new Map<string, PatientRecord[]>();
  for (const id of HOSPITAL_IDS) {
    allData.set(id, loadHospitalData(id));
  }
  return allData;
}

/**
 * Get a summary of loaded data (for /api/status).
 */
export function getDataSummary(): {
  hospitalId: string;
  totalPatients: number;
  diabeticCount: number;
  healthyCount: number;
}[] {
  return HOSPITAL_IDS.map((id) => {
    const patients = loadHospitalData(id);
    const diabeticCount = patients.filter((p) => p.diabetes_diagnosis === 1).length;
    return {
      hospitalId: id,
      totalPatients: patients.length,
      diabeticCount,
      healthyCount: patients.length - diabeticCount,
    };
  });
}
