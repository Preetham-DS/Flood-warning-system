import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { karnatakaDistricts } from "@/data/karnataka-districts";
import { useApp } from "@/lib/app-state";
import { useAuth } from "@/lib/auth-state";
import {
  confirmEmailVerification,
  fetchNotificationPreferences,
  requestEmailVerification,
  saveNotificationPreferences,
  sendTestNotificationEmail,
  type NotificationPreferencesUpdate,
} from "@/lib/notification-api";

type Draft = Pick<NotificationPreferencesUpdate, "district_id" | "official_alerts" | "medium_flow" | "high_flow">;

const emptyDraft: Draft = {
  district_id: null,
  official_alerts: false,
  medium_flow: false,
  high_flow: false,
};

export function EmailNotificationSettings() {
  const { t, lang, selectedDistrict } = useApp();
  const { user, loading: authLoading } = useAuth();
  const [emailVerified, setEmailVerified] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingPreferences, setLoadingPreferences] = useState(false);
  const [preferencesFailed, setPreferencesFailed] = useState(false);
  const [preferencesRetry, setPreferencesRetry] = useState(0);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user) {
      setDraft(emptyDraft);
      setEmailVerified(false);
      return;
    }
    let active = true;
    setLoadingPreferences(true);
    setPreferencesFailed(false);
    setError(false);
    fetchNotificationPreferences()
      .then((preferences) => {
        if (!active) return;
        setDraft({
          district_id: preferences.district_id ?? selectedDistrict?.id ?? null,
          official_alerts: preferences.official_alerts,
          medium_flow: preferences.medium_flow,
          high_flow: preferences.high_flow,
        });
        setConsent(preferences.official_alerts || preferences.medium_flow || preferences.high_flow);
        setEmailVerified(preferences.email_verified);
      })
      .catch(() => {
        if (active) {
          setPreferencesFailed(true);
          setError(true);
        }
      })
      .finally(() => {
        if (active) setLoadingPreferences(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, selectedDistrict?.id, preferencesRetry]);

  if (authLoading) return null;

  const anySelected = draft.official_alerts || draft.medium_flow || draft.high_flow;
  const saveDisabled = busy || loadingPreferences || preferencesFailed || (anySelected && (!emailVerified || !consent || !draft.district_id));
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    const next = { ...draft, [key]: value } as Draft;
    const addsSubscription =
      (!draft.official_alerts && next.official_alerts) ||
      (!draft.medium_flow && next.medium_flow) ||
      (!draft.high_flow && next.high_flow);
    if (!next.official_alerts && !next.medium_flow && !next.high_flow) {
      setConsent(false);
    } else if (addsSubscription || next.district_id !== draft.district_id) {
      setConsent(false);
    }
    setDraft(next);
    setMessage("");
  };

  const sendVerificationCode = async () => {
    setBusy(true);
    setError(false);
    setMessage("");
    try {
      const result = await requestEmailVerification();
      setCodeSent(result.status === "verification_sent");
      setEmailVerified(result.status === "already_verified");
      setMessage(result.status === "already_verified" ? t("notifications.email.verified") : t("notifications.email.codeSent"));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    if (!/^\d{6}$/.test(code)) return;
    setBusy(true);
    setError(false);
    setMessage("");
    try {
      await confirmEmailVerification(code);
      setEmailVerified(true);
      setCodeSent(false);
      setCode("");
      setMessage(t("notifications.email.verified"));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(false);
    setMessage("");
    try {
      const result = await saveNotificationPreferences({
        ...draft,
        consent_to_email: anySelected ? consent : false,
      });
      setEmailVerified(result.email_verified);
      setDraft({
        district_id: result.district_id,
        official_alerts: result.official_alerts,
        medium_flow: result.medium_flow,
        high_flow: result.high_flow,
      });
      setConsent(anySelected);
      setMessage(t("notifications.email.saved"));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const sendTestEmail = async () => {
    setBusy(true);
    setError(false);
    setMessage("");
    try {
      await sendTestNotificationEmail();
      setMessage(t("notifications.email.testSent"));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div>
          <h2 className="font-semibold">{t("notifications.email.title")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("notifications.email.intro")}</p>
        </div>

        {!user ? (
          <p className="text-sm">
            {t("notifications.email.loginRequired")} {" "}
            <Link to="/login" className="font-medium text-primary underline underline-offset-4">
              {t("nav.login")}
            </Link>
          </p>
        ) : (
          <>
            {preferencesFailed && (
              <Button type="button" variant="outline" onClick={() => setPreferencesRetry((value) => value + 1)}>
                {t("notifications.email.retrySettings")}
              </Button>
            )}
            <p className="text-sm">
              <span className="text-muted-foreground">{t("notifications.email.address")}: </span>
              <span className="font-medium">{user.email}</span>
              <span className="ml-2 text-xs text-muted-foreground">
                {emailVerified ? t("notifications.email.verified") : t("notifications.email.notVerified")}
              </span>
            </p>

            {!emailVerified && (
              <div className="flex flex-wrap items-end gap-3">
                {!codeSent ? (
                  <Button type="button" variant="outline" onClick={() => void sendVerificationCode()} disabled={busy}>
                    {t("notifications.email.sendCode")}
                  </Button>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="notification-email-code">{t("notifications.email.codeLabel")}</Label>
                      <input
                        id="notification-email-code"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={code}
                        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                        className="h-10 w-36 rounded-md border bg-background px-3 text-sm"
                      />
                    </div>
                    <Button type="button" variant="outline" onClick={() => void verifyCode()} disabled={busy || code.length !== 6}>
                      {t("notifications.email.confirmCode")}
                    </Button>
                  </>
                )}
              </div>
            )}

            {emailVerified && (
              <div className="space-y-2">
                <Button type="button" variant="outline" onClick={() => void sendTestEmail()} disabled={busy || loadingPreferences}>
                  {t("notifications.email.sendTest")}
                </Button>
                <p className="text-xs text-muted-foreground">{t("notifications.email.testNote")}</p>
              </div>
            )}

            <div className="max-w-sm space-y-1.5">
              <Label htmlFor="notification-district">{t("notifications.email.district")}</Label>
              <Select
                value={draft.district_id ?? ""}
                onValueChange={(value) => update("district_id", value)}
                disabled={loadingPreferences}
              >
                <SelectTrigger id="notification-district" className="min-h-11">
                  <SelectValue placeholder={t("pred.chooseDistrict")} />
                </SelectTrigger>
                <SelectContent>
                  {karnatakaDistricts.map((district) => (
                    <SelectItem key={district.id} value={district.id}>
                      {lang === "kn" ? district.nameKn ?? district.name : district.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <PreferenceCheckbox
                checked={draft.official_alerts}
                onCheckedChange={(checked) => update("official_alerts", checked === true)}
                label={t("notifications.email.official")}
              />
              <PreferenceCheckbox
                checked={draft.medium_flow}
                onCheckedChange={(checked) => update("medium_flow", checked === true)}
                label={t("notifications.email.medium")}
              />
              <PreferenceCheckbox
                checked={draft.high_flow}
                onCheckedChange={(checked) => update("high_flow", checked === true)}
                label={t("notifications.email.high")}
              />
            </div>

            {anySelected && (
              <PreferenceCheckbox
                checked={consent}
                onCheckedChange={(checked) => setConsent(checked === true)}
                label={t("notifications.email.consent")}
              />
            )}

            <p className="text-xs text-muted-foreground">{t("notifications.email.experimentalNote")}</p>
            <p className="text-xs text-muted-foreground">{t("notifications.email.setupNote")}</p>
            <Button type="button" onClick={() => void save()} disabled={saveDisabled}>
              {t("notifications.email.save")}
            </Button>
          </>
        )}

        {error && <p className="text-sm text-destructive" role="alert">{t("notifications.email.error")}</p>}
        {message && <p className="text-sm text-emerald-700 dark:text-emerald-300" role="status">{message}</p>}
      </CardContent>
    </Card>
  );
}

function PreferenceCheckbox({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean | "indeterminate") => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <Checkbox checked={checked} onCheckedChange={onCheckedChange} className="mt-0.5" />
      <span>{label}</span>
    </label>
  );
}
