# Flood Warning Backend

The API provides local account authentication, opt-in email notifications, persistent community reports, selected-district environmental data, hourly rainfall history, a server-owned synthetic prediction demo, and experimental severity-classification endpoints. SQLite stores local accounts, sessions, notification preferences/deduplication records, and community reports. The app relays official CWC forecasts and NDMA SACHET alerts with their source and limitations; experimental GloFAS flow updates are clearly labeled and are not operational flood warnings.

- `/auth/*`: local account and session flows.
- `GET /community/reports`: public feed of stored community reports.
- `POST /community/reports`: create a report; requires an authenticated account and CSRF token.
- `DELETE /community/reports/{report_id}`: withdraw your own report; requires authentication and CSRF validation.
- `GET /environment/{district_id}` and `GET /rainfall-history/{district_id}`: provider estimates and historical rainfall summaries.
- `GET /flood-forecast/cwc/{district_id}`: published CWC station forecast for a matching Karnataka district, or an explicit not-covered result.
- `GET /alerts/official`: current public flood-related alerts relayed from NDMA SACHET.
- `GET /notifications/preferences` and `PUT /notifications/preferences`: authenticated email opt-in settings for one district.
- `POST /notifications/email-verification/request` and `/confirm`: verify the account email before enabling delivery.
- `POST /notifications/test-email`: send a rate-limited test message only to the signed-in user's verified address.
- `GET /flood-forecast/{district_id}`: experimental GloFAS discharge forecast with relative Normal/Medium/High river-flow categories; used by the Predictions page.
- `POST /predictions`: synthetic fixture only; outputs are explicitly experimental and non-operational.
- `/severity-predictions*`: experimental classification among already-recorded flood events, not prediction of flood occurrence.

## Experimental GloFAS river-flow outlook

`GET /flood-forecast/{district_id}` requests daily mean river discharge and the 25th-75th percentile range from Open-Meteo's Flood API, explicitly selecting its GloFAS v4 seamless model. The response is a seven-day forecast in cubic metres per second for the model grid cell nearest the district's representative point.

This is a third-party hydrological model forecast, not a model trained by this project. The response labels each day's expected discharge relative to monthly historical q75/q90 thresholds for the same snapped GloFAS grid cell: Normal is below q75, Medium is q75 to below q90, and High is q90 or above. If q75 and q90 tie, Medium is omitted and High means above the tied value. The thresholds are derived from GloFAS v4 seamless daily history for 1984-01-01 through 2022-07-31 and stored as derived statistics in `backend/data/glofas-monthly-flow-thresholds.json`; regenerate them with `backend/training/build_glofas_flow_thresholds.py`. If a matching baseline or forecast value is unavailable, the category remains unavailable.

These are relative river-flow categories, not flood probability, district inundation, official warning levels, or operational advice. The forecast point may select the wrong nearby river at approximately 5 km resolution, so the page shows the snapped grid coordinates and warns that the result is not district-wide. Follow official local advisories.

