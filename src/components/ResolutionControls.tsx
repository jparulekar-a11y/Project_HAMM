"use client";

import {
  DISPLAY_PROFILES,
  type ResolutionMode,
} from "@/lib/resolution";

type Props = {
  mode: ResolutionMode;
  onChange: (mode: ResolutionMode) => void;
  activeLabel: string;
};

const modes: ResolutionMode[] = ["auto", "phone", "tablet", "wall"];

export function ResolutionControls({ mode, onChange, activeLabel }: Props) {
  return (
    <div className="resolution-controls">
      <div className="resolution-meta">
        <span className="resolution-title">Display density</span>
        <span className="resolution-active">{activeLabel}</span>
      </div>
      <div className="resolution-buttons" role="group" aria-label="Resolution mode">
        {modes.map((m) => {
          const label = m === "auto" ? "Auto" : DISPLAY_PROFILES[m].label;
          return (
            <button
              key={m}
              type="button"
              className={mode === m ? "res-btn active" : "res-btn"}
              onClick={() => onChange(m)}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
