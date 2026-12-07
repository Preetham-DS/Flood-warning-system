# Karnataka official flood-event label audit

This is a **positive-event catalog and crosswalk audit**, not a model-training table. It records station-level `Extreme Flood Situation` episodes explicitly listed in three Central Water Commission (CWC) annual reports. It does not label other dates or districts as flood-free.

## Catalog contents

[`data/karnataka_cwc_extreme_events_2019_2021.csv`](data/karnataka_cwc_extreme_events_2019_2021.csv) contains 19 station episodes:

- 13 from the 2019 flood season.
- 1 from 2020.
- 5 from 2021, including three separate Thoreshettahalli episodes.

The CWC reports classify these as **Extreme Flood Situation** at named monitoring/forecasting stations. That is a station-level category, not a district-wide inundation label. The dates are the reported event periods; they are not independent observations for every day in each period.

Primary sources:

- [CWC Annual Report 2019-20, printed pages 44-45](https://www.cwc.gov.in/sites/default/files/arcwc2019-20.pdf#page=52)
- [CWC Annual Report 2020-21, printed page 43](https://www.cwc.gov.in/sites/default/files/annual-report-2020-21.pdf#page=54)
- [CWC Annual Report 2021-22, printed page 40](https://www.cwc.gov.in/sites/default/files/annual-report-21-22.pdf)

## Crosswalk to V5 gauge data

Seven catalog stations have a direct name crosswalk to gauges in the V5 split files: Huvinahedgi, Sadalga, Gokak Falls, Shivamogga, Sakleshpur, Santeguli, and Deongaon Bridge. The V5 dataset uses spelling variants for Huvinhedigi, Shimoga, and Gokak falls; these are recorded in the CSV rather than silently normalized.

For the seven 2019-2020 event episodes with those crosswalks, I checked V5 feature rows for forecast origins one, two, and three days before each CWC event start. Eleven of the expected 21 station-origin rows exist:

| CWC event | Available pre-event V5 rows | V5 target values on available rows |
| --- | ---: | --- |
| Huvinahedgi, 2019-08-11 | 1 of 3 | `1` |
| Sadalga, 2019-08-07 | 2 of 3 | `1, 1` |
| Gokak Falls, 2019-08-06 | 0 of 3 | none |
| Shivamogga, 2019-08-07 | 2 of 3 | `1, 1` |
| Sakleshpur, 2019-08-08 | 3 of 3 | `1, 1, 1` |
| Santeguli, 2019-08-06 | 0 of 3 | none |
| Deongaon Bridge, 2020-10-17 | 3 of 3 | `0, 0, 0` |

The Deongaon rows are a direct label disagreement: CWC documents an extreme event, while V5's inventory-onset target is zero for those three origins. The V5 target and the CWC station-situation label are different label systems, but the disagreement means they must not be merged as if they were interchangeable. Seven of the 14 CWC events in 2019-2020 have no direct V5 gauge crosswalk. Although Santeguli also appears in the 2021 report, the V5 panel ends in 2020 and therefore has no rows for that 2021 event.

## Rainfall overlap in the supplied Karnataka files

- **Manual daily rainfall, 1991-2020:** at least one same-district observation appears within the 10 days before the event start for 4 of the 14 catalog episodes from 2019-2020: Sakleshpur and Thimmanahalli in Hassan, and Cholachguda and Mudhol in Bagalkote.
- **Hourly telemetry, 2021-2025:** records appear in the same district within the 10 days before 3 of the 5 2021 episodes: Thoreshettahalli (16 November: 53 readings from 2 stations; 21 November: 100 readings from 2 stations) and Pudunagara (14 November: 253 readings from 3 stations). No matching telemetry was found in the checked file before the 23 July Santeguli event or the 23 October Thoreshettahalli episode.

These are district/date matches only. They do not establish that a rainfall gauge lies in an event station's catchment or that the measurements form a complete areal rainfall series.

## Decision

This catalog improves traceability and provides official positive examples, but it is **not enough to train or validate** a selected-district flood-occurrence/severity model:

- It contains 19 station episodes and no verified non-event days.
- It includes only Extreme events; dated Above Normal and Severe periods are not included.
- Several events lack direct gauge-to-feature matches; rainfall coverage is sparse or only district-matched.
- The V5 event-onset labels disagree with the CWC extreme-event record for Deongaon.
- CWC station severity is not the same as district impact severity.

Do not train a binary model by treating unlisted dates or districts as confirmed negatives. The next data increment needs dated station-level status records (including non-event periods) with stable gauge IDs and rainfall coverage tied to the same stations or catchments. Until those are assembled, this catalog is suitable for auditing and case studies only, not a live prediction endpoint.

## Follow-up: daily CWC reports and a station-threshold route

The CWC Daily Flood Situation Reports and linked daily bulletins provide useful
positive status evidence, but they are not a complete station-day label table.
The 23 July 2021 report defines the categories by station water level: Above
Normal means the warning level is reached but danger level is not; Severe means
danger level is reached but the previous highest flood level is not; Extreme
means the previous highest flood level is reached or exceeded. Its summary
counts the stations in those categories and reports the total above warning
level. It does not enumerate stations below warning level as confirmed normal
observations. Therefore, a station omitted from a bulletin cannot safely be
assigned a negative label.

Sources:

- [CWC Daily Flood Situation Report, 23 July 2021](https://cwc.gov.in/sites/default/files/dfsitrepca-23072021.pdf), especially its flood-situation category definitions and Karnataka basin notes.
- [CWC Daily Flood Situation Report, 2 September 2021](https://cwc.gov.in/sites/default/files/dfsitrepca-02092021.pdf), which links the day-specific detailed flood bulletin and summarizes stations by category.

A potentially more systematic station-level research target is whether a
measured CWC gauge level reaches its **published station warning or danger
level** during a future time window. The NWDP CWC hourly river-level dataset
describes timestamped readings with station identifiers and exposes CSV/API
resources. A third-party collection of readings scraped from CWC's Flood
Forecast System additionally publishes a station table with warning/danger
thresholds and daily station readings; its author licenses that collection
under ODbL and asks users to credit CWC. This is a source candidate, not yet
validated for this project.

- [NWDP CWC hourly river-level dataset](https://nwdp.nwic.gov.in/en/dataset/river-water-level-telemetry-hourly-central-water-commission-cwc)
- [CWC Flood Forecast System reading collection and data dictionary](https://github.com/diagram-chasing/cwc-flood-forecasts)

A read-only lookup on 7 December 2026 of that collection's published station
index found matching records for the following existing pilot/event station
names. The thresholds below are the values in that current index snapshot,
not verified historical thresholds for the dates in the event catalog.

| Station | Station code | Type | Warning (m) | Danger (m) | Reported highest level (m) |
| --- | --- | --- | ---: | ---: | ---: |
| Huvinhedigi | `003-LKDHYD` | Base | 355.24 | 356.24 | 358.35 |
| THORESHETTAHALLI | `0042-CDBNG` | Base | 625.00 | 626.00 | 627.10 |
| PUDUNAGARA | `0047-CDBNG` | Base | 587.00 | 587.50 | 588.15 |
| Deongaon Bridge | `005-LKDHYD` | Level | 402.00 | 404.50 | 409.00 |
| Sadalga (Seasonal) | `007-UKDPUNE` | Base | 537.80 | 538.80 | 541.125 |
| Yadgir | `008-LKDHYD` | Base | 359.503 | 360.503 | 362.653 |
| Gokak | `008-UKDPUNE` | Base | 543.00 | 546.00 | 550.35 |
| Saigaon | `017-UGDHYD` | Base | 549.22 | 550.22 | 556.08 |
| SANTEGULI | `029CDBNG` | Base | 16.00 | 17.00 | 19.71 |
| YENNEHOLE | `030CDBNG` | Base | 22.00 | 23.00 | 26.05 |

Name matches are a coverage lead, not proof that these are the same gauges as
the annual-report stations or the earlier NWDP manual-discharge records. The
published index identifies 1,747 stations and includes coordinates and
threshold fields, but its data dictionary says threshold fields are not
populated for every station and documents source defects, including station
datum changes. Verify station identity, threshold history, and level datum
against CWC before deriving labels. The `Base`/`Level` types are the portal's
classification and should not be silently treated as a quality or coverage
rating.

Before using this alternative, audit Karnataka station coverage and stable
identifiers; verify the threshold datum matches the reading datum; filter
sentinel, implausible, duplicate, and sparse readings; and check each station
for datum shifts. The collection's own data dictionary reports sentinel values,
misplaced decimals, datum changes, and incomplete daily observation counts.
Only after these checks should station-day labels be derived from observed
water levels. Such labels would describe **station threshold exceedance**, not
district inundation or community impact. A district result would need a
defensible station-to-district/catchment mapping and sufficient monitored
coverage; rainfall would need to be spatially and temporally joined without
leakage. No model or prediction endpoint has been built from this candidate.
