"use client";

import type { ClinicalAlert } from "@/lib/types";

type Props = {
  alerts: ClinicalAlert[];
  onAcknowledge: (id: string) => void;
  compact?: boolean;
};

export function AlertPanel({ alerts, onAcknowledge, compact }: Props) {
  if (!alerts.length) {
    return (
      <section className={`alert-panel empty ${compact ? "compact" : ""}`}>
        <h2>Clinical alerts</h2>
        <p>No open wireless threshold alerts</p>
      </section>
    );
  }

  return (
    <section className={`alert-panel ${compact ? "compact" : ""}`}>
      <h2>Clinical alerts ({alerts.length})</h2>
      <ul>
        {alerts.map((alert) => (
          <li key={alert.id} className={alert.level}>
            <div>
              <strong>
                {alert.patientName}: {alert.message}
              </strong>
              <span>{new Date(alert.createdAt).toLocaleTimeString()}</span>
            </div>
            <button type="button" onClick={() => onAcknowledge(alert.id)}>
              Ack
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
