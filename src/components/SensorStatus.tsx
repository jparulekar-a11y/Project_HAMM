"use client";

import type { SensorLinkStatus } from "@/lib/types";

type Props = {
  link: Pick<
    SensorLinkStatus,
    "connected" | "deviceName" | "signalStrength" | "batteryPercent" | "protocol"
  >;
  onToggle: () => void;
};

export function SensorStatus({ link, onToggle }: Props) {
  return (
    <div className={`sensor-status ${link.connected ? "online" : "offline"}`}>
      <div className="sensor-dot" aria-hidden />
      <div className="sensor-copy">
        <strong>{link.connected ? "Wireless link active" : "Sensor disconnected"}</strong>
        <span>
          {link.deviceName} · {link.protocol}
          {link.connected
            ? ` · signal ${link.signalStrength}% · battery ${link.batteryPercent}%`
            : " · no leads attached"}
        </span>
      </div>
      <button type="button" className="sensor-toggle" onClick={onToggle}>
        {link.connected ? "Disconnect" : "Connect patch"}
      </button>
    </div>
  );
}
