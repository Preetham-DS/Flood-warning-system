/**
 * Mock service layer. Every function here mimics an async API call so it can be
 * swapped for real fetch / server-function calls later without touching the UI.
 */
import { districts, getDistrict, type District, type RiskLevel } from "./karnataka";

const delay = <T>(value: T, ms = 220) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

/* ------------------------------- predictions ------------------------------ */

export interface PredictionPoint {
  label: string;
  hour: number;
  probability: number;
}

export interface PredictionFactor {
  key: string;
  influence: number;
}

export interface Prediction {
  districtId: string;
  probability: number;
  risk: RiskLevel;
  window: string;
  series: PredictionPoint[];
  factors: PredictionFactor[];
  confidence: number;
}

const riskFromProbability = (p: number): RiskLevel =>
  p >= 85 ? "CRITICAL" : p >= 65 ? "HIGH" : p >= 35 ? "MODERATE" : "LOW";

export function buildPrediction(d: District): Prediction {
  const dir = d.trend === "increasing" ? 1 : d.trend === "decreasing" ? -1 : 0;
  const steps = [0, 3, 6, 12, 18, 24];
  const curve = [0, 4, 8, 11, 13, 12];
  const series = steps.map((hour, i) => ({
    label: hour === 0 ? "Now" : `+${hour}h`,
    hour,
    probability: Math.max(
      4,
      Math.min(99, Math.round(d.probability + dir * curve[i]! - (dir === 0 ? i : 0))),
    ),
  }));
  return {
    districtId: d.id,
    probability: d.probability,
    risk: d.risk,
    window: d.riskWindow,
    confidence: 74 + (d.probability % 11),
    series,
    factors: [
      { key: "currentRainfall", influence: Math.min(96, d.conditions.rainfallMm * 0.75 + 12) },
      {
        key: "forecastRainfall",
        influence: Math.min(94, d.conditions.forecastRainfallMm * 0.6 + 10),
      },
      { key: "previousRainfall", influence: Math.min(88, d.conditions.previousRainfallMm * 0.6) },
      { key: "waterLevel", influence: Math.min(92, d.conditions.waterLevelM * 17) },
      { key: "soilMoisture", influence: d.conditions.soilMoisturePct },
      { key: "historicalPattern", influence: 35 + (d.probability % 25) },
      { key: "terrain", influence: 28 + (d.conditions.waterLevelM * 6) },
    ].map((f) => ({ ...f, influence: Math.round(f.influence) })),
  };
}

export const fetchPrediction = (districtId: string) => {
  const d = getDistrict(districtId) ?? districts[0]!;
  return delay(buildPrediction(d));
};

/** 6-hour timeline used by "My Area". */
export function buildTimeline(d: District) {
  const dir = d.trend === "increasing" ? 1 : d.trend === "decreasing" ? -1 : 0;
  return [0, 2, 4, 6].map((h, i) => {
    const p = Math.max(5, Math.min(98, d.probability + dir * i * 6));
    return { label: h === 0 ? "Now" : `+${h}h`, probability: Math.round(p), risk: riskFromProbability(p) };
  });
}

/* ---------------------------------- alerts -------------------------------- */

export type AlertSeverity = "ADVISORY" | "WARNING" | "CRITICAL";
export type AlertStatus = "active" | "resolved";

export interface FloodAlert {
  id: string;
  severity: AlertSeverity;
  risk: RiskLevel;
  districtId: string;
  areaEn: string;
  areaKn: string;
  issuedAt: string;
  reasonKey: string;
  timeframeEn: string;
  timeframeKn: string;
  status: AlertStatus;
  probability: number;
}

