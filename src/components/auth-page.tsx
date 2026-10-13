import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { KeyRound, UserRound } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthApiError } from "@/lib/auth-api";
import { useAuth } from "@/lib/auth-state";
import { useApp } from "@/lib/app-state";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { t } = useApp();
  const { user, loading: authLoading, login, register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState("");

  const errorKeyFor = (error: unknown) => {
    if (error instanceof AuthApiError) {
      if (error.status === 409) return "auth.errorDuplicate";
      if (error.status === 401) return "auth.errorCredentials";
      if (error.status === 403) return "auth.errorCsrf";
      if (error.status === 422) return "auth.errorValidation";
      if (error.status === 0) return "auth.errorNetwork";
    }
    return "auth.errorGeneric";
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorKey("");
    if (mode === "register" && password !== confirmPassword) {
      setErrorKey("auth.errorPasswordMismatch");
      return;
    }
    setBusy(true);
    try {
      if (mode === "register") await register(email, password);
      else await login(email, password);
      await navigate({ to: "/" });
    } catch (error) {
      setErrorKey(errorKeyFor(error));
    } finally {
      setBusy(false);
    }
  }

  const isRegister = mode === "register";

  return (
    <AppShell>
      <div className="mx-auto max-w-md py-6 sm:py-12">
        <Card>
          <CardHeader className="space-y-2">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {isRegister ? <UserRound aria-hidden="true" /> : <KeyRound aria-hidden="true" />}
            </div>
            <CardTitle className="text-2xl">{t(isRegister ? "auth.registerTitle" : "auth.loginTitle")}</CardTitle>
            <CardDescription>{t(isRegister ? "auth.registerIntro" : "auth.loginIntro")}</CardDescription>
          </CardHeader>
          <CardContent>
            {authLoading ? (
              <p role="status" className="text-sm text-muted-foreground">{t("auth.loadingAccount")}</p>
            ) : user ? (
              <p className="text-sm text-muted-foreground">{t("auth.alreadySignedIn", { email: user.email })}</p>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="auth-email">{t("auth.email")}</Label>
                  <Input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="auth-password">{t("auth.password")}</Label>
                  <Input
                    id="auth-password"
                    name="password"
                    type="password"
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    required
                    minLength={12}
                    maxLength={128}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  {isRegister && <p className="text-xs text-muted-foreground">{t("auth.passwordHint")}</p>}
                </div>
                {isRegister && (
                  <div className="space-y-2">
                    <Label htmlFor="auth-confirm-password">{t("auth.confirmPassword")}</Label>
                    <Input
                      id="auth-confirm-password"
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={12}
                      maxLength={128}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                    />
                  </div>
                )}
                {errorKey && <p role="alert" className="text-sm font-medium text-destructive">{t(errorKey)}</p>}
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? t("auth.submitting") : t(isRegister ? "auth.createAccount" : "auth.loginAction")}
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  {t(isRegister ? "auth.haveAccount" : "auth.needAccount")} {" "}
                  <Link
                    to={isRegister ? "/login" : "/register"}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {t(isRegister ? "auth.loginTitle" : "auth.registerTitle")}
                  </Link>
                </p>
              </form>
            )}
          </CardContent>
        </Card>
        <p className="mt-4 text-center text-xs text-muted-foreground">{t("auth.localMvpNote")}</p>
      </div>
    </AppShell>
  );
}
