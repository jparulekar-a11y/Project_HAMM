# Project_HAMM

Standalone full MVP — **not** part of MEDHealth.

- **Frontend:** Next.js + TypeScript (adaptive software monitor)
- **Backend:** Python Flask (wireless vitals ingest + alerts)

## MVP scope

### 1. Wireless sensor ingest (Flask)
- `POST /api/ingest` accepts wireless vitals packets (BLE / Wi‑Fi / Gateway)
- In-memory patient store with live readings, waveforms, link status, and alerts
- Built-in multi-patient UI simulator posts packets into Flask
- Clinical scenarios: Stable, Tachycardia, Hypoxia, Fever, Hypertensive

### 2. Adaptive software monitor (Next.js)
- Density modes: **Auto / Phone / Tablet / Wall**
- Phone: compact vitals, patient switcher
- Tablet: waveforms + history + patient rail
- Wall: multi-patient overview + selected detail
- Threshold alerts with acknowledge

## Quick start

Use two terminals.

```bash
# Terminal 1 — Flask API on :5001
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Or from the project root after the venv exists: `npm run dev:api`
```bash
# Terminal 2 — Next.js UI on :3000
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → **Launch software monitor**.

Next.js rewrites `/api/*` to Flask at `http://127.0.0.1:5001` (override with `FLASK_API_URL`).

## Try the flows

1. Start Flask, then the web app — vitals update via `/api/ingest`
2. Switch **Phone / Tablet / Wall** to see density adapt
3. Trigger **Hypoxia** or **Tachycardia** and acknowledge the alert
4. Click another patient on the rail or wall cards

## Ingest API example

```bash
curl -X POST http://127.0.0.1:5001/api/ingest \
  -H 'Content-Type: application/json' \
  -d '{
    "patientId": "pt-1001",
    "protocol": "BLE",
    "signalStrength": 90,
    "batteryPercent": 72,
    "heartRate": 82,
    "systolicBP": 122,
    "diastolicBP": 78,
    "oxygenSat": 97,
    "temperature": 36.8,
    "respiration": 16
  }'
```

## Project layout

```
backend/          # Python Flask API
  app.py
  store.py
  vitals.py
src/
  app/            # Next.js pages
  components/     # monitor UI
  lib/            # client simulator + display profiles
```

## Notes

- Flask store is in-memory for local MVP demos (resets on restart)
- Simulator stands in for real wearables; gateways should POST the same JSON shape
- Prototype only — not an FDA/CE-cleared medical device

## Recommended embedded systems

Medical monitors usually split hardware by role:

| Role | Suitable platform | Why |
|------|-------------------|-----|
| Body sensor / patch | Nordic nRF52840 or nRF5340 | Low power, strong BLE, common in wearables |
| Bedside monitor / gateway | NXP i.MX 8 / i.MX 93 or STM32MP1 | Linux, displays, Wi‑Fi/Ethernet, medical/industrial track record |
| Hard real-time vitals MCU | STM32H7 | Fast ADC/timers, deterministic control |

**For this Project_HAMM MVP (prototype):** ESP32 (sensor node) + Raspberry Pi 4/5 or Android tablet (software monitor).

**Toward a real device:** nRF53 (patch) + i.MX 8/93 or STM32MP1 (monitor/gateway). Avoid relying on a bare Pi or ESP32 alone for certified clinical products (IEC 60601 path required).