export const alerts: FloodAlert[] = [
  {
    id: "al-1",
    severity: "CRITICAL",
    risk: "CRITICAL",
    districtId: "udupi",
    areaEn: "Kundapura, Udupi",
    areaKn: "ಕುಂದಾಪುರ, ಉಡುಪಿ",
    issuedAt: "10:42 AM",
    reasonKey: "reason.extremeRain",
    timeframeEn: "Within 2 hours",
    timeframeKn: "2 ಗಂಟೆಗಳ ಒಳಗೆ",
    status: "active",
    probability: 91,
  },
  {
    id: "al-2",
    severity: "WARNING",
    risk: "HIGH",
    districtId: "hosur",
    areaEn: "Hosur border area",
    areaKn: "ಹೊಸೂರು ಗಡಿ ಪ್ರದೇಶ",
    issuedAt: "10:15 AM",
    reasonKey: "reason.risingWater",
    timeframeEn: "2–4 hours",
    timeframeKn: "2–4 ಗಂಟೆ",
    status: "active",
    probability: 82,
  },
  {
    id: "al-3",
    severity: "WARNING",
    risk: "HIGH",
    districtId: "shivamogga",
    areaEn: "Bhadravathi, Shivamogga",
    areaKn: "ಭದ್ರಾವತಿ, ಶಿವಮೊಗ್ಗ",
    issuedAt: "09:38 AM",
    reasonKey: "reason.reservoir",
    timeframeEn: "3–6 hours",
    timeframeKn: "3–6 ಗಂಟೆ",
    status: "active",
    probability: 76,
  },
  {
    id: "al-4",
    severity: "ADVISORY",
    risk: "MODERATE",
    districtId: "bengaluru-rural",
    areaEn: "Hoskote, Bengaluru Rural",
    areaKn: "ಹೊಸಕೋಟೆ, ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
    issuedAt: "09:05 AM",
    reasonKey: "reason.drainage",
    timeframeEn: "8–12 hours",
    timeframeKn: "8–12 ಗಂಟೆ",
    status: "active",
    probability: 48,
  },
  {
    id: "al-5",
    severity: "ADVISORY",
    risk: "MODERATE",
    districtId: "mysuru",
    areaEn: "Mysuru city",
    areaKn: "ಮೈಸೂರು ನಗರ",
    issuedAt: "Yesterday, 06:20 PM",
    reasonKey: "reason.soil",
    timeframeEn: "Closed",
    timeframeKn: "ಮುಗಿದಿದೆ",
    status: "resolved",
    probability: 38,
  },
  {
    id: "al-6",
    severity: "WARNING",
    risk: "HIGH",
    districtId: "kodagu",
    areaEn: "Madikeri, Kodagu",
    areaKn: "ಮಡಿಕೇರಿ, ಕೊಡಗು",
    issuedAt: "Yesterday, 02:10 PM",
    reasonKey: "reason.landslide",
    timeframeEn: "Closed",
    timeframeKn: "ಮುಗಿದಿದೆ",
    status: "resolved",
    probability: 71,
  },
];

export const fetchAlerts = () => delay(alerts);

/* ------------------------------- notifications ---------------------------- */

export interface AppNotification {
  id: string;
  kind: "critical" | "warning" | "advisory" | "info";
  titleKey: string;
  bodyKey: string;
  areaEn: string;
  areaKn: string;
  time: string;
  probability?: number;
  read: boolean;
  alertId?: string;
}

export const initialNotifications: AppNotification[] = [
  {
    id: "n-1",
    kind: "critical",
    titleKey: "notif.criticalTitle",
    bodyKey: "notif.criticalBody",
    areaEn: "Your area — Udupi",
    areaKn: "ನಿಮ್ಮ ಪ್ರದೇಶ — ಉಡುಪಿ",
    time: "10:42 AM",
    probability: 84,
    read: false,
    alertId: "al-1",
  },
  {
    id: "n-2",
    kind: "warning",
    titleKey: "notif.risingTitle",
    bodyKey: "notif.risingBody",
    areaEn: "Your district",
    areaKn: "ನಿಮ್ಮ ಜಿಲ್ಲೆ",
    time: "09:15 AM",
    probability: 68,
    read: false,
    alertId: "al-2",
  },
  {
    id: "n-3",
    kind: "info",
    titleKey: "notif.weatherTitle",
    bodyKey: "notif.weatherBody",
    areaEn: "Coastal Karnataka",
    areaKn: "ಕರಾವಳಿ ಕರ್ನಾಟಕ",
    time: "08:30 AM",
    read: true,
  },
];

/* --------------------------------- community ------------------------------ */

export type ReportType =
  | "floodedRoad"
  | "risingWater"
  | "blockedDrainage"
  | "fallenTree"
  | "damagedInfra"
  | "peopleNeedHelp"
  | "other";

