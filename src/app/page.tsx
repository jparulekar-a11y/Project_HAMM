import Link from "next/link";

export default function HomePage() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <span className="brand-mark">Project_HAMM</span>
        <Link href="/monitor" className="nav-cta">
          Open monitor
        </Link>
      </nav>

      <section className="hero">
        <h1>Project_HAMM</h1>
        <p>
          Full MVP: wireless vitals ingest plus an adaptive software monitor. Body-patch packets
          stream in over BLE/Wi‑Fi — no suction wires — and any phone, tablet, or wall display
          becomes the bedside screen.
        </p>
        <div className="hero-actions">
          <Link href="/monitor" className="hero-cta primary">
            Launch software monitor
          </Link>
          <a href="#mvp" className="hero-cta">
            MVP scope
          </a>
        </div>
        <ul className="hero-points" id="mvp">
          <li>
            <strong>Wireless ingest</strong> — Flask <code>POST /api/ingest</code> accepts sensor
            packets; the UI simulator streams multi-patient BLE/Wi‑Fi data into Python.
          </li>
          <li>
            <strong>Adaptive resolution</strong> — Auto / Phone / Tablet / Wall density, waveforms,
            and a multi-patient wall that replaces fixed oversized monitors.
          </li>
          <li>
            <strong>Clinical alerts</strong> — Threshold detection with acknowledge flow; scenario
            presets for tachycardia, hypoxia, fever, and hypertension.
          </li>
        </ul>
      </section>
    </main>
  );
}
