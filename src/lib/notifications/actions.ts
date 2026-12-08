"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { notificationTarget } from "@/lib/data/notifications";
import { createClient } from "@/lib/supabase/server";

async function userId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, id: data?.claims?.sub ?? null };
}

export async function markAllRead() {
  const { supabase, id } = await userId();
  if (!id) redirect("/login?next=/dashboard/notifications");
  // Only read_at may be changed by users (database grant), and only on their own rows (RLS).
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", id).is("read_at", null);
  revalidatePath("/", "layout");
}

export async function openNotification(formData: FormData) {
  const nid = z.uuid().safeParse(formData.get("id"));
  const { supabase, id } = await userId();
  if (!id) redirect("/login?next=/dashboard/notifications");
  if (!nid.success) redirect("/dashboard/notifications");

  const { data } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", nid.data)
    .eq("user_id", id)
    .select("link")
    .maybeSingle();
  // A notification that is already read cannot be updated again; look up its link instead.
  let link = data?.link ?? null;
  if (!data) {
    const { data: row } = await supabase.from("notifications").select("link").eq("id", nid.data).maybeSingle();
    link = row?.link ?? null;
  }
  revalidatePath("/", "layout");
  redirect(notificationTarget(link));
}

export async function clearReadNotifications() {
  const { supabase, id } = await userId();
  if (!id) redirect("/login?next=/dashboard/notifications");
  await supabase.from("notifications").delete().eq("user_id", id).not("read_at", "is", null);
  revalidatePath("/", "layout");
}
