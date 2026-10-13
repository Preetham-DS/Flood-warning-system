import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Log in — Karnataka Flood Watch" }] }),
  component: () => <AuthPage mode="login" />,
});
