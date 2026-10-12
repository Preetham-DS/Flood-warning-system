import { Link } from "@tanstack/react-router";
import { AlertTriangle, Bell, CheckCheck, Info, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useApp } from "@/lib/app-state";
import type { AppNotification } from "@/data/flood-demo-service";

const kindStyle = {
  critical: { icon: ShieldAlert, className: "text-risk-critical", emoji: "🔴" },
  warning: { icon: AlertTriangle, className: "text-risk-high", emoji: "🟠" },
  advisory: { icon: AlertTriangle, className: "text-risk-moderate", emoji: "🟡" },
  info: { icon: Info, className: "text-primary", emoji: "ℹ️" },
} as const;

export function NotificationItem({
  n,
  onRead,
  compact = false,
}: {
  n: AppNotification;
  onRead: (id: string) => void;
  compact?: boolean;
}) {
  const { t, lang } = useApp();
  const style = kindStyle[n.kind];
  const Icon = style.icon;
  return (
    <li
      className={cn(
        "rounded-lg border p-3",
        n.read ? "border-border bg-card" : "border-primary/30 bg-panel",
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 size-5 shrink-0", style.className)} aria-hidden="true" />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={cn("font-semibold leading-snug", style.className)}>{t(n.titleKey)}</p>
            <span className="shrink-0 text-xs text-muted-foreground">{n.time}</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {lang === "kn" ? n.areaKn : n.areaEn}
          </p>
          {!compact ? <p className="mt-2 text-sm leading-relaxed">{t(n.bodyKey)}</p> : null}
          {n.probability !== undefined ? (
            <p className="mt-2 text-sm">
              <span className="text-muted-foreground">{t("common.probability")}: </span>
              <span className="font-semibold tabular-nums">{n.probability}%</span>
            </p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-2">
            {!n.read ? (
              <Button size="sm" variant="secondary" onClick={() => onRead(n.id)}>
                <CheckCheck className="size-4" aria-hidden="true" />
                {t("notif.markRead")}
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" asChild>
              <Link to="/alerts">{t("notif.viewAlert")}</Link>
            </Button>
          </div>
        </div>
      </div>
    </li>
  );
}

export function NotificationBell() {
  const { notifications, unreadCount, markRead, markAllRead, t } = useApp();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative min-h-11 min-w-11"
          aria-label={`${t("notif.open")} (${unreadCount} ${t("notif.unread")})`}
        >
          <Bell className="size-5" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-risk-critical text-[11px] font-bold text-white">
              {unreadCount}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border p-3">
          <h2 className="text-base font-semibold">{t("notif.title")}</h2>
          {unreadCount > 0 ? (
            <Button size="sm" variant="ghost" onClick={markAllRead}>
              {t("notif.markAll")}
            </Button>
          ) : null}
        </div>
        {notifications.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">{t("notif.empty")}</p>
        ) : (
          <ScrollArea className="max-h-[26rem]">
            <ul className="space-y-2 p-3">
              {notifications.map((n) => (
                <NotificationItem key={n.id} n={n} onRead={markRead} compact />
              ))}
            </ul>
          </ScrollArea>
        )}
      </PopoverContent>
    </Popover>
  );
}
