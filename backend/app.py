from __future__ import annotations

from flask import Flask, jsonify, request
from flask_cors import CORS

from store import store
from vitals import parse_ingest_packet

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})


@app.get("/api/health")
def health():
    return jsonify({"ok": True, "service": "wirelessmed-flask"})


@app.get("/api/ingest")
def ingest_info():
    return jsonify(
        {
            "endpoint": "/api/ingest",
            "method": "POST",
            "backend": "Flask",
            "patients": [
                {"id": p["id"], "name": p["name"], "bed": p["bed"]} for p in store.patients
            ],
            "example": {
                "patientId": "pt-1001",
                "protocol": "BLE",
                "signalStrength": 88,
                "batteryPercent": 76,
                "heartRate": 78,
                "systolicBP": 120,
                "diastolicBP": 78,
                "oxygenSat": 98,
                "temperature": 36.8,
                "respiration": 16,
            },
        }
    )


@app.post("/api/ingest")
def ingest():
    body = request.get_json(silent=True)
    packet = parse_ingest_packet(body)
    if packet is None:
        return jsonify({"error": "Missing or invalid vitals fields for wireless ingest"}), 400

    result = store.ingest_packet(packet)
    if not result.get("ok"):
        return jsonify({"error": result.get("error", "Ingest failed")}), 404
    return jsonify(result)


@app.get("/api/patients")
def patients():
    if request.args.get("view") == "wall":
        return jsonify(store.get_wall_snapshot())
    return jsonify(store.list_patients())


@app.get("/api/patients/<patient_id>")
def patient_detail(patient_id: str):
    snapshot = store.get_monitor_snapshot(patient_id)
    if snapshot["patient"] is None:
        return jsonify({"error": "Patient not found"}), 404
    return jsonify(snapshot)


@app.patch("/api/patients/<patient_id>")
def patient_link(patient_id: str):
    body = request.get_json(silent=True) or {}
    connected = body.get("connected")
    if not isinstance(connected, bool):
        return jsonify({"error": "connected boolean required"}), 400
    link = store.set_link_connected(patient_id, connected)
    if link is None:
        return jsonify({"error": "Patient not found"}), 404
    return jsonify({"link": link})


@app.get("/api/alerts")
def alerts():
    include_all = request.args.get("all") == "1"
    return jsonify(store.list_alerts(include_acknowledged=include_all))


@app.patch("/api/alerts")
def ack_alert():
    body = request.get_json(silent=True) or {}
    alert_id = body.get("id")
    if not alert_id:
        return jsonify({"error": "id required"}), 400
    alert = store.acknowledge_alert(str(alert_id))
    if alert is None:
        return jsonify({"error": "Alert not found"}), 404
    return jsonify(alert)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5001, debug=True)
