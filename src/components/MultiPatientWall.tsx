"use client";

import type { PatientCard } from "@/lib/monitor-context";
import { classifyVital } from "@/lib/vitals";

type Props = {
  patients: PatientCard[];
  onSelect: (id: string) => void;
};

export function MultiPatientWall({ patients, onSelect }: Props) {
  return (
    <section className="wall-grid">
      {patients.map((patient) => {
        const latest = patient.latest;
        const spo2Level = latest ? classifyVital("oxygenSat", latest.oxygenSat) : "normal";
        const hrLevel = latest ? classifyVital("heartRate", latest.heartRate) : "normal";
        const hot = spo2Level !== "normal" || hrLevel !== "normal" || patient.openAlertCount > 0;

        return (
          <button
            key={patient.id}
            type="button"
            className={hot ? "wall-card alerted" : "wall-card"}
            onClick={() => onSelect(patient.id)}
          >
            <header>
              <strong>{patient.name}</strong>
              <span>{patient.bed}</span>
            </header>
            <p className="wall-link">
              {patient.link.connected
                ? `${patient.deviceName} · ${patient.link.protocol} · ${patient.link.signalStrength}%`
                : "No wireless link"}
            </p>
            {latest ? (
              <div className="wall-vitals">
                <span style={{ color: "var(--vital-hr)" }}>{latest.heartRate} bpm</span>
                <span style={{ color: "var(--vital-spo2)" }}>{latest.oxygenSat}%</span>
                <span style={{ color: "var(--vital-bp)" }}>
                  {latest.systolicBP}/{latest.diastolicBP}
                </span>
                <span style={{ color: "var(--vital-temp)" }}>{latest.temperature.toFixed(1)}°C</span>
              </div>
            ) : (
              <p className="wall-empty">Waiting for wireless packets…</p>
            )}
          </button>
        );
      })}
    </section>
  );
}
