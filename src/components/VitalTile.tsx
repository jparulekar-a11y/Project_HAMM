import { classifyVital, type MetricStatus, type VitalMetric } from "@/lib/vitals";

type Props = {
  label: string;
  value: string | number;
  unit: string;
  type: VitalMetric;
  numericValue: number;
  scale: "compact" | "standard" | "large";
  accent: string;
};

const levelClass: Record<MetricStatus, string> = {
  normal: "vital-ok",
  caution: "vital-caution",
  critical: "vital-critical",
};

export function VitalTile({ label, value, unit, type, numericValue, scale, accent }: Props) {
  const level = classifyVital(type, numericValue);

  return (
    <article className={`vital-tile ${scale} ${levelClass[level]}`}>
      <header className="vital-tile-head">
        <span className="vital-label" style={{ color: accent }}>
          {label}
        </span>
        {level !== "normal" && <span className="vital-flag">{level}</span>}
      </header>
      <div className="vital-value-row">
        <span className="vital-value" style={{ color: accent }}>
          {value}
        </span>
        <span className="vital-unit">{unit}</span>
      </div>
    </article>
  );
}
