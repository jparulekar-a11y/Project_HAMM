import type { IngestPacket, ScenarioId, VitalsReading } from "./types";

export type Scenario = {
  id: ScenarioId;
  label: string;
  description: string;
  baseline: Omit<VitalsReading, "id" | "patientId" | "recordedAt" | "source">;
};

export const SCENARIOS: Scenario[] = [
  {
    id: "stable",
    label: "Stable",
    description: "Normal wireless vitals",
    baseline: {
      heartRate: 74,
      systolicBP: 118,
      diastolicBP: 76,
      oxygenSat: 98,
      temperature: 36.7,
      respiration: 16,
    },
  },
  {
    id: "tachycardia",
    label: "Tachycardia",
    description: "Elevated heart rate alert path",
    baseline: {
      heartRate: 128,
      systolicBP: 126,
      diastolicBP: 82,
      oxygenSat: 97,
      temperature: 36.9,
      respiration: 20,
    },
  },
  {
    id: "hypoxia",
    label: "Hypoxia",
    description: "Low SpO₂ critical path",
    baseline: {
      heartRate: 98,
      systolicBP: 122,
      diastolicBP: 78,
      oxygenSat: 88,
      temperature: 37.1,
      respiration: 24,
    },
  },
  {
    id: "fever",
    label: "Fever",
    description: "Temperature caution/critical",
    baseline: {
      heartRate: 104,
      systolicBP: 124,
      diastolicBP: 80,
      oxygenSat: 96,
      temperature: 38.9,
      respiration: 19,
    },
  },
  {
    id: "hypertensive",
    label: "Hypertensive",
    description: "High blood pressure path",
    baseline: {
      heartRate: 88,
      systolicBP: 168,
      diastolicBP: 98,
      oxygenSat: 97,
      temperature: 36.8,
      respiration: 17,
    },
  },
];

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function jitter(base: number, amount: number) {
  return base + (Math.random() * 2 - 1) * amount;
}

function ecgSample(t: number, hr: number): number {
  const period = 60 / Math.max(hr, 40);
  const phase = (t % period) / period;
  if (phase < 0.08) return 0.15 * Math.sin((phase / 0.08) * Math.PI);
  if (phase < 0.12) return -0.2;
  if (phase < 0.16) return 1.4;
  if (phase < 0.2) return -0.35;
  if (phase < 0.35) return 0.25 * Math.sin(((phase - 0.2) / 0.15) * Math.PI);
  return 0.02 * Math.sin(phase * Math.PI * 4);
}

function spo2Sample(t: number, hr: number): number {
  const period = 60 / Math.max(hr, 40);
  const phase = (t % period) / period;
  return 0.55 + 0.35 * Math.sin(phase * Math.PI * 2) + 0.08 * Math.sin(phase * Math.PI * 4);
}

function respSample(t: number, rr: number): number {
  const period = 60 / Math.max(rr, 6);
  const phase = (t % period) / period;
  return 0.5 + 0.45 * Math.sin(phase * Math.PI * 2);
}

export type SimulatorPatientState = {
  patientId: string;
  deviceName: string;
  protocol: "BLE" | "Wi-Fi" | "Gateway";
  scenario: ScenarioId;
  connected: boolean;
  batteryPercent: number;
  signalStrength: number;
  t: number;
  vitals: Scenario["baseline"];
  wave: { ecg: number[]; spo2: number[]; resp: number[] };
};

export function createSimulatorState(
  patientId: string,
  deviceName: string,
  protocol: "BLE" | "Wi-Fi" | "Gateway"
): SimulatorPatientState {
  const scenario = SCENARIOS[0];
  return {
    patientId,
    deviceName,
    protocol,
    scenario: scenario.id,
    connected: true,
    batteryPercent: 78 + Math.floor(Math.random() * 18),
    signalStrength: 80,
    t: Math.random() * 10,
    vitals: { ...scenario.baseline },
    wave: { ecg: [], spo2: [], resp: [] },
  };
}

export function applyScenario(state: SimulatorPatientState, scenarioId: ScenarioId) {
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  state.scenario = scenario.id;
  state.vitals = { ...scenario.baseline };
}

export function tickSimulator(state: SimulatorPatientState): IngestPacket | null {
  if (!state.connected) return null;

  state.t += 0.2;
  const base = SCENARIOS.find((s) => s.id === state.scenario)?.baseline ?? SCENARIOS[0].baseline;

  if (Math.random() < 0.35) {
    state.vitals = {
      heartRate: Math.round(clamp(jitter(base.heartRate, 2.2), 45, 170)),
      systolicBP: Math.round(clamp(jitter(base.systolicBP, 2.4), 85, 190)),
      diastolicBP: Math.round(clamp(jitter(base.diastolicBP, 1.8), 48, 110)),
      oxygenSat: Math.round(clamp(jitter(base.oxygenSat, 0.6), 82, 100)),
      temperature: Number(clamp(jitter(base.temperature, 0.05), 35.2, 40.2).toFixed(1)),
      respiration: Math.round(clamp(jitter(base.respiration, 0.8), 8, 34)),
    };
    state.signalStrength = clamp(
      state.signalStrength + Math.round((Math.random() * 2 - 1) * 4),
      55,
      98
    );
    if (Math.random() < 0.04) {
      state.batteryPercent = clamp(state.batteryPercent - 1, 8, 100);
    }
  }

  const push = (key: keyof SimulatorPatientState["wave"], value: number) => {
    const next = [...state.wave[key], value];
    state.wave[key] = next.length > 120 ? next.slice(next.length - 120) : next;
  };

  for (let i = 0; i < 3; i++) {
    const t = state.t + i * 0.05;
    push("ecg", ecgSample(t, state.vitals.heartRate));
    push("spo2", spo2Sample(t, state.vitals.heartRate));
    push("resp", respSample(t, state.vitals.respiration));
  }

  return {
    patientId: state.patientId,
    deviceId: state.deviceName,
    protocol: state.protocol,
    signalStrength: state.signalStrength,
    batteryPercent: state.batteryPercent,
    ...state.vitals,
    waveforms: {
      ecg: state.wave.ecg.slice(-90),
      spo2: state.wave.spo2.slice(-90),
      resp: state.wave.resp.slice(-90),
    },
    recordedAt: new Date().toISOString(),
  };
}
