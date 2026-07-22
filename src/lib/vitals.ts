import type { AlertLevel } from "./types";

export type VitalMetric =
  | "heartRate"
  | "systolicBP"
  | "diastolicBP"
  | "oxygenSat"
  | "temperature"
  | "respiration";

export type MetricStatus = "normal" | AlertLevel;

export function classifyVital(type: VitalMetric, value: number): MetricStatus {
  switch (type) {
    case "heartRate":
      if (value < 50 || value > 130) return "critical";
      if (value < 60 || value > 100) return "caution";
      return "normal";
    case "systolicBP":
      if (value < 90 || value > 160) return "critical";
      if (value < 100 || value > 140) return "caution";
      return "normal";
    case "diastolicBP":
      if (value < 50 || value > 100) return "critical";
      if (value < 60 || value > 90) return "caution";
      return "normal";
    case "oxygenSat":
      if (value < 90) return "critical";
      if (value < 95) return "caution";
      return "normal";
    case "temperature":
      if (value < 35 || value > 39) return "critical";
      if (value < 36 || value > 37.8) return "caution";
      return "normal";
    case "respiration":
      if (value < 8 || value > 28) return "critical";
      if (value < 12 || value > 20) return "caution";
      return "normal";
  }
}
