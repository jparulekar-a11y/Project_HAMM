"use client";

import type { PatientCard } from "@/lib/monitor-context";

type Props = {
  patients: PatientCard[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function PatientRail({ patients, selectedId, onSelect }: Props) {
  return (
    <aside className="patient-rail">
      <h2>Wireless patients</h2>
      <ul>
        {patients.map((patient) => {
          const active = patient.id === selectedId;
          return (
            <li key={patient.id}>
              <button
                type="button"
                className={active ? "patient-chip active" : "patient-chip"}
                onClick={() => onSelect(patient.id)}
              >
                <span className="patient-name">{patient.name}</span>
                <span className="patient-meta">
                  {patient.bed} · {patient.link.connected ? "linked" : "offline"}
                  {patient.openAlertCount > 0 ? ` · ${patient.openAlertCount} alert` : ""}
                </span>
                {patient.latest && (
                  <span className="patient-vitals">
                    HR {patient.latest.heartRate} · SpO₂ {patient.latest.oxygenSat}%
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
