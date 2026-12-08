import { firstName, getCurrentUser } from "@/lib/auth/session";
import { SiteNav } from "./site-nav";

/** Reads the login session (per request) and renders the navigation for it. */
export async function HeaderNav() {
  const user = await getCurrentUser();
  if (!user) return <SiteNav account={{ state: "guest" }} />;
  return (
    <SiteNav
      account={{ state: "user", name: firstName(user), email: user.email, isAdmin: user.role === "admin" }}
    />
  );
}