Attribute the data to [Open-Meteo](https://open-meteo.com/en/docs/flood-api) and [Copernicus GloFAS](https://global-flood.emergency.copernicus.eu/). Open-Meteo provides API data under CC BY 4.0; preserve attribution when using or sharing the output. Verify current provider terms before any public or commercial use.

## Historical high-flow replay

`GET /research/high-flow/stations` lists six pilot gauges. Run a retrospective
held-out example with:

```text
GET /research/high-flow/replay?station=Huvinhedigi&origin_date=2019-08-10
```

The first replay request fetches CWC daily discharge records and fits the
research model; the fitted model and replay rows are cached in memory until the
backend restarts. Source records are not saved by this endpoint. The response
compares the predicted and observed **high-flow proxy** for the following three
days. The response includes the latest source observation date for the selected
gauge so the historical data coverage is visible. The score is uncalibrated,
the target is not flood occurrence, and this historical replay is not a current
forecast or warning. A gauge and a complete held-out date must be selected;
there is no default selection.

[`training/README.md`](training/README.md) documents the offline experiment,
and [`training/RESULTS.md`](training/RESULTS.md) records its chronological
holdout results and a sample replay. This replay is a research-only backend
endpoint; it is not connected to or shown on the user-facing Predictions page.
The user-facing page instead displays the external GloFAS discharge forecast
documented above; the research replay is not part of that experience.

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

## Email notifications

Users can opt in to district-specific official SACHET alerts and/or experimental
Medium/High GloFAS river-flow updates from the Alerts page. Account email must be
verified; Normal flow does not generate an email. Verification and delivery use
SMTP configured on the API and notification-worker processes. Set these
environment variables in both processes. For local development, copy
`backend/.env.example` to `backend/.env` and fill it in; the backend loads that
ignored file automatically. For Gmail, use an app password with spaces removed,
and keep it only in your local `.env` file.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SMTP_HOST` | unset | SMTP server hostname |
| `SMTP_PORT` | `587` | SMTP port; STARTTLS is used unless SSL is enabled |
| `SMTP_USERNAME` | unset | SMTP login name |
| `SMTP_PASSWORD` | unset | SMTP credential; use a provider app password where required |
| `SMTP_FROM` | `SMTP_USERNAME` | Verified sender address |
| `SMTP_USE_SSL` | `false` | Use implicit TLS instead of STARTTLS |
| `NOTIFICATION_POLL_SECONDS` | `900` | Worker polling interval; minimum 300 seconds |

Run exactly one notification worker from a second terminal, with the same SMTP
environment variables as the API:

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m app.notification_worker
```

After verifying your account email on the Alerts page, use **Send test email to
my account** to confirm SMTP delivery. It sends only to that verified address
and is limited to one test every five minutes. The worker must also be running
for subscribed SACHET and GloFAS messages to be polled and delivered.

The worker sends a given official alert once per subscribed account. For flow
updates it sends the highest Medium/High category in the seven-day outlook and
only sends a later message when the category rises for the same forecast date.
Failed sends are retried on a later poll. The worker must remain running; this
local MVP does not provide guaranteed delivery, SMS, push notifications, or
production-grade job monitoring. River-flow emails are experimental model
updates, not warnings. Check official sources for emergency instructions.

## Local authentication MVP

The backend also provides cookie-based local account endpoints:

- `GET /auth/csrf` issues a CSRF token and cookie.
- `POST /auth/register` and `POST /auth/login` accept `{ "email": "...", "password": "..." }` with the CSRF cookie and `X-CSRF-Token` header.
- `GET /auth/me` restores the current account from the server-managed session cookie.
- `POST /auth/logout` revokes the session and requires CSRF validation.

Passwords are hashed with Argon2id. SQLite stores unique accounts and only
hashed session tokens. The default local database is `backend/data/auth.sqlite3`;
`AUTH_DATABASE_PATH` can override it. The session cookie is HttpOnly, and the
frontend never stores session tokens in localStorage.

The same database also stores community reports. See [Community reports](#community-reports)
for access rules and retention limitations.

| Variable | Default | Purpose |
| --- | --- | --- |
| `AUTH_DATABASE_PATH` | `backend/data/auth.sqlite3` | SQLite file location |
| `AUTH_SESSION_TTL_HOURS` | `12` | Session lifetime (1–720 hours) |
| `AUTH_COOKIE_SECURE` | `false` | Set `true` when served over HTTPS |
| `AUTH_COOKIE_SAMESITE` | `strict` | `strict`, `lax`, or `none` (`none` requires Secure) |
| `AUTH_COOKIE_DOMAIN` | unset | Optional cookie domain |
| `CORS_ALLOWED_ORIGINS` | explicit local development origins including `http://127.0.0.1:8081` | Comma-separated exact browser origins |

This local SQLite setup is an MVP, not production-ready. Before deployment,
configure persistent storage, HTTPS, `AUTH_COOKIE_SECURE=true`, an appropriate
SameSite policy, cookie domain, exact CORS origins, and a monitored email
provider. Password reset is unavailable.

## Community reports

Reports are stored in the same SQLite database as local accounts and sessions.
Submitting and withdrawing your own report requires login and the CSRF token.
Withdrawal hides the report from the public feed and retains the database row.
The public feed returns the
newest reports (50 by default, at most 100) with the report text's language,
district, and submission time. Reports are visible to anyone who can access the
feed and remain marked `unverified`; the system does not review them or send
them to authorities or emergency responders. Users should not include personal
or sensitive information.
Photo uploads are not supported. Back up the SQLite file if these local records
need to be retained; SQLite storage is intended for this MVP and needs a
separate deployment review before multi-instance or production use.

## Selected-district environmental readings

Start the frontend separately with `npm run dev`. The frontend calls the
backend only after a user has explicitly selected a district. Its API base is
`VITE_API_BASE_URL`; if unset, it uses `http://127.0.0.1:8000`. The backend allows credentialed browser requests only from exact origins in
`CORS_ALLOWED_ORIGINS`. Its local default list includes `http://127.0.0.1:8081`
and the existing development origins `localhost`/`127.0.0.1` on ports 8080 and
5173. Set a comma-separated list of exact origins for another environment; do
not use wildcard origins with credentials. Environmental-data calls do not send
cookies, while authentication calls include the session cookie and CSRF token.
Open-Meteo's public forecast endpoint
does not require an API key; any credentials for a future paid provider must
remain in backend environment configuration.

`GET /environment/{district_id}` accepts one of the stable IDs in
`src/data/karnataka-districts.ts`, for example:

```text
GET http://127.0.0.1:8000/environment/mandya
```

The endpoint reads the repository's low-resolution district GeoJSON and picks
an interior point using a horizontal scanline through the widest polygon
interior interval (a point-on-surface method). It asks Open-Meteo for its
current `precipitation` value at that point. This is a weather-model estimate
of the preceding hour's precipitation in `mm`, not a rain-gauge observation or
a district-wide rainfall measurement. The response contains its source URL,
valid time in UTC, retrieval time, point coordinates, geometry version, and
source feature name. The approximate geometry and the provisional Bengaluru
North → Bengaluru Rural source-name crosswalk are described alongside the
response; this crosswalk is not an official rename or a verified geographic
equivalence.

The second value is checked against CWC's hourly telemetry tables exposed by
the NWDP CKAN datastore API. A reading is returned only if the CWC record names
the selected district and Karnataka, includes a station, coordinates, a
parseable acquisition timestamp, a finite level in metres, and a station
coordinate inside the selected district geometry. Otherwise its status is
`unavailable` (no verified match) or `error` (the provider could not be checked).
The acquisition timestamp is returned exactly as supplied. NWDP currently
provides no timezone with that field, so a matching station is marked
`unverified` and its numeric level is withheld. The station identity and raw
timestamp are retained; the timestamp must not be interpreted in an assumed
timezone or the level presented as usable/current. Districts without a verified
station remain `unavailable`.

The current portal API is reachable and its 2026–2030 telemetry resources are
queryable. In a live check on 11 October 2026, the endpoint selected the Mandya
station T.K.HALLI with a 3 June 2026 acquisition time. No exact CWC district-name
matches were returned for Bengaluru Rural, Bengaluru South, or Bengaluru Urban
in the five Karnataka-relevant basin resources queried. Coverage is selected
district-specific; when station metadata is absent or fails the checks, no
river value is shown. Recheck the portal's resources and station metadata as
they change.

### Provider attribution and terms

- Precipitation is attributed to [Open-Meteo](https://open-meteo.com/en/docs).
  The API combines model output from national weather services and dynamically
  selects the applicable model; this compact response does not identify the
  underlying model. Open-Meteo's data terms specify CC BY 4.0 attribution and
  modifications must be indicated. Its free API is for non-commercial use and
  has published rate limits (10,000 calls/day, 5,000/hour, 600/minute); use a
  paid plan for commercial use. See the current
  [terms](https://open-meteo.com/en/terms) and
  [pricing/licensing](https://open-meteo.com/en/pricing) before deployment.
- River readings are attributed to the Central Water Commission through the
  [National Water Data Portal hourly telemetry dataset](https://nwdp.nwic.gov.in/en/dataset/river-water-level-telemetry-hourly-central-water-commission-cwc).
  Its resource metadata currently says `Other (Open)` but does not state a
  specific standard license or detailed redistribution conditions. This demo
  queries the portal and displays individual records with attribution; confirm
  applicable terms with NWIC before redistributing or caching the data.
- The representative point is derived from the repository's approximate,
  ODbL 1.0 OpenStreetMap-derived district geometry. The
  [GeoJSON](../public/data/karnataka-district-boundaries.geojson) and its
  [source/version and attribution note](../public/data/karnataka-district-boundaries.md)
  remain available in the app. It is not an authoritative district boundary.

The endpoint returns environmental readings only. It does not call
`POST /predictions`, assign risk levels, issue warnings, or provide forecasts.
The prediction endpoint remains synthetic-only and must not be used to present
its fixture results as real.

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

## Experimental INDOFLOODS severity model endpoints

The backend exposes `POST /severity-predictions` for explicit feature inputs and `GET /severity-predictions/auto/{district_id}` for a historical-gauge-based example. Both classify severity among recorded flood events as `Flood` or `Severe Flood`. They do **not** predict whether a flood will occur and are not operational warnings. Current rainfall and river readings are not model inputs; the automatic route uses static features from the nearest historical gauge, which may not represent the district's catchment.

### Artifact, feature schema, and compatibility

The loader in `app/severity_model.py` expects `backend/models/flood_severity_random_forest_28features.joblib` and a 28-field input schema. The repository also contains another artifact, while older README text and `backend/models/README.md` named the unsuffixed artifact and claimed 38 fields. Treat the checked-in artifacts and evaluation claims as unverified until the model owner supplies provenance, training code, and the exact training environment.

A local request to the automatic severity endpoint produced scikit-learn warnings that the artifact was saved with version `1.6.1` but the active environment used `1.9.1`; loading then failed with `AttributeError: Can't get attribute '_RemainderColsList'`. Therefore the model endpoint is currently **not working in this environment**. The broad dependency range in `pyproject.toml` does not guarantee compatibility with the artifact.

`joblib` uses pickle-based loading, which can execute code. Load an artifact only after its provenance and checksum are trusted, and use the matching, documented training environment. Do not use `check_models.py` casually: it loads every `.joblib` file it finds.

Do not interpret either model probability as a calibrated flood-occurrence probability. The target is severity conditional on a recorded flood event, and the output is not for emergency decisions. Reconcile the artifact, feature schema, training/evaluation procedure, and documentation before enabling this for users.
## Official CWC district forecast coverage

The GET /flood-forecast/cwc/{district_id} endpoint reads the Central Water Commission Advisory Flood Forecast portal's published station table and returns only forecast stations whose reported state/district match the selected Karnataka district (with explicit source-name aliases). It carries CWC's own seven-day station forecast values and condition labels, plus the station's published warning, danger, and highest-flood levels. It does not convert those values into app-created Low/Medium/High classes. Districts without a matching station return coverage: not_covered; this is not a low-risk result. The source table is cached in memory for three minutes and is not copied into the repository.

Station forecasts are not district-wide guarantees. Source timestamps are preserved as published; observations older than one day are marked stale in the response. Follow the CWC portal and NDMA SACHET for official public warnings. See the CWC Advisory Flood Forecast (https://aff.india-water.gov.in/) and the CWC appraisal report (https://cwc.gov.in/sites/default/files/appraisal-report-2024-publicationcompressed.pdf) for the forecasting context.

## Official public alert feed

`GET /alerts/official` relays flood-related alert headlines from the NDMA SACHET public CAP alert feed. For candidate headlines, the backend checks the linked CAP record and returns only public, actual alerts whose effective/expiry window is current. It matches the CAP headline and area descriptions against Karnataka district names and documented source-name aliases; without `district_id`, it returns matches for Karnataka or any catalog district. Text matching can miss alerts whose CAP area is expressed only by codes or in another language, so this is not a complete local alert service. The result links each alert to its SACHET CAP record and includes issue/expiry times and feed retrieval time. If a candidate CAP record cannot be checked, the response reports a partial result. The backend caches the source response for three minutes.

The Alerts page also uses the GloFAS forecast endpoint to show a separate selected-district Normal/Medium/High river-flow advisory. That advisory is experimental and does not send notifications. This SACHET endpoint does not infer flood risk from rainfall or river discharge, assign its own severity, send notifications, or establish that an area is safe when no matching headline appears. Users should check [NDMA SACHET](https://sachet.ndma.gov.in/) and local authorities for current warnings.
