"use client";

type Props = {
  values: number[];
  color: string;
  height?: number;
  label: string;
};

export function Waveform({ values, color, height = 72, label }: Props) {
  const width = 360;
  const pad = 4;

  const path = (() => {
    if (values.length < 2) return "";
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(max - min, 0.001);
    return values
      .map((v, i) => {
        const x = pad + (i / (values.length - 1)) * (width - pad * 2);
        const y = pad + (1 - (v - min) / range) * (height - pad * 2);
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");
  })();

  return (
    <div className="waveform">
      <div className="waveform-label" style={{ color }}>
        {label}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="waveform-svg"
        aria-hidden
      >
        <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
