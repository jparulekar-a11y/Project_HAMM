export type WirelessProtocol = "BLE" | "Wi-Fi" | "Gateway";

export type Patient = {
  id: string;
  name: string;
  bed: string;
  deviceName: string;
  protocol: WirelessProtocol;
};

export type VitalsReading = {
  id: string;
  patientId: string;
  heartRate: number;
  systolicBP: number;
  diastolicBP: number;
  oxygenSat: number;
  temperature: number;
  respiration: number;
  recordedAt: string;
  source: "wireless" | "manual";
};

export type WaveformSample = {
  patientId: string;
  ecg: number[];
  spo2: number[];
  resp: number[];
  updatedAt: string;
};

export type SensorLinkStatus = {
  patientId: string;
  connected: boolean;
  deviceName: string;
  protocol: WirelessProtocol;
  signalStrength: number;
  batteryPercent: number;
  lastSeenAt: string | null;
};

export type AlertLevel = "caution" | "critical";

export type ClinicalAlert = {
  id: string;
  patientId: string;
  patientName: string;
  metric: string;
  message: string;
  level: AlertLevel;
  value: number;
  createdAt: string;
  acknowledged: boolean;
};

export type IngestPacket = {
  patientId: string;
  deviceId?: string;
  protocol?: WirelessProtocol;
  signalStrength?: number;
  batteryPercent?: number;
  heartRate: number;
  systolicBP: number;
  diastolicBP: number;
  oxygenSat: number;
  temperature: number;
  respiration: number;
  waveforms?: {
    ecg?: number[];
    spo2?: number[];
    resp?: number[];
  };
  recordedAt?: string;
};

export type ScenarioId = "stable" | "tachycardia" | "hypoxia" | "fever" | "hypertensive";
