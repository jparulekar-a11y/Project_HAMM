"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  applyScenario,
  createSimulatorState,
  tickSimulator,
  type SimulatorPatientState,
} from "@/lib/sensor-simulator";
import type {
  ClinicalAlert,
  Patient,
  ScenarioId,
  SensorLinkStatus,
  VitalsReading,
  WaveformSample,
} from "@/lib/types";

export type PatientCard = Patient & {
  latest: VitalsReading | null;
  link: SensorLinkStatus;
  openAlertCount: number;
};

type MonitorSnapshot = {
  patient: PatientCard | null;
  readings: VitalsReading[];
  waveforms: WaveformSample;
  link: SensorLinkStatus | null;
  alerts: ClinicalAlert[];
};

type MonitorContextValue = {
  patients: PatientCard[];
  selectedPatientId: string | null;
  setSelectedPatientId: (id: string) => void;
  snapshot: MonitorSnapshot | null;
  wallAlerts: ClinicalAlert[];
  streaming: boolean;
  setStreaming: (on: boolean) => void;
  scenario: ScenarioId;
  setScenario: (id: ScenarioId) => void;
  acknowledgeAlert: (id: string) => Promise<void>;
  toggleLink: () => Promise<void>;
};

const MonitorContext = createContext<MonitorContextValue | null>(null);

async function postIngest(packet: ReturnType<typeof tickSimulator>) {
  if (!packet) return;
  await fetch("/api/ingest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(packet),
  });
}

export function MonitorProvider({ children }: { children: ReactNode }) {
  const [patients, setPatients] = useState<PatientCard[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<MonitorSnapshot | null>(null);
  const [wallAlerts, setWallAlerts] = useState<ClinicalAlert[]>([]);
  const [streaming, setStreaming] = useState(true);
  const [scenario, setScenarioState] = useState<ScenarioId>("stable");
  const sims = useRef<Map<string, SimulatorPatientState>>(new Map());

  const refreshPatients = useCallback(async () => {
    const res = await fetch("/api/patients?view=wall");
    if (!res.ok) return;
    const data = await res.json();
    setPatients(data.patients);
    setWallAlerts(data.alerts);
    setSelectedPatientId((prev) => prev ?? data.patients[0]?.id ?? null);
  }, []);

  const refreshSnapshot = useCallback(async (patientId: string) => {
    const res = await fetch(`/api/patients/${patientId}`);
    if (!res.ok) return;
    const data = (await res.json()) as MonitorSnapshot;
    setSnapshot(data);
  }, []);

  useEffect(() => {
    void refreshPatients();
  }, [refreshPatients]);

  useEffect(() => {
    if (!selectedPatientId) return;
    void refreshSnapshot(selectedPatientId);
  }, [selectedPatientId, refreshSnapshot]);

  useEffect(() => {
    if (!patients.length) return;
    for (const patient of patients) {
      if (!sims.current.has(patient.id)) {
        sims.current.set(
          patient.id,
          createSimulatorState(patient.id, patient.deviceName, patient.protocol)
        );
      }
    }
  }, [patients]);

  const setScenario = useCallback(
    (id: ScenarioId) => {
      setScenarioState(id);
      if (!selectedPatientId) return;
      const state = sims.current.get(selectedPatientId);
      if (state) applyScenario(state, id);
    },
    [selectedPatientId]
  );

  useEffect(() => {
    if (!streaming) return;

    const id = setInterval(() => {
      void (async () => {
        const packets = [];
        for (const state of sims.current.values()) {
          if (state.patientId === selectedPatientId) {
            state.scenario = scenario;
          }
          packets.push(tickSimulator(state));
        }
        await Promise.all(packets.map((packet) => postIngest(packet)));
        await refreshPatients();
        if (selectedPatientId) await refreshSnapshot(selectedPatientId);
      })();
    }, 900);

    return () => clearInterval(id);
  }, [streaming, selectedPatientId, scenario, refreshPatients, refreshSnapshot]);

  const acknowledgeAlert = useCallback(
    async (alertId: string) => {
      await fetch("/api/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: alertId }),
      });
      await refreshPatients();
      if (selectedPatientId) await refreshSnapshot(selectedPatientId);
    },
    [refreshPatients, refreshSnapshot, selectedPatientId]
  );

  const toggleLink = useCallback(async () => {
    if (!selectedPatientId) return;
    const state = sims.current.get(selectedPatientId);
    const next = !(snapshot?.link?.connected ?? false);
    if (state) state.connected = next;
    await fetch(`/api/patients/${selectedPatientId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ connected: next }),
    });
    await refreshSnapshot(selectedPatientId);
    await refreshPatients();
  }, [selectedPatientId, snapshot?.link?.connected, refreshSnapshot, refreshPatients]);

  const value = useMemo(
    () => ({
      patients,
      selectedPatientId,
      setSelectedPatientId,
      snapshot,
      wallAlerts,
      streaming,
      setStreaming,
      scenario,
      setScenario,
      acknowledgeAlert,
      toggleLink,
    }),
    [
      patients,
      selectedPatientId,
      snapshot,
      wallAlerts,
      streaming,
      scenario,
      setScenario,
      acknowledgeAlert,
      toggleLink,
    ]
  );

  return <MonitorContext.Provider value={value}>{children}</MonitorContext.Provider>;
}

export function useMonitor() {
  const ctx = useContext(MonitorContext);
  if (!ctx) throw new Error("useMonitor must be used within MonitorProvider");
  return ctx;
}

export function useViewportWidth() {
  const [width, setWidth] = useState(1280);

  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return width;
}
