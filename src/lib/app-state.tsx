import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { type RiskLevel } from "@/data/karnataka-demo-data";
import { getKarnatakaDistrict, type KarnatakaDistrict } from "@/data/karnataka-districts";
import {
  type AppNotification,
} from "@/data/flood-demo-service";
import { translate, type Lang } from "@/lib/i18n";

type Theme = "light" | "dark";

interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (t: Theme) => void;

  districtId: string;
  selectedDistrict: KarnatakaDistrict | null;
  taluk: string;
  area: string;
  clearLocation: () => void;
  setLocation: (input: { districtId: string; taluk?: string; area?: string }) => void;
  locationLabel: string;
  onboarded: boolean;
  completeOnboarding: () => void;

  alertsEnabled: boolean;
  setAlertsEnabled: (v: boolean) => void;
  minAlertLevel: RiskLevel;
  setMinAlertLevel: (l: RiskLevel) => void;

  notifications: AppNotification[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;

}

// Kept on globalThis so duplicated module instances (from different chunks)
// still share one context and never break useApp().
const g = globalThis as unknown as {
  __kfwAppContext?: ReturnType<typeof createContext<AppState | null>>;
};
const AppContext = (g.__kfwAppContext ??= createContext<AppState | null>(null));
const STORE_KEY = "kfw-prefs-v1";

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const [theme, setTheme] = useState<Theme>("light");
  const [districtId, setDistrictId] = useState<string>("");
  const [taluk, setTaluk] = useState<string>("");
  const [area, setArea] = useState<string>("");
  const [onboarded, setOnboarded] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [minAlertLevel, setMinAlertLevel] = useState<RiskLevel>("MODERATE");
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Restore session preferences after hydration (avoids SSR mismatch).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<{
          lang: Lang;
          theme: Theme;
          districtId: string;
          taluk: string;
          area: string;
          onboarded: boolean;
          alertsEnabled: boolean;
          minAlertLevel: RiskLevel;
        }>;
        if (p.lang) setLang(p.lang);
        if (p.theme) setTheme(p.theme);
        if (p.districtId && getKarnatakaDistrict(p.districtId)) setDistrictId(p.districtId);
        if (p.taluk) setTaluk(p.taluk);
        if (p.area) setArea(p.area);
        if (typeof p.onboarded === "boolean") setOnboarded(p.onboarded);
        if (typeof p.alertsEnabled === "boolean") setAlertsEnabled(p.alertsEnabled);
        if (p.minAlertLevel) setMinAlertLevel(p.minAlertLevel);
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({
        lang,
        theme,
        districtId,
        taluk,
        area,
        onboarded,
        alertsEnabled,
        minAlertLevel,
      }),
    );
  }, [hydrated, lang, theme, districtId, taluk, area, onboarded, alertsEnabled, minAlertLevel]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.lang = lang;
  }, [theme, lang]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  );

  const selectedDistrict = districtId ? (getKarnatakaDistrict(districtId) ?? null) : null;
  const clearLocation = useCallback(() => {
    setDistrictId("");
    setTaluk("");
    setArea("");
  }, []);

  const setLocation = useCallback(
    ({
      districtId: id,
      taluk: tk,
      area: ar,
    }: {
      districtId: string;
      taluk?: string;
      area?: string;
    }) => {
      const d = getKarnatakaDistrict(id);
      if (!d) return;
      setDistrictId(id);
      setTaluk(tk ?? "");
      setArea(ar ?? tk ?? "");
    },
    [],
  );

  const markRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);
  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const value = useMemo<AppState>(
    () => ({
      lang,
      setLang,
      t,
      theme,
      setTheme,
      toggleTheme: () => setTheme((v) => (v === "dark" ? "light" : "dark")),
      districtId,
      selectedDistrict,
      taluk,
      area,
      setLocation,
      clearLocation,
      locationLabel: selectedDistrict
        ? area || taluk
          ? `${area || taluk}, ${lang === "kn" ? selectedDistrict.nameKn ?? selectedDistrict.name : selectedDistrict.name}`
          : lang === "kn"
            ? selectedDistrict.nameKn ?? selectedDistrict.name
            : selectedDistrict.name
        : lang === "kn"
          ? "ಜಿಲ್ಲೆ ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ"
          : "No district selected",
      onboarded,
      completeOnboarding: () => setOnboarded(true),
      alertsEnabled,
      setAlertsEnabled,
      minAlertLevel,
      setMinAlertLevel,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      markRead,
      markAllRead,
    }),
    [
      lang,
      t,
      theme,
      districtId,
      selectedDistrict,
      taluk,
      area,
      setLocation,
      clearLocation,
      onboarded,
      alertsEnabled,
      minAlertLevel,
      notifications,
      markRead,
      markAllRead,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
