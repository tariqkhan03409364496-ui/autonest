import { firstName, getCurrentUser } from "@/lib/auth/session";
import { getUnreadCount } from "@/lib/data/notifications";
import { SiteNav } from "./site-nav";

/** Reads the login session (per request) and renders the navigation for it. */
export async function HeaderNav() {
  const user = await getCurrentUser();
  if (!user) return <SiteNav account={{ state: "guest" }} />;
  const unread = await getUnreadCount(user.id);
  return (
    <SiteNav
      account={{ state: "user", name: firstName(user), email: user.email, isAdmin: user.role === "admin", unread }}
    />
  );
}
