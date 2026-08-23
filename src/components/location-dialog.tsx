import { useState, type ReactNode } from "react";
import { Crosshair, MapPin } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { districts, getDistrict, type RiskLevel } from "@/data/karnataka";
import { useApp } from "@/lib/app-state";

export function LocationDialog({ trigger }: { trigger: ReactNode }) {
  const {
    t,
    lang,
    districtId,
    taluk,
    area,
    setLocation,
    alertsEnabled,
    setAlertsEnabled,
    minAlertLevel,
    setMinAlertLevel,
    completeOnboarding,
  } = useApp();
  const [open, setOpen] = useState(false);
  const [draftDistrict, setDraftDistrict] = useState(districtId);
  const [draftTaluk, setDraftTaluk] = useState(taluk);
  const [draftArea, setDraftArea] = useState(area);

  const talukOptions = getDistrict(draftDistrict)?.taluks ?? [];

  const save = () => {
    setLocation({ districtId: draftDistrict, taluk: draftTaluk, area: draftArea || draftTaluk });
    completeOnboarding();
    setOpen(false);
    toast.success(t("loc.detected"));
  };

  const useMyLocation = () => {
    setDraftDistrict("bengaluru-urban");
    setDraftTaluk("Bengaluru South");
    setDraftArea("Electronic City");
    toast.info(`${t("loc.detected")} — ${t("common.demoBadge")}`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="size-5 text-primary" aria-hidden="true" />
            {t("loc.title")}
          </DialogTitle>
          <DialogDescription>{t("common.demoData")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <Button type="button" variant="secondary" className="w-full min-h-11" onClick={useMyLocation}>
            <Crosshair className="size-4" aria-hidden="true" />
            {t("loc.allow")}
          </Button>
          <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {t("loc.or")}
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="space-y-4">
            <p className="text-sm font-medium">{t("loc.manual")}</p>
            <div className="space-y-2">
              <Label htmlFor="loc-district">{t("common.district")}</Label>
              <Select
                value={draftDistrict}
                onValueChange={(v) => {
                  setDraftDistrict(v);
                  const first = getDistrict(v)?.taluks[0] ?? "";
                  setDraftTaluk(first);
                  setDraftArea(first);
                }}
              >
                <SelectTrigger id="loc-district" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {districts.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {lang === "kn" ? d.nameKn : d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="loc-taluk">{t("common.taluk")}</Label>
              <Select value={draftTaluk} onValueChange={setDraftTaluk}>
                <SelectTrigger id="loc-taluk" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {talukOptions.map((tk) => (
                    <SelectItem key={tk} value={tk}>
                      {tk}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="loc-area">{t("common.village")}</Label>
              <Input
                id="loc-area"
                className="min-h-11"
                value={draftArea}
                onChange={(e) => setDraftArea(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-border bg-panel p-3">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="loc-alerts" className="text-sm font-medium">
                {t("loc.enableAlerts")}
              </Label>
              <Switch id="loc-alerts" checked={alertsEnabled} onCheckedChange={setAlertsEnabled} />
            </div>
            <p className="text-xs text-muted-foreground">
              {alertsEnabled ? t("loc.alertsOn") : t("loc.alertsOff")}
            </p>
            <div className="space-y-2">
              <Label htmlFor="loc-level">{t("loc.alertLevel")}</Label>
              <Select
                value={minAlertLevel}
                onValueChange={(v) => setMinAlertLevel(v as RiskLevel)}
                disabled={!alertsEnabled}
              >
                <SelectTrigger id="loc-level" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["LOW", "MODERATE", "HIGH", "CRITICAL"] as RiskLevel[]).map((l) => (
                    <SelectItem key={l} value={l}>
                      {t(`risk.short.${l}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button onClick={save}>{t("common.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
