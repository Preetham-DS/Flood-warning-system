"""Poll sources and deliver opted-in email alerts once per event."""
from __future__ import annotations

import os
import time
from datetime import datetime, timezone

from app.local_env import load_local_env

load_local_env()

from app.auth import _connection, initialize_auth_database
from app.flood_forecast import get_flood_forecast
from app.notifications import initialize_notifications_database, send_email
from app.official_alerts import get_official_alerts

FLOW_RANK = {"normal": 0, "medium": 1, "high": 2}


def _subscribers():
    with _connection() as connection:
        return connection.execute(
            """SELECT p.user_id, u.email, p.district_id, p.official_alerts,
                      p.medium_flow, p.high_flow
               FROM notification_preferences p
               JOIN users u ON u.id = p.user_id
               WHERE u.email_verified_at IS NOT NULL
                 AND p.district_id IS NOT NULL
                 AND (p.official_alerts = 1 OR p.medium_flow = 1 OR p.high_flow = 1)
               ORDER BY p.district_id, p.user_id"""
        ).fetchall()


def _send_once(user_id: int, email: str, event_key: str, subject: str, body: str) -> bool:
    with _connection() as connection:
        exists = connection.execute(
            "SELECT 1 FROM notification_deliveries WHERE user_id = ? AND event_key = ?",
            (user_id, event_key),
        ).fetchone()
    if exists:
        return True
    try:
        send_email(email, subject, body)
    except Exception as error:
        print(f"Email delivery failed for user {user_id}, event {event_key}: {type(error).__name__}")
        return False
    with _connection() as connection:
        connection.execute(
            "INSERT OR IGNORE INTO notification_deliveries(user_id, event_key, sent_at) VALUES (?, ?, ?)",
            (user_id, event_key, int(time.time())),
        )
    return True


def _send_official_alerts(district_id: str, subscribers: list) -> None:
    recipients = [subscriber for subscriber in subscribers if subscriber["official_alerts"]]
    if not recipients:
        return
    try:
        result = get_official_alerts(district_id)
    except Exception as error:
        print(f"SACHET poll failed for {district_id}: {type(error).__name__}")
        return
    for alert in result.alerts:
        for subscriber in recipients:
            body = (
                f"Official flood-related alert for {district_id}\n\n"
                f"{alert.headline}\n\n"
                f"Issued: {alert.issued_at}\nValid until: {alert.expires_at}\n\n"
                f"Open the official alert: {alert.source_url}\n\n"
                "This message relays a public alert from NDMA SACHET. Follow the issuing authority's instructions.\n\n"
                "ಕನ್ನಡ: NDMA SACHET ನ ಸಾರ್ವಜನಿಕ ಎಚ್ಚರಿಕೆಯನ್ನು ಇಲ್ಲಿ ಹಂಚಲಾಗಿದೆ. ಎಚ್ಚರಿಕೆ ನೀಡಿದ ಅಧಿಕೃತ ಸಂಸ್ಥೆಯ ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ."
            )
            _send_once(
                subscriber["user_id"],
                subscriber["email"],
                f"official:{alert.identifier}",
                f"Official flood alert - {district_id}",
                body,
            )


def _flow_state(user_id: int, district_id: str, forecast_date: str) -> str | None:
    with _connection() as connection:
        row = connection.execute(
            """SELECT condition FROM notification_flow_state
               WHERE user_id = ? AND district_id = ? AND forecast_date = ?""",
            (user_id, district_id, forecast_date),
        ).fetchone()
    return row["condition"] if row else None


def _update_flow_state(user_id: int, district_id: str, forecast_date: str, condition: str) -> None:
    with _connection() as connection:
        connection.execute(
            """INSERT INTO notification_flow_state
               (user_id, district_id, forecast_date, condition, updated_at)
               VALUES (?, ?, ?, ?, ?)
               ON CONFLICT(user_id, district_id, forecast_date) DO UPDATE SET
                 condition = excluded.condition, updated_at = excluded.updated_at""",
            (user_id, district_id, forecast_date, condition, int(time.time())),
        )


