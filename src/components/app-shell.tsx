import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertCircle,
  BarChart3,
  BellRing,
  CircleDot,
  Crosshair,
  Home,
  Info,
  LifeBuoy,
  LogOut,
  Map,
  MapPin,
  Menu,
  Moon,
  Sun,
  Users,
  UserRound,
  Waves,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/app-state";
import { NotificationBell } from "@/components/notification-center";
import { LocationDialog } from "@/components/location-dialog";
import { RiskBadge } from "@/components/risk";
import { languages } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-state";

const navItems = [
  { to: "/", labelKey: "nav.home", icon: Home },
  { to: "/risk-map", labelKey: "nav.map", icon: Map },
  { to: "/predictions", labelKey: "nav.predictions", icon: Activity },
  { to: "/alerts", labelKey: "nav.alerts", icon: BellRing },
  { to: "/my-area", labelKey: "nav.myArea", icon: MapPin },
  { to: "/community", labelKey: "nav.community", icon: Users },
  { to: "/emergency", labelKey: "nav.emergency", icon: LifeBuoy },
  { to: "/insights", labelKey: "nav.insights", icon: BarChart3 },
  { to: "/about", labelKey: "nav.about", icon: Info },
] as const;

const bottomItems = navItems.filter((n) =>
  ["/", "/risk-map", "/alerts", "/emergency"].includes(n.to),
);

function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, setLang, t } = useApp();
  return (
    <div
      className={cn(
        "flex items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800",
        className,
      )}
      role="group"
      aria-label={t("prefs.language")}
    >
      {languages.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLang(l.code)}
          aria-pressed={lang === l.code}
          className={cn(
            "rounded-full px-3 py-1 transition-colors",
            lang === l.code
              ? "bg-white text-slate-900 shadow-xs font-semibold dark:bg-slate-900 dark:text-white"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white",
          )}
        >
          {l.nativeLabel}
        </button>
      ))}
    </div>
  );
}

