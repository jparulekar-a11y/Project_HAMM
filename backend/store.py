from __future__ import annotations

import random
from copy import deepcopy
from datetime import datetime
from typing import Any

from vitals import alerts_from_reading, utc_now_iso


class Store:
    def __init__(self) -> None:
        self.seq = 1
        self.patients = [
            {
                "id": "pt-1001",
                "name": "Ava Chen",
                "bed": "ICU-12",
                "deviceName": "PulsePatch Pro",
                "protocol": "BLE",
            },
            {
                "id": "pt-1002",
                "name": "Marcus Reid",
                "bed": "Ward-4B",
                "deviceName": "AeroSense Band",
                "protocol": "Wi-Fi",
            },
            {
                "id": "pt-1003",
                "name": "Nora Patel",
                "bed": "Stepdown-2",
                "deviceName": "VitalMesh Hub",
                "protocol": "Gateway",
            },
        ]
        self.readings: list[dict[str, Any]] = []
        self.waveforms: dict[str, dict[str, Any]] = {}
        self.alerts: list[dict[str, Any]] = []
        self.links: dict[str, dict[str, Any]] = {}
        for patient in self.patients:
            self.links[patient["id"]] = {
                "patientId": patient["id"],
                "connected": False,
                "deviceName": patient["deviceName"],
                "protocol": patient["protocol"],
                "signalStrength": 0,
                "batteryPercent": 80 + random.randint(0, 15),
                "lastSeenAt": None,
            }

    def next_id(self, prefix: str) -> str:
        self.seq += 1
        return f"{prefix}-{self.seq}"

    def list_patients(self) -> list[dict[str, Any]]:
        result = []
        for patient in self.patients:
            latest = next((r for r in self.readings if r["patientId"] == patient["id"]), None)
            open_alerts = [
                a
                for a in self.alerts
                if a["patientId"] == patient["id"] and not a["acknowledged"]
            ]
            result.append(
                {
                    **patient,
                    "latest": latest,
                    "link": self.links[patient["id"]],
                    "openAlertCount": len(open_alerts),
                }
            )
        return result

    def get_patient(self, patient_id: str) -> dict[str, Any] | None:
        return next((p for p in self.list_patients() if p["id"] == patient_id), None)

    def get_readings(self, patient_id: str, limit: int = 30) -> list[dict[str, Any]]:
        return [r for r in self.readings if r["patientId"] == patient_id][:limit]

    def get_waveforms(self, patient_id: str) -> dict[str, Any]:
        return self.waveforms.get(
            patient_id,
            {
                "patientId": patient_id,
                "ecg": [],
                "spo2": [],
                "resp": [],
                "updatedAt": utc_now_iso(),
            },
        )

    def get_link(self, patient_id: str) -> dict[str, Any] | None:
        return self.links.get(patient_id)

    def list_alerts(self, include_acknowledged: bool = False) -> list[dict[str, Any]]:
        if include_acknowledged:
            return deepcopy(self.alerts)
        return [a for a in self.alerts if not a["acknowledged"]]

    def acknowledge_alert(self, alert_id: str) -> dict[str, Any] | None:
        for alert in self.alerts:
            if alert["id"] == alert_id:
                alert["acknowledged"] = True
                return deepcopy(alert)
        return None

    def set_link_connected(self, patient_id: str, connected: bool) -> dict[str, Any] | None:
        link = self.links.get(patient_id)
        if not link:
            return None
        link["connected"] = connected
        if not connected:
            link["signalStrength"] = 0
        return deepcopy(link)

    def ingest_packet(self, packet: dict[str, Any]) -> dict[str, Any]:
        patient = next((p for p in self.patients if p["id"] == packet["patientId"]), None)
        if not patient:
            return {"ok": False, "error": "Unknown patientId"}

        recorded_at = packet.get("recordedAt") or utc_now_iso()
        reading = {
            "id": self.next_id("vit"),
            "patientId": packet["patientId"],
            "heartRate": int(round(packet["heartRate"])),
            "systolicBP": int(round(packet["systolicBP"])),
            "diastolicBP": int(round(packet["diastolicBP"])),
            "oxygenSat": int(round(packet["oxygenSat"])),
            "temperature": round(float(packet["temperature"]), 1),
            "respiration": int(round(packet["respiration"])),
            "recordedAt": recorded_at,
            "source": "wireless",
        }
        self.readings = [reading, *self.readings][:500]

        link = self.links[packet["patientId"]]
        link["connected"] = True
        link["lastSeenAt"] = recorded_at
        if packet.get("protocol"):
            link["protocol"] = packet["protocol"]
        if packet.get("deviceId"):
            link["deviceName"] = packet["deviceId"]
        if packet.get("signalStrength") is not None:
            link["signalStrength"] = int(round(packet["signalStrength"]))
        if packet.get("batteryPercent") is not None:
            link["batteryPercent"] = int(round(packet["batteryPercent"]))

        waveforms = packet.get("waveforms")
        if isinstance(waveforms, dict):
            prev = self.waveforms.get(packet["patientId"], {})
            self.waveforms[packet["patientId"]] = {
                "patientId": packet["patientId"],
                "ecg": waveforms.get("ecg") or prev.get("ecg") or [],
                "spo2": waveforms.get("spo2") or prev.get("spo2") or [],
                "resp": waveforms.get("resp") or prev.get("resp") or [],
                "updatedAt": recorded_at,
            }

        now_ms = datetime.fromisoformat(recorded_at.replace("Z", "+00:00")).timestamp() * 1000
        for alert in alerts_from_reading(reading, patient["name"]):
            duplicate = any(
                (not existing["acknowledged"])
                and existing["patientId"] == alert["patientId"]
                and existing["metric"] == alert["metric"]
                and now_ms
                - datetime.fromisoformat(existing["createdAt"].replace("Z", "+00:00")).timestamp()
                * 1000
                < 45_000
                for existing in self.alerts
            )
            if not duplicate:
                self.alerts = [
                    {**alert, "id": self.next_id("al"), "acknowledged": False},
                    *self.alerts,
                ][:200]

        return {
            "ok": True,
            "reading": reading,
            "link": deepcopy(link),
            "waveforms": deepcopy(self.waveforms.get(packet["patientId"])),
            "alerts": self.list_alerts(),
        }

    def get_monitor_snapshot(self, patient_id: str) -> dict[str, Any]:
        return {
            "patient": self.get_patient(patient_id),
            "readings": self.get_readings(patient_id, 24),
            "waveforms": self.get_waveforms(patient_id),
            "link": self.get_link(patient_id),
            "alerts": [a for a in self.list_alerts() if a["patientId"] == patient_id],
        }

    def get_wall_snapshot(self) -> dict[str, Any]:
        return {"patients": self.list_patients(), "alerts": self.list_alerts()}


store = Store()