export interface CommunityReport {
  id: string;
  type: ReportType;
  areaEn: string;
  areaKn: string;
  districtId: string;
  descriptionEn: string;
  descriptionKn: string;
  minutesAgo: number;
  confirmations: number;
  confirmedByMe: boolean;
  verified: boolean;
}

export const initialReports: CommunityReport[] = [
  {
    id: "r-1",
    type: "floodedRoad",
    areaEn: "Electronic City, Bengaluru Urban",
    areaKn: "ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ, ಬೆಂಗಳೂರು ನಗರ",
    districtId: "bengaluru-urban",
    descriptionEn: "Waterlogging knee-deep near the service road underpass. Two-wheelers unable to pass.",
    descriptionKn: "ಸೇವಾ ರಸ್ತೆಯ ಕೆಳಸೇತುವೆ ಬಳಿ ಮೊಣಕಾಲಿನವರೆಗೆ ನೀರು ನಿಂತಿದೆ. ದ್ವಿಚಕ್ರ ವಾಹನಗಳು ಹೋಗಲು ಸಾಧ್ಯವಿಲ್ಲ.",
    minutesAgo: 12,
    confirmations: 7,
    confirmedByMe: false,
    verified: true,
  },
  {
    id: "r-2",
    type: "risingWater",
    areaEn: "Kundapura, Udupi",
    areaKn: "ಕುಂದಾಪುರ, ಉಡುಪಿ",
    districtId: "udupi",
    descriptionEn: "River water has crossed the bund near the fishing jetty and is entering the lane.",
    descriptionKn: "ಮೀನುಗಾರಿಕಾ ಜಟ್ಟಿ ಬಳಿ ನದಿ ನೀರು ಒಡ್ಡು ದಾಟಿ ಗಲ್ಲಿಗೆ ನುಗ್ಗುತ್ತಿದೆ.",
    minutesAgo: 26,
    confirmations: 14,
    confirmedByMe: false,
    verified: true,
  },
  {
    id: "r-3",
    type: "blockedDrainage",
    areaEn: "Bhadravathi, Shivamogga",
    areaKn: "ಭದ್ರಾವತಿ, ಶಿವಮೊಗ್ಗ",
    districtId: "shivamogga",
    descriptionEn: "Storm-water drain blocked with debris; water backing up into the market street.",
    descriptionKn: "ಮಳೆನೀರು ಚರಂಡಿ ಕಸದಿಂದ ಕಟ್ಟಿಕೊಂಡಿದೆ; ನೀರು ಮಾರುಕಟ್ಟೆ ರಸ್ತೆಗೆ ಹಿಂತಿರುಗುತ್ತಿದೆ.",
    minutesAgo: 48,
    confirmations: 5,
    confirmedByMe: false,
    verified: false,
  },
  {
    id: "r-4",
    type: "fallenTree",
    areaEn: "Madikeri, Kodagu",
    areaKn: "ಮಡಿಕೇರಿ, ಕೊಡಗು",
    districtId: "kodagu",
    descriptionEn: "Large tree down across the ghat road after heavy rain. Traffic diverted.",
    descriptionKn: "ಭಾರೀ ಮಳೆಯ ನಂತರ ಘಾಟ್ ರಸ್ತೆಗೆ ದೊಡ್ಡ ಮರ ಬಿದ್ದಿದೆ. ಸಂಚಾರ ಬದಲಾಗಿದೆ.",
    minutesAgo: 95,
    confirmations: 9,
    confirmedByMe: false,
    verified: true,
  },
  {
    id: "r-5",
    type: "peopleNeedHelp",
    areaEn: "Manvi, Raichur",
    areaKn: "ಮಾನ್ವಿ, ರಾಯಚೂರು",
    districtId: "raichur",
    descriptionEn: "Four families on low-lying farmland need help moving livestock to higher ground.",
    descriptionKn: "ತಗ್ಗು ಪ್ರದೇಶದ ನಾಲ್ಕು ಕುಟುಂಬಗಳಿಗೆ ಜಾನುವಾರುಗಳನ್ನು ಎತ್ತರದ ಸ್ಥಳಕ್ಕೆ ಸ್ಥಳಾಂತರಿಸಲು ಸಹಾಯ ಬೇಕು.",
    minutesAgo: 140,
    confirmations: 21,
    confirmedByMe: false,
    verified: true,
  },
];

/* -------------------------------- emergency ------------------------------- */

