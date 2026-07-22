"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertPanel } from "@/components/AlertPanel";
import { MultiPatientWall } from "@/components/MultiPatientWall";
import { PatientRail } from "@/components/PatientRail";
import { ResolutionControls } from "@/components/ResolutionControls";
import { SensorStatus } from "@/components/SensorStatus";
import { SimulatorPanel } from "@/components/SimulatorPanel";
import { VitalTile } from "@/components/VitalTile";
import { Waveform } from "@/components/Waveform";
import { useMonitor, useViewportWidth } from "@/lib/monitor-context";
import { resolveProfile, type ResolutionMode } from "@/lib/resolution";

export function MonitorDisplay() {
  const {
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
  } = useMonitor();

  const width = useViewportWidth();
  const [mode, setMode] = useState<ResolutionMode>("auto");
  const profile = useMemo(() => resolveProfile(mode, width), [mode, width]);

  const vitals = snapshot?.readings[0] ?? null;
  const waveforms = snapshot?.waveforms;
  const link = snapshot?.link;
  const patient = snapshot?.patient;
  const patientAlerts = snapshot?.alerts ?? [];

  const time = vitals
    ? new Date(vitals.recordedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "—";

  const showWall = profile.id === "wall";

  return (
    <div className={`monitor-shell density-${profile.id}`}>
      <header className="monitor-top">
        <div className="brand-block">
          <Link href="/" className="brand-mark">
            Project_HAMM
          </Link>
          <p className="patient-line">
            {patient
              ? `${patient.name} · ${patient.bed} · wireless bedside software · ${time}`
              : "Select a patient to open the software monitor"}
          </p>
        </div>
        <ResolutionControls
          mode={mode}
          onChange={setMode}
          activeLabel={`${profile.label} · ${profile.hint}`}
        />
      </header>

      <SimulatorPanel
        scenario={scenario}
        onScenario={setScenario}
        streaming={streaming}
        onStreaming={setStreaming}
      />

      <div className={showWall ? "monitor-layout wall-mode" : "monitor-layout"}>
        {profile.id !== "phone" && (
          <PatientRail
            patients={patients}
            selectedId={selectedPatientId}
            onSelect={setSelectedPatientId}
          />
        )}

        <div className="monitor-main">
          {showWall && (
            <MultiPatientWall patients={patients} onSelect={setSelectedPatientId} />
          )}

          {link && (
            <SensorStatus
              link={link}
              onToggle={() => void toggleLink()}
            />
          )}

          <AlertPanel
            alerts={showWall ? wallAlerts : patientAlerts}
            onAcknowledge={(id) => void acknowledgeAlert(id)}
            compact={profile.id === "phone"}
          />

          {profile.id === "phone" && (
            <div className="phone-patient-switch">
              {patients.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={p.id === selectedPatientId ? "res-btn active" : "res-btn"}
                  onClick={() => setSelectedPatientId(p.id)}
                >
                  {p.name.split(" ")[0]}
                </button>
              ))}
            </div>
          )}

          {vitals ? (
            <>
              <section
                className="vitals-grid"
                style={{ gridTemplateColumns: `repeat(${profile.columns}, minmax(0, 1fr))` }}
              >
                <VitalTile
                  label="HR"
                  value={vitals.heartRate}
                  unit="bpm"
                  type="heartRate"
                  numericValue={vitals.heartRate}
                  scale={profile.vitalScale}
                  accent="var(--vital-hr)"
                />
                <VitalTile
                  label="NIBP"
                  value={`${vitals.systolicBP}/${vitals.diastolicBP}`}
                  unit="mmHg"
                  type="systolicBP"
                  numericValue={vitals.systolicBP}
                  scale={profile.vitalScale}
                  accent="var(--vital-bp)"
                />
                <VitalTile
                  label="SpO₂"
                  value={vitals.oxygenSat}
                  unit="%"
                  type="oxygenSat"
                  numericValue={vitals.oxygenSat}
                  scale={profile.vitalScale}
                  accent="var(--vital-spo2)"
                />
                <VitalTile
                  label="TEMP"
                  value={vitals.temperature.toFixed(1)}
                  unit="°C"
                  type="temperature"
                  numericValue={vitals.temperature}
                  scale={profile.vitalScale}
                  accent="var(--vital-temp)"
                />
                <VitalTile
                  label="RR"
                  value={vitals.respiration}
                  unit="/min"
                  type="respiration"
                  numericValue={vitals.respiration}
                  scale={profile.vitalScale}
                  accent="var(--vital-rr)"
                />
              </section>

              {profile.showWaveforms && waveforms && (
                <section className="wave-panel">
                  <Waveform
                    values={waveforms.ecg}
                    color="var(--vital-hr)"
                    label="ECG"
                    height={profile.id === "wall" ? 110 : 78}
                  />
                  <Waveform
                    values={waveforms.spo2}
                    color="var(--vital-spo2)"
                    label="SpO₂"
                    height={profile.id === "wall" ? 90 : 64}
                  />
                  <Waveform
                    values={waveforms.resp}
                    color="var(--vital-rr)"
                    label="RESP"
                    height={profile.id === "wall" ? 80 : 56}
                  />
                </section>
              )}

              {profile.showHistory && snapshot && (
                <section className="history-panel">
                  <h2>Recent wireless readings</h2>
                  <ul>
                    {snapshot.readings.slice(0, profile.id === "wall" ? 10 : 6).map((row) => (
                      <li key={row.id}>
                        <span>
                          HR {row.heartRate} · {row.systolicBP}/{row.diastolicBP} · SpO₂{" "}
                          {row.oxygenSat}% · {row.temperature.toFixed(1)}°C · RR {row.respiration}
                        </span>
                        <time>
                          {new Date(row.recordedAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </time>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : (
            <p className="waiting-copy">Waiting for wireless ingest packets…</p>
          )}
        </div>
      </div>
    </div>
  );
}
