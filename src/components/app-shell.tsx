import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  BellRing,
  Home,
  Info,
  LifeBuoy,
  Map,
  MapPin,
  Menu,
  Moon,
  Sun,
  Users,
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
      className={cn("flex items-center rounded-lg border border-border bg-card p-0.5", className)}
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
            "min-h-9 rounded-md px-2.5 text-sm font-medium transition-colors",
            lang === l.code
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          {l.nativeLabel}
        </button>
      ))}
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
      {theme === "dark" ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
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

function Brand() {
  const { t } = useApp();
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Waves className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-display text-base font-semibold leading-tight">
          {t("app.name")}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{t("app.tagline")}</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, locationLabel, district } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-sidebar-border bg-sidebar p-4 lg:flex">
        <Brand />
        <div className="mt-6 flex-1 overflow-y-auto">
          <NavList />
        </div>
        <div className="space-y-3 border-t border-sidebar-border pt-4">
          <LanguageSwitcher className="w-full justify-between" />
          <LocationDialog
            trigger={
              <Button variant="secondary" className="w-full min-h-11 justify-start">
                <MapPin className="size-4" aria-hidden="true" />
                <span className="truncate">{locationLabel}</span>
              </Button>
            }
          />
          <p className="text-[11px] leading-relaxed text-muted-foreground">{t("common.demoData")}</p>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
          <div className="flex items-center gap-2 px-4 py-3 lg:px-8">
            <div className="lg:hidden">
              <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon" className="min-h-11 min-w-11" aria-label={t("nav.menu")}>
                    <Menu className="size-5" aria-hidden="true" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[18rem] p-4">
                  <SheetHeader className="p-0">
                    <SheetTitle className="text-left">{t("nav.sections")}</SheetTitle>
                  </SheetHeader>
                  <div className="mt-4">
                    <NavList onNavigate={() => setMenuOpen(false)} />
                  </div>
                  <div className="mt-6">
                    <LanguageSwitcher className="w-full justify-between" />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
            <div className="min-w-0 flex-1 lg:hidden">
              <Brand />
            </div>
            <div className="hidden min-w-0 flex-1 items-center gap-3 lg:flex">
              <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate text-sm font-medium">{locationLabel}</span>
              <RiskBadge level={district.risk} short size="sm" />
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitcher className="hidden sm:flex lg:hidden" />
              <NotificationBell />
              <ThemeToggle />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border bg-panel px-4 py-2 lg:hidden">
            <LocationDialog
              trigger={
                <button
                  type="button"
                  className="flex min-w-0 items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
                >
                  <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{locationLabel}</span>
                </button>
              }
            />
            <RiskBadge level={district.risk} short size="sm" />
          </div>
        </header>

        <main id="main-content" className="px-4 pb-28 pt-5 lg:px-8 lg:pb-12">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label={t("nav.sections")}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/98 backdrop-blur lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {bottomItems.map(({ to, labelKey, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                activeOptions={{ exact: to === "/" }}
                className="flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium text-muted-foreground data-[status=active]:text-primary"
              >
                <Icon className="size-5" aria-hidden="true" />
                <span className="truncate">{t(labelKey)}</span>
              </Link>
            </li>
          ))}
          <li>
            <Sheet>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium text-muted-foreground"
                >
                  <Menu className="size-5" aria-hidden="true" />
                  <span>{t("nav.more")}</span>
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto p-4">
                <SheetHeader className="p-0">
                  <SheetTitle className="text-left">{t("nav.sections")}</SheetTitle>
                </SheetHeader>
                <div className="mt-4">
                  <NavList />
                </div>
              </SheetContent>
            </Sheet>
          </li>
        </ul>
      </nav>
    </div>
  );
}
