import { redirect } from "next/navigation";

// This page previously duplicated a broken, disconnected version of
// profile creation — it wrote {name, email} straight to localStorage
// without ever calling the API, so no User row was ever created and the
// profile had no id. /profile already has the real, working
// implementation (calls /api/profile, handles email verification, saves
// the DB-returned user with its real id) — so this route just forwards
// there instead of maintaining two divergent onboarding flows.
export default function SignupRedirectPage() {
  redirect("/profile");
}
