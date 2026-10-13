import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Create account — Karnataka Flood Watch" }] }),
  component: () => <AuthPage mode="register" />,
});
