# Offline high-flow proxy experiment

This folder contains an offline training/evaluation experiment, separate from
the API's prediction routes and user-facing warning UI. It predicts a narrow
research target from CWC daily discharge history:

> Does this gauge's daily maximum discharge reach its own training-period
> 95th percentile on any of the next three complete calendar days?

That is a **high-flow proxy**, not a flood-occurrence label, official warning
threshold, calibrated probability, or operational warning. The model is only
evaluated for six named gauge stations; it does not cover all Karnataka
districts. Its forecast origin is after the station-day discharge observation
is available; it is not an intraday forecast.

## Data source

The source is CWC's [River Discharge (Manual - Daily) dataset](https://nwdp.nwic.gov.in/dataset/river-discharge-manual-dailly-central-water-commission-cwc),
resource `f95150ea-c8fc-4740-8815-d9c34c9d53a3` (Karnataka, 2001–2025). Its
discharge field is in cubic metres per second (`m3/s`). The resource metadata
currently labels the license **Other (Open)** without detailed redistribution
terms. This experiment fetches records into memory by default and does not
include a copy of the dataset. Confirm NWIC terms before publishing or caching
the data or a derivative artifact.

Included pilot gauges:

- Yadgir
- Huvinhedigi
- Sadalga (Seasonal)
- Saigaon
- SANTEGULI
- YENNEHOLE

## Method

- Aggregate multiple readings on one station/date to the daily maximum.
- Use records through 2018-12-31 to calculate each station's nearest-rank 95th
  percentile. Stations with fewer than 365 training days are excluded.
- Train on forecast origins whose complete three-day target window ends by
  2018-12-31; test on origins from 2019 onward. Require the origin day plus
  seven prior complete days and complete three-day future windows, excluding
  dates around data gaps instead of treating missing readings as zero.
- Fit a pooled logistic-regression classifier with station one-hot features,
  normalized flow lags/rolling features, and day-of-year seasonality. Compare it
  with a simple persistence baseline that flags a day when current discharge is
  already at or above the station's training q95.
- Report precision, recall, F1, balanced accuracy, average precision, ROC AUC,
  and confusion matrices. The model is not calibrated. The app exposes it only
  through a research-only retrospective replay endpoint. The user-facing
  Predictions page does not call or display this replay; it remains unavailable
  until a suitable flood-occurrence model is trained and evaluated.

## Run

Install the backend's declared dependencies in its virtual environment, if they
are not already installed. From the repository root in PowerShell, fetch the
six station series directly from NWDP and print the report:

```powershell
backend/.venv/Scripts/python.exe backend/training/high_flow_proxy.py --fetch-api
```

Optionally save a report outside the repository, for example:

```powershell
backend/.venv/Scripts/python.exe backend/training/high_flow_proxy.py --fetch-api --output "$env:TEMP\high-flow-proxy-report.json"
```

To replay one held-out historical case after fitting on data through 2018,
pass both a station and the final observed day used as the forecast origin:

```powershell
backend/.venv/Scripts/python.exe backend/training/high_flow_proxy.py --fetch-api --replay-station Huvinhedigi --replay-origin-date 2019-08-10
```

The report includes the model score, the predicted high-flow proxy, and the
observed proxy outcome for the following three complete days. This is a
historical backtest example, not a current forecast; the score is not a
calibrated probability and the target is not a flood label. Both replay
arguments are required together, and the selected date must have complete
lookback and outcome records in the held-out period.

For an already downloaded CWC CSV, use:

```powershell
backend/.venv/Scripts/python.exe backend/training/high_flow_proxy.py --input "C:\path\to\cwc-karnataka-discharge.csv"
```

The CSV must contain `Station`, `Data Acquisition Time` in `dd-MM-yyyy HH:mm`
format, and `Manual Daily River Water Discharge (m3/sec)`. Use `--stations`
followed by exact station names to run a smaller subset. The default training
cutoff is `2018-12-31`.

## Interpretation and limits

- High discharge is not synonymous with flooding. The q95 target is a
  data-derived proxy and can reflect seasonality or a station's normal flow
  regime. It must not be relabeled Low/Medium/High flood risk.
- A persistence baseline can score well because high flows tend to last several
  days. Its result is not evidence that rainfall-based flood prediction works.
- No rainfall feature is used. The available rainfall telemetry files are
  sparse and have ambiguous missing/dry-hour semantics; the CWC hourly level
  data audit also found repeated values and extreme outliers at checked sites.
- This single chronological holdout does not establish performance under
  different gauges, unseen locations, or future seasons. No model artifact is
  saved or loaded. The API imports the training helpers to generate historical
  replay results; it does not expose a live prediction route for this model.
- CWC's official station warning/danger levels are water-stage thresholds. They
  are intentionally not applied to these discharge values (`m3/s`), which are
  a different measurement and cannot be converted without station-specific
  rating curves and compatible metadata.

## Karnataka event-label audit

[`KARNATAKA_EVENT_LABEL_AUDIT.md`](KARNATAKA_EVENT_LABEL_AUDIT.md) documents a
curated positive-event catalog from CWC Annual Reports 2019-20, 2020-21, and
2021-22, with station-name crosswalks to the V5 gauge split files and a
rainfall-coverage check. It contains 19 station-level extreme events, not a
complete training set: non-event dates are not labeled, rainfall is not
consistently catchment-matched, and a Deongaon event conflicts with the V5
inventory target. Do not train on the catalog by treating unlisted dates as
non-floods.