export interface EmergencyContact {
  id: string;
  labelKey: string;
  number: string;
  noteKey: string;
}

export const emergencyContacts: EmergencyContact[] = [
  { id: "c-1", labelKey: "em.stateControlRoom", number: "1XX-XXX-0100", noteKey: "em.demoNumber" },
  { id: "c-2", labelKey: "em.districtControlRoom", number: "1XX-XXX-0110", noteKey: "em.demoNumber" },
  { id: "c-3", labelKey: "em.disasterResponse", number: "1XX-XXX-0120", noteKey: "em.demoNumber" },
  { id: "c-4", labelKey: "em.medical", number: "1XX-XXX-0130", noteKey: "em.demoNumber" },
  { id: "c-5", labelKey: "em.fireRescue", number: "1XX-XXX-0140", noteKey: "em.demoNumber" },
];

export interface SafeLocation {
  id: string;
  nameEn: string;
  nameKn: string;
  typeKey: "shelter" | "school" | "communityCentre" | "reliefCentre";
  distanceKm: number;
  capacity: number;
  districtId: string;
}

export const safeLocations: SafeLocation[] = [
  { id: "s-1", nameEn: "Taluk Relief Centre", nameKn: "ತಾಲೂಕು ಪರಿಹಾರ ಕೇಂದ್ರ", typeKey: "reliefCentre", distanceKm: 1.2, capacity: 400, districtId: "udupi" },
  { id: "s-2", nameEn: "Government High School", nameKn: "ಸರ್ಕಾರಿ ಪ್ರೌಢಶಾಲೆ", typeKey: "school", distanceKm: 2.0, capacity: 250, districtId: "udupi" },
  { id: "s-3", nameEn: "Gram Panchayat Community Hall", nameKn: "ಗ್ರಾಮ ಪಂಚಾಯತ್ ಸಮುದಾಯ ಭವನ", typeKey: "communityCentre", distanceKm: 3.4, capacity: 180, districtId: "hosur" },
  { id: "s-4", nameEn: "Municipal Cyclone Shelter", nameKn: "ಪೌರ ಚಂಡಮಾರುತ ಆಶ್ರಯ", typeKey: "shelter", distanceKm: 4.6, capacity: 600, districtId: "dakshina-kannada" },
];

/* --------------------------------- insights ------------------------------- */

export const rainfallTrend = [
  { day: "Mon", rainfall: 24, average: 30 },
  { day: "Tue", rainfall: 41, average: 32 },
  { day: "Wed", rainfall: 58, average: 34 },
  { day: "Thu", rainfall: 76, average: 35 },
  { day: "Fri", rainfall: 94, average: 37 },
  { day: "Sat", rainfall: 118, average: 38 },
  { day: "Today", rainfall: 132, average: 40 },
];

export const waterLevelTrend = [
  { time: "6 days", level: 2.1 },
  { time: "5 days", level: 2.4 },
  { time: "4 days", level: 2.6 },
  { time: "3 days", level: 3.0 },
  { time: "2 days", level: 3.3 },
  { time: "Yesterday", level: 3.6 },
  { time: "Today", level: 3.8 },
];

export const seasonalPattern = [
  { month: "Jan", rainfall: 4, floodEvents: 0 },
  { month: "Feb", rainfall: 6, floodEvents: 0 },
  { month: "Mar", rainfall: 12, floodEvents: 0 },
  { month: "Apr", rainfall: 38, floodEvents: 1 },
  { month: "May", rainfall: 96, floodEvents: 2 },
  { month: "Jun", rainfall: 268, floodEvents: 5 },
  { month: "Jul", rainfall: 412, floodEvents: 9 },
  { month: "Aug", rainfall: 356, floodEvents: 8 },
  { month: "Sep", rainfall: 188, floodEvents: 4 },
  { month: "Oct", rainfall: 142, floodEvents: 3 },
  { month: "Nov", rainfall: 54, floodEvents: 1 },
  { month: "Dec", rainfall: 14, floodEvents: 0 },
];

export const historicalAbovePct = 34;

export const systemStatus = [
  { key: "status.weather", state: "connected" as const },
  { key: "status.rainfall", state: "connected" as const },
  { key: "status.waterLevel", state: "connected" as const },
  { key: "status.aiEngine", state: "running" as const },
  { key: "status.community", state: "available" as const },
];