function AccountActions() {
  const { t } = useApp();
  const { user, loading, logout } = useAuth();
  const [logoutError, setLogoutError] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

  if (loading) return null;
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/login"><UserRound aria-hidden="true" />{t("nav.login")}</Link>
        </Button>
        <Button asChild size="sm">
          <Link to="/register">{t("nav.register")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-40 truncate text-sm text-muted-foreground sm:block">{user.email}</span>
      <Button
        variant="outline"
        size="sm"
        disabled={logoutBusy}
        onClick={() => {
          setLogoutBusy(true);
          void logout()
            .then(() => setLogoutError(false))
            .catch(() => setLogoutError(true))
            .finally(() => setLogoutBusy(false));
        }}
      >
        <LogOut aria-hidden="true" />{logoutBusy ? t("auth.submitting") : t("nav.logout")}
      </Button>
      {logoutError && <span role="alert" className="text-xs text-destructive">{t("auth.logoutFailed")}</span>}
    </div>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme, t } = useApp();
  return (
    <Button
      variant="outline"
      size="icon"
      className="min-h-11 min-w-11"
      onClick={toggleTheme}
      aria-label={t("prefs.toggleTheme")}
      title={theme === "dark" ? t("prefs.light") : t("prefs.dark")}
    >
      {theme === "dark" ? (
        <Sun className="size-5" aria-hidden="true" />
      ) : (
        <Moon className="size-5" aria-hidden="true" />
      )}
    </Button>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useApp();
  return (
    <nav aria-label={t("nav.sections")}>
      <ul className="space-y-1">
        {navItems.map(({ to, labelKey, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              onClick={onNavigate}
              activeOptions={{ exact: to === "/" }}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              <span>{t(labelKey)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function DesktopBrand() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#009688] font-bold text-white text-xs">
        <Waves className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <span className="block truncate text-sm font-semibold text-white leading-tight">
          Flood warning
        </span>
        <span className="block truncate text-xs text-slate-400">
          Community response
        </span>
      </div>
    </Link>
  );
}

function DesktopNavList() {
  const { t } = useApp();

  return (
    <nav aria-label={t("nav.sections")}>
      <ul className="space-y-1">
        {navItems.map(({ to, labelKey }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="group relative flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white data-[status=active]:bg-[#183149] data-[status=active]:text-white"
            >
              <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#009688] hidden group-data-[status=active]:block" />
              <span>{t(labelKey)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function DesktopAreaStatusCard() {
  const { selectedDistrict, lang } = useApp();
  return (
    <div className="rounded-xl border border-white/10 bg-[#183149] p-3 text-left">
      <span
        className={cn(
          "inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
          selectedDistrict
            ? "bg-teal-900/60 text-teal-300 border border-teal-500/30"
            : "bg-[#ccfbf1] text-[#0f766e]",
        )}
      >
        {selectedDistrict
          ? (lang === "kn" ? "ಪ್ರದೇಶ ಆಯ್ಕೆಯಾಗಿದೆ" : "AREA SET")
          : (lang === "kn" ? "ಪ್ರದೇಶ ಆಯ್ಕೆಯಾಗಿಲ್ಲ" : "AREA NOT SET")}
      </span>
      <p className="mt-2 text-xs leading-relaxed text-slate-300">
        {selectedDistrict
          ? (lang === "kn" ? selectedDistrict.nameKn ?? selectedDistrict.name : selectedDistrict.name)
          : (lang === "kn"
              ? "ಸ್ಥಳೀಯ ಮಾಹಿತಿಯನ್ನು ನೋಡಲು ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ."
              : "Choose a district to see local information.")}
      </p>
    </div>
  );
}

const mobileBottomTabs = [
  { to: "/", labelKey: "nav.home", icon: Home },
  { to: "/risk-map", labelKey: "nav.map", icon: Crosshair },
  { to: "/alerts", labelKey: "nav.alerts", icon: AlertCircle },
  { to: "/my-area", labelKey: "nav.myArea", icon: CircleDot },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-foreground dark:bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#1a3350] bg-[#112338] p-5 text-white lg:flex">
        <DesktopBrand />
        <p className="mt-7 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          YOUR DASHBOARD
        </p>
        <div className="mt-2 flex-1 overflow-y-auto">
          <DesktopNavList />
        </div>
        <div className="mt-auto pt-4">
          <DesktopAreaStatusCard />
        </div>
      </aside>

      <div className="lg:pl-64">
        {/* Desktop top bar */}
        <header className="sticky top-0 z-20 hidden border-b border-slate-200/80 bg-white/95 px-8 py-3.5 backdrop-blur lg:flex lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span>KARNATAKA</span>
            <span>/</span>
            <span className="text-slate-600 dark:text-slate-300">FLOOD SAFETY</span>
          </div>
          <div className="flex items-center gap-3">
            <AccountActions />
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>

        {/* Mobile top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
          <Link to="/" className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            FloodWatch
          </Link>
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-10 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                aria-label={t("nav.menu")}
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[18rem] p-5">
              <SheetHeader className="p-0 text-left">
                <SheetTitle className="text-lg font-bold text-slate-900 dark:text-white">
                  FloodWatch
                </SheetTitle>
              </SheetHeader>
              <div className="mt-6">
                <NavList onNavigate={() => setMenuOpen(false)} />
              </div>
              <div className="mt-6 flex justify-center border-t pt-4">
                <AccountActions />
              </div>
              <div className="mt-6 space-y-4 border-t pt-4">
                <LanguageSwitcher className="w-full justify-center" />
                <div className="flex justify-center">
                  <ThemeToggle />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </header>

        <main id="main-content" className="px-4 pb-24 pt-4 lg:px-8 lg:pb-12 lg:pt-6">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/98 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/98"
      >
        <ul className="grid grid-cols-4">
          {mobileBottomTabs.map(({ to, labelKey, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                activeOptions={{ exact: to === "/" }}
                className="group relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium text-slate-500 transition-colors data-[status=active]:text-[#009688] dark:text-slate-400 dark:data-[status=active]:text-[#009688]"
              >
                <span className="absolute top-0 inset-x-3 h-0.5 bg-[#009688] hidden group-data-[status=active]:block" />
                <Icon
                  className="size-5 text-slate-400 group-data-[status=active]:text-[#009688] dark:text-slate-400"
                  aria-hidden="true"
                />
                <span>{t(labelKey)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
