"use server";

import { allow } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { contactSchema, type ContactFormState } from "./schema";

export async function sendSupportMessage(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  // Hidden "website" field: real people leave it empty, spam bots fill it in.
  if (formData.get("hp_extra_7")) {
    return { status: "success" };
  }

  const parsed = contactSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    topic: formData.get("topic") ?? "general",
    subject: formData.get("subject") ?? "",
    message: formData.get("message") ?? "",
    carRef: formData.get("carRef") ?? "",
  });

  if (!parsed.success) {
    const fieldErrors: ContactFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<ContactFormState["fieldErrors"]>;
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }

  // 10 messages per network per hour.
  if (!(await allow("contact", 10, 3600))) {
    return { status: "error", message: "You have sent several messages already. Please wait an hour or email us instead." };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const v = parsed.data;

  const { error } = await supabase.from("support_messages").insert({
    user_id: claims?.claims.sub ?? null,
    name: v.name,
    email: v.email,
    phone: v.phone,
    topic: v.topic,
    subject: v.subject,
    message: v.message,
    car_ref: v.carRef,
  });

  if (error) {
    console.error("support message insert failed:", error.message);
    return {
      status: "error",
      message: "Sorry, your message could not be sent. Please try again in a few minutes.",
    };
  }

  return { status: "success" };
}
