# Flood Warning Backend

This backend provides a small synthetic-only request-to-response demonstration.
It does not train a model, use a database, send notifications, or provide an
operational flood warning. The current API keeps `GET /health` and adds
`POST /predictions`, which accepts only a case identifier from the
server-owned synthetic fixture.

## Requirements and setup

- Python 3.10 or newer
- pip

From the repository root, create and activate a virtual environment, then install
the backend package:

```powershell
py -m venv backend/.venv
backend/.venv/Scripts/Activate.ps1
py -m pip install -e ./backend
```

## Run

From the repository root with the virtual environment active:

```powershell
uvicorn app.main:app --app-dir backend --reload
```

The health endpoint remains available at `http://127.0.0.1:8000/health`.

## Synthetic prediction flow

Send a request to `POST http://127.0.0.1:8000/predictions` with a `case_id` from
the server-owned `data/synthetic-fixture.json`. The server loads and validates
that case, sends it through the demo pipeline, and sets response
`data_status: "synthetic_demo"` itself. The caller cannot provide place,
timestamp, rainfall, river-level, or data-status fields; unexpected fields are
rejected. Every fixture field and convention below is provisional and exists
only to exercise this demo:

- `place.id` and `place.name` are synthetic identifiers/placeholders.
- `place.geographic_level` is provisionally `district`; it does not assert the
  future dataset's geographic level.
- `observed_at` is a timezone-aware ISO 8601 observation timestamp.
- `rainfall.value` is in provisional millimetres (`mm`) over
  `previous_24h`.
- `river_level.value` is in provisional metres (`m`) and represents an
  instantaneous measurement at `observed_at`.
- Required values are validated; negative and non-finite measurements and
  timezone-naive timestamps are rejected. No missing-value imputation is done.

For interactive manual use, open `http://127.0.0.1:8000/docs`, choose
`POST /predictions`, and submit a fixture case ID such as
`synthetic-low-example`. Repeat with `synthetic-medium-example` and
`synthetic-high-example` to see each demo rule category.

The three example requests and their expected **demo rule outputs** are in
[`data/synthetic-fixture.json`](data/synthetic-fixture.json). The fixture values
and expected outputs are synthetic examples, not observations or ground-truth
flood labels.
The prediction inputs come only from the server-owned fixture; the caller cannot
substitute arbitrary measurements. The fixture is explicitly marked
`synthetic_demo` in its metadata, and the server sets the same status on every
prediction response.

An unknown `case_id` returns HTTP `404`. If the server-owned fixture is missing,
unreadable, malformed, or contains an invalid case, `POST /predictions` returns
HTTP `503` with the stable detail `The server-owned synthetic fixture is
unavailable or invalid.` The response does not expose file paths or parser or
validation internals.

Example request:

```json
{
  "case_id": "synthetic-low-example"
}
```

Example response:

```json
{
  "place": {
    "id": "synthetic-district-001",
    "name": "Synthetic District A",
    "geographic_level": "district"
  },
  "observed_at": "2025-07-01T12:00:00+05:30",
  "risk_category": "Low",
  "data_status": "synthetic_demo",
  "prediction_status": "experimental",
  "operational_use": false,
  "rule_set": "arbitrary-synthetic-demo-rules-v1",
  "guidance": {
    "status": "source_required",
    "message": "Consult official local authorities for current emergency and safe-area guidance. This demo has no verified locations or emergency contacts."
  }
}
```

## Demo rule limitations

The rule thresholds are intentionally arbitrary demonstration values, not
researched, calibrated, or validated flood thresholds:

- **High:** rainfall is at least `100 mm` **or** river level is at least `4.0 m`.
- **Medium:** otherwise, rainfall is at least `40 mm` **or** river level is at
  least `2.0 m`.
- **Low:** otherwise.

High takes precedence if either high threshold is reached. These rules are not a
model, have no accuracy or confidence claim, and must not be used for real-world
decisions or operational warnings. Every prediction response marks the result
experimental, synthetic/demo, and `operational_use: false`. The response includes
only a placeholder directing users to official local authorities; it contains no
verified safe-area locations, emergency contacts, or notification delivery.

No English/Kannada alert copy is included yet. Any such text must be sourced and
reviewed by people before being presented as authoritative.

## Revisit when the real dataset arrives

Confirm data provenance, schema, geographic level, units, timestamp meaning,
sampling cadence, rainfall aggregation window, river-level measurement type,
missing-data handling, target labels, and forecast horizon. Revisit the mapping
to the synopsis's **Low**, **Medium**, and **High** categories and select an
evaluation plan before considering a supervised model. Replace or retire the
synthetic fixture and demo thresholds; do not use them to claim model performance.
