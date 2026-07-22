from __future__ import annotations

from datetime import datetime, timezone
from typing import Any


METRIC_LABELS = {
    "heartRate": "Heart rate",
    "systolicBP": "Systolic BP",
    "diastolicBP": "Diastolic BP",
    "oxygenSat": "SpO₂",
    "temperature": "Temperature",
    "respiration": "Respiration",
}


def classify_vital(metric: str, value: float) -> str:
    if metric == "heartRate":
        if value < 50 or value > 130:
            return "critical"
        if value < 60 or value > 100:
            return "caution"
        return "normal"
    if metric == "systolicBP":
        if value < 90 or value > 160:
            return "critical"
        if value < 100 or value > 140:
            return "caution"
        return "normal"
    if metric == "diastolicBP":
        if value < 50 or value > 100:
            return "critical"
        if value < 60 or value > 90:
            return "caution"
        return "normal"
    if metric == "oxygenSat":
        if value < 90:
            return "critical"
        if value < 95:
            return "caution"
        return "normal"
    if metric == "temperature":
        if value < 35 or value > 39:
            return "critical"
        if value < 36 or value > 37.8:
            return "caution"
        return "normal"
    if metric == "respiration":
        if value < 8 or value > 28:
            return "critical"
        if value < 12 or value > 20:
            return "caution"
        return "normal"
    return "normal"


def alerts_from_reading(reading: dict[str, Any], patient_name: str) -> list[dict[str, Any]]:
    checks = [
        ("heartRate", reading["heartRate"], "bpm"),
        ("systolicBP", reading["systolicBP"], "mmHg"),
        ("oxygenSat", reading["oxygenSat"], "%"),
        ("temperature", reading["temperature"], "°C"),
        ("respiration", reading["respiration"], "/min"),
    ]
    alerts: list[dict[str, Any]] = []
    for metric, value, unit in checks:
        level = classify_vital(metric, value)
        if level == "normal":
            continue
        alerts.append(
            {
                "patientId": reading["patientId"],
                "patientName": patient_name,
                "metric": metric,
                "level": level,
                "value": value,
                "message": f"{METRIC_LABELS[metric]} {value}{unit} is {level}",
                "createdAt": reading["recordedAt"],
            }
        )
    return alerts


def parse_ingest_packet(body: Any) -> dict[str, Any] | None:
    if not isinstance(body, dict):
        return None

    required = (
        "patientId",
        "heartRate",
        "systolicBP",
        "diastolicBP",
        "oxygenSat",
        "temperature",
        "respiration",
    )
    if any(body.get(key) is None for key in required):
        return None

    try:
        packet = {
            "patientId": str(body["patientId"]),
            "heartRate": float(body["heartRate"]),
            "systolicBP": float(body["systolicBP"]),
            "diastolicBP": float(body["diastolicBP"]),
            "oxygenSat": float(body["oxygenSat"]),
            "temperature": float(body["temperature"]),
            "respiration": float(body["respiration"]),
        }
    except (TypeError, ValueError):
        return None

    if body.get("deviceId") is not None:
        packet["deviceId"] = str(body["deviceId"])

    protocol = body.get("protocol")
    if protocol in {"BLE", "Wi-Fi", "Gateway"}:
        packet["protocol"] = protocol

    if body.get("signalStrength") is not None:
        packet["signalStrength"] = float(body["signalStrength"])
    if body.get("batteryPercent") is not None:
        packet["batteryPercent"] = float(body["batteryPercent"])
    if isinstance(body.get("waveforms"), dict):
        packet["waveforms"] = body["waveforms"]
    if body.get("recordedAt"):
        packet["recordedAt"] = str(body["recordedAt"])

    return packet


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()
