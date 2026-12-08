"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const id = z.uuid();

/** Uses one unlock from the buyer's package (the database does the counting). */
export async function unlockContact(formData: FormData) {
  const carId = id.safeParse(formData.get("carId"));
  const back = String(formData.get("back") ?? "/cars");
  const safeBack = back.startsWith("/cars/") ? back : "/cars";
  if (!carId.success) redirect("/cars");

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect(`/login?next=${encodeURIComponent(safeBack)}`);

  const { error } = await supabase.rpc("unlock_seller_contact", { p_car_id: carId.data });
  if (error) {
    if (error.message === "NO_ACTIVE_PACKAGE") redirect(`/packages?car=${carId.data}`);
    console.error("unlock failed:", error.code, error.message);
    redirect(`${safeBack}?contact=error`);
  }
  redirect(`${safeBack}?contact=unlocked#contact`);
}

/** Opens (or reuses) the chat with the seller of this ad. */
export async function startChat(formData: FormData) {
  const carId = id.safeParse(formData.get("carId"));
  const back = String(formData.get("back") ?? "/cars");
  const safeBack = back.startsWith("/cars/") ? back : "/cars";
  if (!carId.success) redirect("/cars");

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect(`/login?next=${encodeURIComponent(safeBack)}`);

  // Chat needs the seller unlocked first. This is free if already unlocked.
  const unlock = await supabase.rpc("unlock_seller_contact", { p_car_id: carId.data });
  if (unlock.error) {
    if (unlock.error.message === "NO_ACTIVE_PACKAGE") redirect(`/packages?car=${carId.data}&need=messaging`);
    console.error("unlock before chat failed:", unlock.error.code, unlock.error.message);
    redirect(`${safeBack}?contact=error`);
  }

  const { data, error } = await supabase.rpc("start_conversation", { p_car_id: carId.data });
  if (error || typeof data !== "string") {
    if (error?.message === "NO_MESSAGING_ACCESS") redirect(`/packages?car=${carId.data}&need=messaging`);
    console.error("start chat failed:", error?.code, error?.message);
    redirect(`${safeBack}?contact=error`);
  }
  redirect(`/dashboard/messages/${data}`);
}

const messageSchema = z.object({
  conversationId: z.uuid(),
  body: z.string().trim().min(1, "Please write a message.").max(2000, "Messages can be up to 2,000 characters."),
});

export type SendState = { status: "idle" | "error" | "sent"; message?: string; sentAt?: number };

export async function sendMessage(_prev: SendState, formData: FormData): Promise<SendState> {
  const parsed = messageSchema.safeParse({ conversationId: formData.get("conversationId"), body: formData.get("body") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { status: "error", message: "Your session has ended. Please log in again." };

  // The database checks the sender is in this chat and (for buyers) still has messaging.
  const { error } = await supabase
    .from("messages")
    .insert({ conversation_id: parsed.data.conversationId, sender_id: userId, body: parsed.data.body });
  if (error) {
    if (error.code === "P0429") {
      return { status: "error", message: "You are sending messages too quickly. Please wait a minute." };
    }
    if (error.code === "42501") {
      return { status: "error", message: "Your package has run out. Get a package with messaging to keep chatting." };
    }
    console.error("send message failed:", error.code, error.message);
    return { status: "error", message: "Your message could not be sent. Please try again." };
  }
  return { status: "sent", sentAt: Date.now() };
}
