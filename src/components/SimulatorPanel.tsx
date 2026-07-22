"use client";

import { SCENARIOS } from "@/lib/sensor-simulator";
import type { ScenarioId } from "@/lib/types";

type Props = {
  scenario: ScenarioId;
  onScenario: (id: ScenarioId) => void;
  streaming: boolean;
  onStreaming: (on: boolean) => void;
};

export function SimulatorPanel({ scenario, onScenario, streaming, onStreaming }: Props) {
  return (
    <section className="simulator-panel">
      <div className="sim-head">
        <div>
          <h2>Wireless simulator</h2>
          <p>Posts live packets to Flask <code>/api/ingest</code> as a BLE/Wi‑Fi body patch</p>
        </div>
        <button
          type="button"
          className={streaming ? "sim-btn stop" : "sim-btn start"}
          onClick={() => onStreaming(!streaming)}
        >
          {streaming ? "Pause stream" : "Resume stream"}
        </button>
      </div>
      <div className="scenario-row" role="group" aria-label="Clinical scenario">
        {SCENARIOS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={scenario === item.id ? "scenario active" : "scenario"}
            onClick={() => onScenario(item.id)}
            title={item.description}
          >
            {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}
