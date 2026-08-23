/**
 * Minimal translation dictionary. Add a new language by adding a key to
 * `languages` and a column to each entry below.
 */
export type Lang = "en" | "kn";

export const languages: { code: Lang; label: string; nativeLabel: string }[] = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "kn", label: "Kannada", nativeLabel: "ಕನ್ನಡ" },
];

type Dict = Record<string, [string, string]>;

const dict: Dict = {
  // brand + nav
  "app.name": ["Karnataka Flood Watch", "ಕರ್ನಾಟಕ ಪ್ರವಾಹ ಎಚ್ಚರಿಕೆ"],
  "app.tagline": ["AI flood early warning & community response", "ಎಐ ಪ್ರವಾಹ ಮುನ್ಸೂಚನೆ ಮತ್ತು ಸಮುದಾಯ ಪ್ರತಿಕ್ರಿಯೆ"],
  "nav.home": ["Home", "ಮುಖಪುಟ"],
  "nav.map": ["Risk Map", "ಅಪಾಯ ನಕ್ಷೆ"],
  "nav.predictions": ["Predictions", "ಮುನ್ಸೂಚನೆ"],
  "nav.alerts": ["Alerts", "ಎಚ್ಚರಿಕೆಗಳು"],
  "nav.myArea": ["My Area", "ನನ್ನ ಪ್ರದೇಶ"],
  "nav.community": ["Community", "ಸಮುದಾಯ"],
  "nav.emergency": ["Emergency", "ತುರ್ತು"],
  "nav.insights": ["Insights", "ಮಾಹಿತಿ"],
  "nav.about": ["About", "ಬಗ್ಗೆ"],
  "nav.menu": ["Menu", "ಮೆನು"],
  "nav.more": ["More", "ಇನ್ನಷ್ಟು"],
  "nav.sections": ["Sections", "ವಿಭಾಗಗಳು"],

  // common
  "common.demoData": ["Demonstration data — not real-time", "ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಮಾಹಿತಿ — ನೈಜ ಸಮಯದ್ದಲ್ಲ"],
  "common.demoBadge": ["DEMO DATA", "ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಮಾಹಿತಿ"],
  "common.updated": ["Updated", "ನವೀಕರಿಸಲಾಗಿದೆ"],
  "common.minutesAgo": ["minutes ago", "ನಿಮಿಷಗಳ ಹಿಂದೆ"],
  "common.viewPrediction": ["View Detailed Prediction", "ವಿವರವಾದ ಮುನ್ಸೂಚನೆ ನೋಡಿ"],
  "common.viewLocation": ["View Location", "ಸ್ಥಳ ನೋಡಿ"],
  "common.close": ["Close", "ಮುಚ್ಚಿ"],
  "common.select": ["Select", "ಆಯ್ಕೆ ಮಾಡಿ"],
  "common.change": ["Change", "ಬದಲಾಯಿಸಿ"],
  "common.save": ["Save", "ಉಳಿಸಿ"],
  "common.cancel": ["Cancel", "ರದ್ದುಮಾಡಿ"],
  "common.listen": ["Listen", "ಕೇಳಿ"],
  "common.stop": ["Stop", "ನಿಲ್ಲಿಸಿ"],
  "common.loading": ["Loading…", "ಲೋಡ್ ಆಗುತ್ತಿದೆ…"],
  "common.none": ["Nothing to show right now.", "ಈಗ ತೋರಿಸಲು ಏನೂ ಇಲ್ಲ."],
  "common.probability": ["Flood probability", "ಪ್ರವಾಹ ಸಾಧ್ಯತೆ"],
  "common.riskLevel": ["Risk level", "ಅಪಾಯ ಮಟ್ಟ"],
  "common.trend": ["Risk trend", "ಅಪಾಯದ ಪ್ರವೃತ್ತಿ"],
  "common.district": ["District", "ಜಿಲ್ಲೆ"],
  "common.taluk": ["Taluk", "ತಾಲೂಕು"],
  "common.village": ["Village / Area", "ಗ್ರಾಮ / ಪ್ರದೇಶ"],
  "common.karnataka": ["Karnataka", "ಕರ್ನಾಟಕ"],
  "common.back": ["Back", "ಹಿಂದೆ"],

  // risk levels + trends
  "risk.LOW": ["LOW RISK", "ಕಡಿಮೆ ಅಪಾಯ"],
  "risk.MODERATE": ["MODERATE RISK", "ಮಧ್ಯಮ ಅಪಾಯ"],
  "risk.HIGH": ["HIGH RISK", "ಹೆಚ್ಚಿನ ಅಪಾಯ"],
  "risk.CRITICAL": ["CRITICAL RISK", "ತೀವ್ರ ಅಪಾಯ"],
  "risk.short.LOW": ["LOW", "ಕಡಿಮೆ"],
  "risk.short.MODERATE": ["MODERATE", "ಮಧ್ಯಮ"],
  "risk.short.HIGH": ["HIGH", "ಹೆಚ್ಚು"],
  "risk.short.CRITICAL": ["CRITICAL", "ತೀವ್ರ"],
  "trend.increasing": ["Increasing", "ಹೆಚ್ಚಾಗುತ್ತಿದೆ"],
  "trend.stable": ["Stable", "ಸ್ಥಿರವಾಗಿದೆ"],
  "trend.decreasing": ["Decreasing", "ಕಡಿಮೆಯಾಗುತ್ತಿದೆ"],

  // conditions
  "cond.rainfall": ["Rainfall (24h)", "ಮಳೆ (24 ಗಂಟೆ)"],
  "cond.waterLevel": ["Water level", "ನೀರಿನ ಮಟ್ಟ"],
  "cond.forecast": ["Forecast rainfall", "ಮುನ್ಸೂಚಿತ ಮಳೆ"],
  "cond.soil": ["Soil moisture", "ಮಣ್ಣಿನ ತೇವಾಂಶ"],
  "cond.temp": ["Temperature", "ತಾಪಮಾನ"],
  "cond.humidity": ["Humidity", "ಆರ್ದ್ರತೆ"],
  "cond.previousRain": ["Previous rainfall", "ಹಿಂದಿನ ಮಳೆ"],

  // home
  "home.title": ["Am I safe?", "ನಾನು ಸುರಕ್ಷಿತವಾಗಿದ್ದೇನೆಯೇ?"],
  "home.yourLocation": ["Your location", "ನಿಮ್ಮ ಸ್ಥಳ"],
  "home.currentRisk": ["CURRENT FLOOD RISK", "ಪ್ರಸ್ತುತ ಪ್ರವಾಹ ಅಪಾಯ"],
  "home.risingNext3": ["Risk increasing over the next 3 hours", "ಮುಂದಿನ 3 ಗಂಟೆಗಳಲ್ಲಿ ಅಪಾಯ ಹೆಚ್ಚಾಗುತ್ತಿದೆ"],
  "home.stableNext3": ["Risk is steady over the next 3 hours", "ಮುಂದಿನ 3 ಗಂಟೆಗಳಲ್ಲಿ ಅಪಾಯ ಸ್ಥಿರವಾಗಿದೆ"],
  "home.fallingNext3": ["Risk easing over the next 3 hours", "ಮುಂದಿನ 3 ಗಂಟೆಗಳಲ್ಲಿ ಅಪಾಯ ಕಡಿಮೆಯಾಗುತ್ತಿದೆ"],
  "home.keyConditions": ["Key conditions in your area", "ನಿಮ್ಮ ಪ್ರದೇಶದ ಮುಖ್ಯ ಸ್ಥಿತಿಗಳು"],
  "home.whatToDo": ["What should you do?", "ನೀವು ಏನು ಮಾಡಬೇಕು?"],
  "home.mapTitle": ["Flood risk across Karnataka", "ಕರ್ನಾಟಕದಾದ್ಯಂತ ಪ್ರವಾಹ ಅಪಾಯ"],
  "home.mapHelp": ["Tap a district to see its risk details.", "ವಿವರ ನೋಡಲು ಜಿಲ್ಲೆಯನ್ನು ಒತ್ತಿ."],
  "home.openMap": ["Open full risk map", "ಪೂರ್ಣ ಅಪಾಯ ನಕ್ಷೆ ತೆರೆಯಿರಿ"],
  "home.quickActions": ["Quick actions", "ತ್ವರಿತ ಕ್ರಮಗಳು"],
  "home.explainerTitle": ["More than a weather app", "ಹವಾಮಾನ ಆ್ಯಪ್‌ಗಿಂತ ಹೆಚ್ಚು"],
  "home.explainerBody": [
    "A weather app tells you it is raining. This system combines rainfall, water levels, soil conditions, terrain and past floods to predict what may happen next — and tells you what to do.",
    "ಹವಾಮಾನ ಆ್ಯಪ್ ಮಳೆ ಬರುತ್ತಿದೆ ಎಂದಷ್ಟೇ ಹೇಳುತ್ತದೆ. ಈ ವ್ಯವಸ್ಥೆ ಮಳೆ, ನೀರಿನ ಮಟ್ಟ, ಮಣ್ಣಿನ ಸ್ಥಿತಿ, ಭೂಪ್ರದೇಶ ಮತ್ತು ಹಿಂದಿನ ಪ್ರವಾಹಗಳನ್ನು ಸೇರಿಸಿ ಮುಂದೆ ಏನಾಗಬಹುದು ಎಂದು ಊಹಿಸಿ, ನೀವು ಏನು ಮಾಡಬೇಕೆಂದೂ ತಿಳಿಸುತ್ತದೆ.",
  ],

  // advice
  "advice.LOW": [
    "No flood danger is expected right now. Stay aware of weather updates and keep emergency numbers handy.",
    "ಸದ್ಯಕ್ಕೆ ಪ್ರವಾಹದ ಅಪಾಯವಿಲ್ಲ. ಹವಾಮಾನ ಮಾಹಿತಿಯನ್ನು ಗಮನಿಸುತ್ತಿರಿ ಮತ್ತು ತುರ್ತು ಸಂಖ್ಯೆಗಳನ್ನು ಹತ್ತಿರವಿಟ್ಟುಕೊಳ್ಳಿ.",
  ],
  "advice.MODERATE": [
    "Flood risk is increasing. Stay informed, avoid low-lying roads during heavy rain, and keep important documents in a safe place.",
    "ಪ್ರವಾಹದ ಅಪಾಯ ಹೆಚ್ಚಾಗುತ್ತಿದೆ. ಮಾಹಿತಿ ಪಡೆಯುತ್ತಿರಿ, ಭಾರೀ ಮಳೆಯ ಸಮಯದಲ್ಲಿ ತಗ್ಗು ಪ್ರದೇಶದ ರಸ್ತೆಗಳನ್ನು ತಪ್ಪಿಸಿ, ಮುಖ್ಯ ದಾಖಲೆಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿಡಿ.",
  ],
  "advice.HIGH": [
    "Flood risk is high in your area. Avoid low-lying locations, avoid unnecessary travel, keep essential items ready, and monitor official warnings.",
    "ನಿಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ ಪ್ರವಾಹದ ಅಪಾಯ ಹೆಚ್ಚಾಗಿದೆ. ತಗ್ಗು ಪ್ರದೇಶಗಳಿಗೆ ಹೋಗಬೇಡಿ, ಅನಗತ್ಯ ಪ್ರಯಾಣ ಬೇಡ, ಅಗತ್ಯ ವಸ್ತುಗಳನ್ನು ಸಿದ್ಧವಾಗಿಟ್ಟುಕೊಳ್ಳಿ ಮತ್ತು ಅಧಿಕೃತ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಗಮನಿಸಿ.",
  ],
  "advice.CRITICAL": [
    "Immediate flood danger may be present. Move to a safer location and follow official emergency instructions.",
    "ತಕ್ಷಣದ ಪ್ರವಾಹ ಅಪಾಯ ಇರಬಹುದು. ದಯವಿಟ್ಟು ಸುರಕ್ಷಿತ ಸ್ಥಳಕ್ಕೆ ತೆರಳಿ ಮತ್ತು ಅಧಿಕೃತ ತುರ್ತು ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ.",
  ],

  // map page
  "map.title": ["Karnataka Risk Map", "ಕರ್ನಾಟಕ ಅಪಾಯ ನಕ್ಷೆ"],
  "map.subtitle": ["District-level flood risk with rivers and monitored locations.", "ನದಿಗಳು ಮತ್ತು ಗಮನಿಸಿದ ಸ್ಥಳಗಳ ಸಹಿತ ಜಿಲ್ಲಾ ಮಟ್ಟದ ಪ್ರವಾಹ ಅಪಾಯ."],
  "map.legend": ["Risk legend", "ಅಪಾಯ ಸೂಚಿ"],
  "map.selectPrompt": ["Select a district on the map", "ನಕ್ಷೆಯಲ್ಲಿ ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ"],
  "map.selectHelp": ["Details for the chosen area will appear here.", "ಆಯ್ದ ಪ್ರದೇಶದ ವಿವರ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ."],
  "map.riverLayer": ["Rivers", "ನದಿಗಳು"],
  "map.setAsMyArea": ["Set as my area", "ನನ್ನ ಪ್ರದೇಶವಾಗಿ ಹೊಂದಿಸಿ"],
  "map.expectedWindow": ["Expected risk window", "ನಿರೀಕ್ಷಿತ ಅಪಾಯದ ಅವಧಿ"],
  "map.districts": ["Districts monitored", "ಗಮನಿಸಲಾದ ಜಿಲ್ಲೆಗಳು"],

  // predictions
  "pred.title": ["AI Flood Prediction", "ಎಐ ಪ್ರವಾಹ ಮುನ್ಸೂಚನೆ"],
  "pred.window": ["Prediction window", "ಮುನ್ಸೂಚನೆ ಅವಧಿ"],
  "pred.next24": ["Next 24 hours", "ಮುಂದಿನ 24 ಗಂಟೆ"],
  "pred.chartTitle": ["Predicted flood probability over time", "ಕಾಲಕ್ರಮದಲ್ಲಿ ಊಹಿಸಲಾದ ಪ್ರವಾಹ ಸಾಧ್ಯತೆ"],
  "pred.factors": ["Factors influencing this prediction", "ಈ ಮುನ್ಸೂಚನೆಗೆ ಕಾರಣವಾದ ಅಂಶಗಳು"],
  "pred.factorsHelp": ["Demonstration values. Real model outputs will replace these.", "ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಮೌಲ್ಯಗಳು. ನಿಜವಾದ ಮಾದರಿಯ ಫಲಿತಾಂಶಗಳು ಇವನ್ನು ಬದಲಾಯಿಸುತ್ತವೆ."],
  "pred.explanation": ["Prediction explanation", "ಮುನ್ಸೂಚನೆಯ ವಿವರಣೆ"],
  "pred.confidence": ["Model confidence", "ಮಾದರಿಯ ವಿಶ್ವಾಸ"],
  "pred.influence": ["influence", "ಪ್ರಭಾವ"],
  "factor.currentRainfall": ["Current rainfall", "ಪ್ರಸ್ತುತ ಮಳೆ"],
  "factor.forecastRainfall": ["Forecast rainfall", "ಮುನ್ಸೂಚಿತ ಮಳೆ"],
  "factor.previousRainfall": ["Previous rainfall", "ಹಿಂದಿನ ಮಳೆ"],
  "factor.waterLevel": ["Water level", "ನೀರಿನ ಮಟ್ಟ"],
  "factor.soilMoisture": ["Soil moisture", "ಮಣ್ಣಿನ ತೇವಾಂಶ"],
  "factor.historicalPattern": ["Historical flood pattern", "ಹಿಂದಿನ ಪ್ರವಾಹ ಮಾದರಿ"],
  "factor.terrain": ["Terrain / elevation", "ಭೂಪ್ರದೇಶ / ಎತ್ತರ"],
  "pred.explainHigh": [
    "Heavy rainfall combined with rising water levels has increased the predicted flood probability for this area.",
    "ಭಾರೀ ಮಳೆ ಮತ್ತು ಏರುತ್ತಿರುವ ನೀರಿನ ಮಟ್ಟದಿಂದಾಗಿ ಈ ಪ್ರದೇಶದ ಪ್ರವಾಹ ಸಾಧ್ಯತೆ ಹೆಚ್ಚಾಗಿದೆ.",
  ],
  "pred.explainLow": [
    "Rainfall and water levels are within the usual range for this area, so the predicted flood probability stays low.",
    "ಈ ಪ್ರದೇಶದಲ್ಲಿ ಮಳೆ ಮತ್ತು ನೀರಿನ ಮಟ್ಟ ಸಾಮಾನ್ಯ ಮಿತಿಯಲ್ಲಿದೆ, ಆದ್ದರಿಂದ ಪ್ರವಾಹದ ಸಾಧ್ಯತೆ ಕಡಿಮೆ ಇದೆ.",
  ],

  // alerts
  "alerts.title": ["Warning Centre", "ಎಚ್ಚರಿಕೆ ಕೇಂದ್ರ"],
  "alerts.active": ["Active alerts", "ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳು"],
  "alerts.history": ["Alert history", "ಎಚ್ಚರಿಕೆ ಇತಿಹಾಸ"],
  "alerts.all": ["All", "ಎಲ್ಲ"],
  "alerts.filter": ["Filter alerts", "ಎಚ್ಚರಿಕೆ ಶೋಧನೆ"],
  "alerts.issued": ["Issued", "ಬಿಡುಗಡೆ"],
  "alerts.reason": ["Reason", "ಕಾರಣ"],
  "alerts.timeframe": ["Expected timeframe", "ನಿರೀಕ್ಷಿತ ಸಮಯ"],
  "alerts.action": ["Recommended action", "ಶಿಫಾರಸು ಮಾಡಿದ ಕ್ರಮ"],
  "alerts.status.active": ["Active", "ಸಕ್ರಿಯ"],
  "alerts.status.resolved": ["Resolved", "ಪರಿಹರಿಸಲಾಗಿದೆ"],
  "alerts.none": ["No alerts match this filter.", "ಈ ಶೋಧನೆಗೆ ಯಾವುದೇ ಎಚ್ಚರಿಕೆ ಇಲ್ಲ."],
  "sev.ADVISORY": ["ADVISORY", "ಸೂಚನೆ"],
  "sev.WARNING": ["WARNING", "ಎಚ್ಚರಿಕೆ"],
  "sev.CRITICAL": ["CRITICAL", "ತೀವ್ರ ಎಚ್ಚರಿಕೆ"],
  "sev.body.ADVISORY": ["Flood risk is increasing. Stay informed.", "ಪ್ರವಾಹದ ಅಪಾಯ ಹೆಚ್ಚಾಗುತ್ತಿದೆ. ಮಾಹಿತಿ ಪಡೆಯುತ್ತಿರಿ."],
  "sev.body.WARNING": [
    "High flood probability detected. Avoid low-lying areas and prepare for possible evacuation.",
    "ಹೆಚ್ಚಿನ ಪ್ರವಾಹ ಸಾಧ್ಯತೆ ಪತ್ತೆಯಾಗಿದೆ. ತಗ್ಗು ಪ್ರದೇಶಗಳನ್ನು ತಪ್ಪಿಸಿ ಮತ್ತು ಸ್ಥಳಾಂತರಕ್ಕೆ ಸಿದ್ಧರಾಗಿರಿ.",
  ],
  "sev.body.CRITICAL": [
    "Immediate flood danger detected. Move to a safer location and follow official emergency instructions.",
    "ತಕ್ಷಣದ ಪ್ರವಾಹ ಅಪಾಯ ಪತ್ತೆಯಾಗಿದೆ. ಸುರಕ್ಷಿತ ಸ್ಥಳಕ್ಕೆ ತೆರಳಿ ಮತ್ತು ಅಧಿಕೃತ ತುರ್ತು ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ.",
  ],
  "reason.extremeRain": ["Extreme rainfall with river water above danger mark", "ಅತಿಯಾದ ಮಳೆ ಮತ್ತು ಅಪಾಯ ಮಟ್ಟ ಮೀರಿದ ನದಿ ನೀರು"],
  "reason.risingWater": ["Continuous rainfall and rapidly rising water level", "ನಿರಂತರ ಮಳೆ ಮತ್ತು ವೇಗವಾಗಿ ಏರುತ್ತಿರುವ ನೀರಿನ ಮಟ್ಟ"],
  "reason.reservoir": ["Reservoir outflow combined with heavy local rainfall", "ಜಲಾಶಯದ ನೀರು ಬಿಡುಗಡೆ ಮತ್ತು ಸ್ಥಳೀಯ ಭಾರೀ ಮಳೆ"],
  "reason.drainage": ["Saturated ground and slow storm-water drainage", "ತೇವಗೊಂಡ ಭೂಮಿ ಮತ್ತು ನಿಧಾನ ಮಳೆನೀರು ಹರಿವು"],
  "reason.soil": ["High soil moisture after prolonged rain", "ದೀರ್ಘಕಾಲದ ಮಳೆಯ ನಂತರ ಹೆಚ್ಚಿನ ಮಣ್ಣಿನ ತೇವಾಂಶ"],
  "reason.landslide": ["Hill-slope runoff and landslide-prone terrain", "ಬೆಟ್ಟದ ಇಳಿಜಾರಿನ ನೀರು ಮತ್ತು ಭೂಕುಸಿತ ಸಾಧ್ಯತೆಯ ಪ್ರದೇಶ"],

  // notifications
  "notif.title": ["Notifications", "ಅಧಿಸೂಚನೆಗಳು"],
  "notif.markAll": ["Mark all as read", "ಎಲ್ಲವನ್ನೂ ಓದಿದಂತೆ ಗುರುತಿಸಿ"],
  "notif.markRead": ["Mark as read", "ಓದಿದಂತೆ ಗುರುತಿಸಿ"],
  "notif.viewAlert": ["View alert details", "ಎಚ್ಚರಿಕೆ ವಿವರ ನೋಡಿ"],
  "notif.empty": ["You have no notifications.", "ನಿಮಗೆ ಯಾವುದೇ ಅಧಿಸೂಚನೆ ಇಲ್ಲ."],
  "notif.unread": ["unread", "ಓದದಿರುವ"],
  "notif.open": ["Open notifications", "ಅಧಿಸೂಚನೆಗಳನ್ನು ತೆರೆಯಿರಿ"],
  "notif.criticalTitle": ["CRITICAL FLOOD WARNING", "ತೀವ್ರ ಪ್ರವಾಹದ ಎಚ್ಚರಿಕೆ"],
  "notif.criticalBody": [
    "Flood probability has increased significantly in your area. Move away from low-lying areas and follow local emergency instructions.",
    "ಮುಂದಿನ 2 ಗಂಟೆಗಳಲ್ಲಿ ನಿಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ ಪ್ರವಾಹ ಉಂಟಾಗುವ ಸಾಧ್ಯತೆ ಹೆಚ್ಚಾಗಿದೆ. ದಯವಿಟ್ಟು ಸುರಕ್ಷಿತ ಸ್ಥಳಕ್ಕೆ ತೆರಳಿ ಮತ್ತು ಅಧಿಕೃತ ತುರ್ತು ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ.",
  ],
  "notif.risingTitle": ["Flood risk increasing", "ಪ್ರವಾಹ ಅಪಾಯ ಹೆಚ್ಚಾಗುತ್ತಿದೆ"],
  "notif.risingBody": [
    "Rainfall and water levels are rising in your district. Stay alert and avoid low-lying roads.",
    "ನಿಮ್ಮ ಜಿಲ್ಲೆಯಲ್ಲಿ ಮಳೆ ಮತ್ತು ನೀರಿನ ಮಟ್ಟ ಏರುತ್ತಿದೆ. ಎಚ್ಚರವಾಗಿರಿ ಮತ್ತು ತಗ್ಗು ಪ್ರದೇಶದ ರಸ್ತೆಗಳನ್ನು ತಪ್ಪಿಸಿ.",
  ],
  "notif.weatherTitle": ["Weather update", "ಹವಾಮಾನ ಮಾಹಿತಿ"],
  "notif.weatherBody": [
    "Heavy rainfall expected through the evening across coastal areas.",
    "ಸಂಜೆಯವರೆಗೆ ಕರಾವಳಿ ಪ್ರದೇಶಗಳಲ್ಲಿ ಭಾರೀ ಮಳೆ ನಿರೀಕ್ಷಿಸಲಾಗಿದೆ.",
  ],
  "notif.expected": ["Expected", "ನಿರೀಕ್ಷೆ"],
  "notif.simulate": ["Simulate a warning for my area", "ನನ್ನ ಪ್ರದೇಶಕ್ಕೆ ಎಚ್ಚರಿಕೆ ಪ್ರಾತ್ಯಕ್ಷಿಕೆ"],
  "notif.simulated": ["A simulated warning was sent to your notifications.", "ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಎಚ್ಚರಿಕೆಯನ್ನು ನಿಮ್ಮ ಅಧಿಸೂಚನೆಗಳಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ."],

  // location / preferences
  "loc.title": ["Set your location", "ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಹೊಂದಿಸಿ"],
  "loc.allow": ["Allow location access", "ಸ್ಥಳ ಪ್ರವೇಶಕ್ಕೆ ಅನುಮತಿ ನೀಡಿ"],
  "loc.manual": ["Select your location manually", "ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ನೀವೇ ಆಯ್ಕೆಮಾಡಿ"],
  "loc.or": ["or", "ಅಥವಾ"],
  "loc.detected": ["Location selected for this demo", "ಈ ಪ್ರಾತ್ಯಕ್ಷಿಕೆಗೆ ಸ್ಥಳ ಆಯ್ಕೆಯಾಗಿದೆ"],
  "loc.enableAlerts": ["Enable flood alerts", "ಪ್ರವಾಹ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಿ"],
  "loc.alertsOn": ["Flood alerts are enabled for your area.", "ನಿಮ್ಮ ಪ್ರದೇಶಕ್ಕೆ ಪ್ರವಾಹ ಎಚ್ಚರಿಕೆಗಳು ಸಕ್ರಿಯವಾಗಿವೆ."],
  "loc.alertsOff": ["Flood alerts are turned off.", "ಪ್ರವಾಹ ಎಚ್ಚರಿಕೆಗಳು ಆಫ್ ಆಗಿವೆ."],
  "loc.alertLevel": ["Notify me from this level", "ಈ ಮಟ್ಟದಿಂದ ನನಗೆ ತಿಳಿಸಿ"],
  "prefs.title": ["Preferences", "ಆದ್ಯತೆಗಳು"],
  "prefs.theme": ["Appearance", "ಪ್ರದರ್ಶನ"],
  "prefs.light": ["Light", "ಬೆಳಕು"],
  "prefs.dark": ["Dark", "ಕತ್ತಲೆ"],
  "prefs.language": ["Language", "ಭಾಷೆ"],
  "prefs.toggleTheme": ["Switch light / dark mode", "ಬೆಳಕು / ಕತ್ತಲೆ ಮೋಡ್ ಬದಲಾಯಿಸಿ"],

  // my area
  "area.title": ["My Area", "ನನ್ನ ಪ್ರದೇಶ"],
  "area.timeline": ["6-hour risk timeline", "6 ಗಂಟೆಯ ಅಪಾಯ ಕಾಲಸೂಚಿ"],
  "area.nearbyRisk": ["Nearby risk areas", "ಸಮೀಪದ ಅಪಾಯ ಪ್ರದೇಶಗಳು"],
  "area.nearbyEmergency": ["Nearby emergency locations", "ಸಮೀಪದ ತುರ್ತು ಸ್ಥಳಗಳು"],
  "area.activeAlerts": ["Active alerts for this area", "ಈ ಪ್ರದೇಶಕ್ಕೆ ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳು"],
  "area.noAlerts": ["No active alerts for this area.", "ಈ ಪ್ರದೇಶಕ್ಕೆ ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆ ಇಲ್ಲ."],
  "area.change": ["Change my area", "ನನ್ನ ಪ್ರದೇಶ ಬದಲಾಯಿಸಿ"],

  // community
  "com.title": ["Community Reports", "ಸಮುದಾಯ ವರದಿಗಳು"],
  "com.subtitle": ["Local information from citizens helps everyone respond faster.", "ನಾಗರಿಕರಿಂದ ಬರುವ ಸ್ಥಳೀಯ ಮಾಹಿತಿ ಎಲ್ಲರಿಗೂ ವೇಗವಾಗಿ ಸ್ಪಂದಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ."],
  "com.report": ["Report an issue", "ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ"],
  "com.feed": ["Community feed", "ಸಮುದಾಯ ಸುದ್ದಿ"],
  "com.type": ["Issue type", "ಸಮಸ್ಯೆಯ ಬಗೆ"],
  "com.description": ["Description", "ವಿವರಣೆ"],
  "com.descriptionPlaceholder": ["Describe what you are seeing…", "ನೀವು ನೋಡುತ್ತಿರುವುದನ್ನು ವಿವರಿಸಿ…"],
  "com.photo": ["Photo (optional)", "ಫೋಟೋ (ಐಚ್ಛಿಕ)"],
  "com.submit": ["Submit report", "ವರದಿ ಸಲ್ಲಿಸಿ"],
  "com.submitted": ["Thank you. Your report has been added to the community feed.", "ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ವರದಿ ಸಮುದಾಯ ಸುದ್ದಿಗೆ ಸೇರಿಸಲಾಗಿದೆ."],
  "com.confirm": ["Confirm report", "ವರದಿ ದೃಢಪಡಿಸಿ"],
  "com.confirmed": ["You confirmed this report", "ನೀವು ಈ ವರದಿಯನ್ನು ದೃಢಪಡಿಸಿದ್ದೀರಿ"],
  "com.peopleConfirmed": ["people confirmed this report", "ಜನರು ಈ ವರದಿಯನ್ನು ದೃಢಪಡಿಸಿದ್ದಾರೆ"],
  "com.verified": ["Reviewed", "ಪರಿಶೀಲಿಸಲಾಗಿದೆ"],
  "com.unverified": ["Awaiting review", "ಪರಿಶೀಲನೆ ಬಾಕಿ"],
  "com.needDescription": ["Please add a short description.", "ದಯವಿಟ್ಟು ಸಣ್ಣ ವಿವರಣೆ ಸೇರಿಸಿ."],
  "com.justNow": ["Just now", "ಈಗಷ್ಟೇ"],
  "com.yourReport": ["Your report", "ನಿಮ್ಮ ವರದಿ"],
  "rt.floodedRoad": ["Flooded road", "ಮುಳುಗಿದ ರಸ್ತೆ"],
  "rt.risingWater": ["Rising water", "ಏರುತ್ತಿರುವ ನೀರು"],
  "rt.blockedDrainage": ["Blocked drainage", "ಕಟ್ಟಿಕೊಂಡ ಚರಂಡಿ"],
  "rt.fallenTree": ["Fallen tree", "ಬಿದ್ದ ಮರ"],
  "rt.damagedInfra": ["Damaged infrastructure", "ಹಾನಿಗೊಂಡ ಮೂಲಸೌಕರ್ಯ"],
  "rt.peopleNeedHelp": ["People needing assistance", "ಸಹಾಯ ಬೇಕಿರುವ ಜನರು"],
  "rt.other": ["Other emergency situation", "ಇತರ ತುರ್ತು ಪರಿಸ್ಥಿತಿ"],

  // emergency
  "em.title": ["Emergency Help", "ತುರ್ತು ಸಹಾಯ"],
  "em.contacts": ["Emergency contacts", "ತುರ್ತು ಸಂಪರ್ಕಗಳು"],
  "em.demoNumber": ["Demonstration number — not a working line", "ಪ್ರಾತ್ಯಕ್ಷಿಕೆ ಸಂಖ್ಯೆ — ಕಾರ್ಯನಿರತ ಸಂಖ್ಯೆ ಅಲ್ಲ"],
  "em.stateControlRoom": ["State disaster control room", "ರಾಜ್ಯ ವಿಪತ್ತು ನಿಯಂತ್ರಣ ಕೊಠಡಿ"],
  "em.districtControlRoom": ["District control room", "ಜಿಲ್ಲಾ ನಿಯಂತ್ರಣ ಕೊಠಡಿ"],
  "em.disasterResponse": ["Disaster response team", "ವಿಪತ್ತು ಸ್ಪಂದನಾ ತಂಡ"],
  "em.medical": ["Medical assistance", "ವೈದ್ಯಕೀಯ ಸಹಾಯ"],
  "em.fireRescue": ["Fire & rescue", "ಅಗ್ನಿಶಾಮಕ ಮತ್ತು ರಕ್ಷಣೆ"],
  "em.safeLocations": ["Nearby safe locations", "ಸಮೀಪದ ಸುರಕ್ಷಿತ ಸ್ಥಳಗಳು"],
  "em.capacity": ["Capacity", "ಸಾಮರ್ಥ್ಯ"],
  "em.away": ["away", "ದೂರ"],
  "em.evacuation": ["Evacuation information", "ಸ್ಥಳಾಂತರ ಮಾಹಿತಿ"],
  "em.route": ["Suggested safe route", "ಸೂಚಿಸಿದ ಸುರಕ್ಷಿತ ಮಾರ್ಗ"],
  "em.routeBody": [
    "Move away from rivers and low-lying roads, walk towards higher ground, then follow the main road to the nearest relief centre. Routes shown here are conceptual for the prototype.",
    "ನದಿಗಳು ಮತ್ತು ತಗ್ಗು ರಸ್ತೆಗಳಿಂದ ದೂರ ಸರಿಯಿರಿ, ಎತ್ತರದ ಸ್ಥಳದತ್ತ ನಡೆಯಿರಿ, ನಂತರ ಮುಖ್ಯ ರಸ್ತೆಯ ಮೂಲಕ ಹತ್ತಿರದ ಪರಿಹಾರ ಕೇಂದ್ರಕ್ಕೆ ಹೋಗಿ. ಇಲ್ಲಿ ತೋರಿಸಿದ ಮಾರ್ಗಗಳು ಪ್ರಾತ್ಯಕ್ಷಿಕೆಗಾಗಿ ಮಾತ್ರ.",
  ],
  "em.guide": ["Flood safety guide", "ಪ್ರವಾಹ ಸುರಕ್ಷತಾ ಮಾರ್ಗದರ್ಶಿ"],
  "em.before": ["Before a flood", "ಪ್ರವಾಹಕ್ಕೂ ಮೊದಲು"],
  "em.during": ["During a flood", "ಪ್ರವಾಹದ ಸಮಯದಲ್ಲಿ"],
  "em.after": ["After a flood", "ಪ್ರವಾಹದ ನಂತರ"],
  "em.beforeBody": [
    "Keep documents, medicines, torch, drinking water and dry food in one bag. Know the nearest safe building. Save emergency numbers. Charge your phone.",
    "ದಾಖಲೆಗಳು, ಔಷಧಿ, ಟಾರ್ಚ್, ಕುಡಿಯುವ ನೀರು ಮತ್ತು ಒಣ ಆಹಾರವನ್ನು ಒಂದೇ ಚೀಲದಲ್ಲಿ ಇಡಿ. ಹತ್ತಿರದ ಸುರಕ್ಷಿತ ಕಟ್ಟಡ ಯಾವುದೆಂದು ತಿಳಿದಿರಲಿ. ತುರ್ತು ಸಂಖ್ಯೆಗಳನ್ನು ಉಳಿಸಿ. ಫೋನ್ ಚಾರ್ಜ್ ಮಾಡಿ.",
  ],
  "em.duringBody": [
    "Do not walk or drive through flowing water. Switch off electricity before leaving. Move to higher ground with family and neighbours. Help elderly people and children first.",
    "ಹರಿಯುವ ನೀರಿನಲ್ಲಿ ನಡೆಯಬೇಡಿ ಅಥವಾ ವಾಹನ ಚಲಾಯಿಸಬೇಡಿ. ಹೊರಡುವ ಮೊದಲು ವಿದ್ಯುತ್ ಆಫ್ ಮಾಡಿ. ಕುಟುಂಬ ಮತ್ತು ನೆರೆಹೊರೆಯವರೊಂದಿಗೆ ಎತ್ತರದ ಸ್ಥಳಕ್ಕೆ ಹೋಗಿ. ವೃದ್ಧರು ಮತ್ತು ಮಕ್ಕಳಿಗೆ ಮೊದಲು ಸಹಾಯ ಮಾಡಿ.",
  ],
  "em.afterBody": [
    "Return home only when officials say it is safe. Do not touch wet electrical fittings. Drink only clean water. Report damage and blocked drains through the community page.",
    "ಅಧಿಕಾರಿಗಳು ಸುರಕ್ಷಿತ ಎಂದು ಹೇಳಿದ ನಂತರವೇ ಮನೆಗೆ ಮರಳಿ. ಒದ್ದೆಯಾದ ವಿದ್ಯುತ್ ಸಾಧನಗಳನ್ನು ಮುಟ್ಟಬೇಡಿ. ಶುದ್ಧ ನೀರನ್ನೇ ಕುಡಿಯಿರಿ. ಹಾನಿ ಮತ್ತು ಕಟ್ಟಿಕೊಂಡ ಚರಂಡಿಗಳನ್ನು ಸಮುದಾಯ ಪುಟದಲ್ಲಿ ವರದಿ ಮಾಡಿ.",
  ],
  "type.shelter": ["Shelter", "ಆಶ್ರಯ"],
  "type.school": ["School", "ಶಾಲೆ"],
  "type.communityCentre": ["Community centre", "ಸಮುದಾಯ ಕೇಂದ್ರ"],
  "type.reliefCentre": ["Relief centre", "ಪರಿಹಾರ ಕೇಂದ್ರ"],

  // insights
  "ins.title": ["Insights", "ಮಾಹಿತಿ ವಿಶ್ಲೇಷಣೆ"],
  "ins.rainfallTrend": ["Rainfall trend (7 days)", "ಮಳೆಯ ಪ್ರವೃತ್ತಿ (7 ದಿನ)"],
  "ins.historical": ["Historical comparison", "ಹಿಂದಿನ ವರ್ಷಗಳ ಹೋಲಿಕೆ"],
  "ins.historicalBody": ["Current rainfall is {n}% above the historical average for this week.", "ಈ ವಾರದ ಸರಾಸರಿಗಿಂತ ಪ್ರಸ್ತುತ ಮಳೆ {n}% ಹೆಚ್ಚಾಗಿದೆ."],
  "ins.districtCompare": ["District risk comparison", "ಜಿಲ್ಲಾವಾರು ಅಪಾಯ ಹೋಲಿಕೆ"],
  "ins.waterLevels": ["Water-level trend", "ನೀರಿನ ಮಟ್ಟದ ಪ್ರವೃತ್ತಿ"],
  "ins.seasonal": ["Seasonal patterns", "ಋತುಮಾನದ ಮಾದರಿಗಳು"],
  "ins.rainfallMm": ["Rainfall (mm)", "ಮಳೆ (ಮಿ.ಮೀ)"],
  "ins.averageMm": ["Historical average (mm)", "ಹಿಂದಿನ ಸರಾಸರಿ (ಮಿ.ಮೀ)"],
  "ins.levelM": ["Water level (m)", "ನೀರಿನ ಮಟ್ಟ (ಮೀ)"],
  "ins.floodEvents": ["Recorded flood events", "ದಾಖಲಾದ ಪ್ರವಾಹ ಘಟನೆಗಳು"],

  // about
  "about.title": ["About this system", "ಈ ವ್ಯವಸ್ಥೆಯ ಬಗ್ಗೆ"],
  "about.intro": [
    "A proposed AI-driven flood early-warning and community response platform for Karnataka. This is a frontend prototype: all data shown is for demonstration.",
    "ಕರ್ನಾಟಕಕ್ಕಾಗಿ ಪ್ರಸ್ತಾಪಿತ ಎಐ ಆಧಾರಿತ ಪ್ರವಾಹ ಮುನ್ಸೂಚನೆ ಮತ್ತು ಸಮುದಾಯ ಪ್ರತಿಕ್ರಿಯೆ ವೇದಿಕೆ. ಇದು ಮುಂಭಾಗದ ಮಾದರಿ; ಇಲ್ಲಿನ ಎಲ್ಲಾ ಮಾಹಿತಿ ಪ್ರಾತ್ಯಕ್ಷಿಕೆಗಾಗಿ ಮಾತ್ರ.",
  ],
  "about.workflow": ["How it works", "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ"],
  "wf.collection": ["Data collection", "ಮಾಹಿತಿ ಸಂಗ್ರಹ"],
  "wf.processing": ["Data processing", "ಮಾಹಿತಿ ಸಂಸ್ಕರಣೆ"],
  "wf.prediction": ["AI/ML flood prediction", "ಎಐ ಪ್ರವಾಹ ಮುನ್ಸೂಚನೆ"],
  "wf.assessment": ["Risk assessment", "ಅಪಾಯ ಮೌಲ್ಯಮಾಪನ"],
  "wf.warning": ["Location-based warning", "ಸ್ಥಳ ಆಧಾರಿತ ಎಚ್ಚರಿಕೆ"],
  "wf.response": ["Community response", "ಸಮುದಾಯ ಪ್ರತಿಕ್ರಿಯೆ"],
  "about.sources": ["Data sources", "ಮಾಹಿತಿ ಮೂಲಗಳು"],
  "src.rainfall": ["Rainfall data", "ಮಳೆ ಮಾಹಿತಿ"],
  "src.weather": ["Weather forecast", "ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ"],
  "src.water": ["Water-level data", "ನೀರಿನ ಮಟ್ಟದ ಮಾಹಿತಿ"],
  "src.historical": ["Historical flood data", "ಹಿಂದಿನ ಪ್ರವಾಹ ಮಾಹಿತಿ"],
  "src.terrain": ["Geographic / terrain data", "ಭೌಗೋಳಿಕ / ಭೂಪ್ರದೇಶ ಮಾಹಿತಿ"],
  "src.community": ["Community reports", "ಸಮುದಾಯ ವರದಿಗಳು"],
  "about.status": ["System status", "ವ್ಯವಸ್ಥೆಯ ಸ್ಥಿತಿ"],
  "status.weather": ["Weather data", "ಹವಾಮಾನ ಮಾಹಿತಿ"],
  "status.rainfall": ["Rainfall data", "ಮಳೆ ಮಾಹಿತಿ"],
  "status.waterLevel": ["Water-level data", "ನೀರಿನ ಮಟ್ಟದ ಮಾಹಿತಿ"],
  "status.aiEngine": ["AI prediction engine", "ಎಐ ಮುನ್ಸೂಚನಾ ಎಂಜಿನ್"],
  "status.community": ["Community reporting", "ಸಮುದಾಯ ವರದಿ"],
  "state.connected": ["Connected (demo)", "ಸಂಪರ್ಕಿತ (ಪ್ರಾತ್ಯಕ್ಷಿಕೆ)"],
  "state.running": ["Running (demo)", "ಚಾಲನೆಯಲ್ಲಿದೆ (ಪ್ರಾತ್ಯಕ್ಷಿಕೆ)"],
  "state.available": ["Available", "ಲಭ್ಯವಿದೆ"],
  "about.disclaimer": [
    "This prototype does not use real-time data and must not be used for actual emergency decisions.",
    "ಈ ಮಾದರಿ ನೈಜ ಸಮಯದ ಮಾಹಿತಿಯನ್ನು ಬಳಸುವುದಿಲ್ಲ; ನಿಜವಾದ ತುರ್ತು ನಿರ್ಧಾರಗಳಿಗೆ ಬಳಸಬಾರದು.",
  ],
};

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>) {
  const entry = dict[key];
  let text = entry ? (lang === "kn" ? entry[1] : entry[0]) : key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, String(v));
  }
  return text;
}
