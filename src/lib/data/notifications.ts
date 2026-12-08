import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Notification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

export async function getUnreadCount(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  if (error) console.error("unread count failed:", error.message);
  return count ?? 0;
}

export async function getNotifications(userId: string): Promise<Notification[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, body, link, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(`notifications failed: ${error.message}`);
  return data.map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    link: n.link,
    readAt: n.read_at,
    createdAt: n.created_at,
  }));
}

/** Links stored in notifications that still exist on the website. */
export function notificationTarget(link: string | null): string {
  if (!link || !link.startsWith("/") || link.startsWith("//")) return "/dashboard";
  const known = ["/cars/", "/dashboard/listings", "/dashboard/enquiries", "/dashboard/messages", "/dashboard/payments", "/admin"];
  return known.some((k) => link.startsWith(k)) ? link : "/dashboard";
}