def _send_flow_advisory(district_id: str, subscribers: list) -> None:
    recipients = [subscriber for subscriber in subscribers if subscriber["medium_flow"] or subscriber["high_flow"]]
    if not recipients:
        return
    try:
        forecast = get_flood_forecast(district_id)
    except Exception as error:
        print(f"GloFAS poll failed for {district_id}: {type(error).__name__}")
        return
    classified = [day for day in forecast.forecast_days if day.flow_condition in {"medium", "high"}]
    if not classified:
        return
    highest = max(classified, key=lambda day: FLOW_RANK[day.flow_condition])
    condition = highest.flow_condition
    condition_kn = "ಹೆಚ್ಚಿನ" if condition == "high" else "ಮಧ್ಯಮ"
    for subscriber in recipients:
        previous = _flow_state(subscriber["user_id"], district_id, highest.date)
        if previous and FLOW_RANK[previous] >= FLOW_RANK[condition]:
            continue
        opted_in = bool(subscriber["high_flow"] if condition == "high" else subscriber["medium_flow"])
        if not opted_in:
            _update_flow_state(subscriber["user_id"], district_id, highest.date, condition)
            continue
        date_label = datetime.fromisoformat(highest.date).strftime("%d %b %Y")
        body = (
            f"Experimental river-flow update for {district_id}\n\n"
            f"{condition.title()} river flow is forecast for {date_label}.\n"
            f"Expected discharge: {highest.expected_m3_s} m3/s\n\n"
            "This is a model estimate for a nearby GloFAS point, not a flood warning or a district-wide safety assessment. "
            "GloFAS does not identify the river name. Check NDMA SACHET and local authorities for official warnings.\n\n"
            f"ಕನ್ನಡ: {date_label} ರಂದು {condition_kn} ನದಿ ಹರಿವಿನ ಮುನ್ಸೂಚನೆ ಇದೆ. ಇದು ಸಮೀಪದ GloFAS ಬಿಂದುವಿನ ಪ್ರಾಯೋಗಿಕ ಮಾದರಿ ಅಂದಾಜು ಮಾತ್ರ; ಪ್ರವಾಹ ಎಚ್ಚರಿಕೆ ಅಥವಾ ಜಿಲ್ಲಾ ಮಟ್ಟದ ಸುರಕ್ಷತಾ ಮೌಲ್ಯಮಾಪನವಲ್ಲ. ಅಧಿಕೃತ ಎಚ್ಚರಿಕೆಗಳಿಗಾಗಿ NDMA SACHET ಮತ್ತು ಸ್ಥಳೀಯ ಅಧಿಕಾರಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.\n\n"
            f"Forecast source: {forecast.source_url}"
        )
        event_key = f"flow:{district_id}:{highest.date}:{condition}"
        sent = _send_once(
            subscriber["user_id"],
            subscriber["email"],
            event_key,
            f"Experimental river-flow update - {district_id}: {condition.title()}",
            body,
        )
        if sent:
            _update_flow_state(subscriber["user_id"], district_id, highest.date, condition)


def run_notification_cycle() -> None:
    subscriptions = _subscribers()
    districts = sorted({row["district_id"] for row in subscriptions})
    for district_id in districts:
        district_subscribers = [row for row in subscriptions if row["district_id"] == district_id]
        _send_official_alerts(district_id, district_subscribers)
        _send_flow_advisory(district_id, district_subscribers)


def main() -> None:
    initialize_auth_database()
    initialize_notifications_database()
    try:
        interval = max(300, int(os.getenv("NOTIFICATION_POLL_SECONDS", "900")))
    except ValueError as error:
        raise RuntimeError("NOTIFICATION_POLL_SECONDS must be an integer of at least 300.") from error
    print(f"Notification worker started; polling every {interval} seconds.")
    while True:
        run_notification_cycle()
        time.sleep(interval)


if __name__ == "__main__":
    main()
