"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { normalizePkMobile } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<"fullName" | "cityId" | "bio" | "phone" | "whatsapp" | "avatar", string>>;
};

const schema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name.").max(80, "Use 80 characters or fewer."),
  cityId: z
    .string()
    .transform((v) => (v ? Number(v) : null))
    .pipe(z.number().int().positive().nullable()),
  bio: z.string().trim().max(500, "Use 500 characters or fewer."),
  avatarPath: z.string().max(300),
  phone: z.string().trim(),
  whatsapp: z.string().trim(),
});

export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Your session has ended. Please log in again." };

  const parsed = schema.safeParse({
    fullName: formData.get("fullName") ?? "",
    cityId: formData.get("cityId") ?? "",
    bio: formData.get("bio") ?? "",
    avatarPath: formData.get("avatarPath") ?? "",
    phone: formData.get("phone") ?? "",
    whatsapp: formData.get("whatsapp") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: ProfileState["fieldErrors"] = {};
    for (const i of parsed.error.issues) fieldErrors[i.path[0] as keyof typeof fieldErrors] ??= i.message;
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }
  const v = parsed.data;

  // A new photo must be in the user's own avatar folder.
  if (v.avatarPath && !new RegExp(`^${user.id}/avatar-[0-9a-f-]{36}\\.(webp|jpg)$`).test(v.avatarPath)) {
    return { status: "error", fieldErrors: { avatar: "Please upload the photo again." } };
  }

  const isSeller = user.role !== "buyer";
  const phone = v.phone ? normalizePkMobile(v.phone) : null;
  const whatsapp = v.whatsapp ? normalizePkMobile(v.whatsapp) : null;
  if (isSeller && v.phone && !phone) return { status: "error", fieldErrors: { phone: "Enter a Pakistani mobile number, e.g. 0300 1234567." } };
  if (isSeller && v.whatsapp && !whatsapp) return { status: "error", fieldErrors: { whatsapp: "Enter a Pakistani mobile number, or leave it empty." } };

  const supabase = await createClient();
  const { data: before } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).maybeSingle();

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: v.fullName,
      city_id: v.cityId,
      bio: v.bio || null,
      ...(v.avatarPath ? { avatar_url: v.avatarPath } : {}),
      ...(formData.get("removeAvatar") === "1" && !v.avatarPath ? { avatar_url: null } : {}),
    })
    .eq("id", user.id);
  if (error) {
    console.error("profile update failed:", error.message);
    return { status: "error", message: "Your profile could not be saved. Please try again." };
  }

  // Remove the old photo file when it was replaced or removed.
  const old = before?.avatar_url;
  const removed = formData.get("removeAvatar") === "1" || !!v.avatarPath;
  if (old && removed && old !== v.avatarPath && old.startsWith(`${user.id}/`)) {
    await supabase.storage.from("avatars").remove([old]);
  }

  if (isSeller && phone) {
    const { error: contactError } = await supabase
      .from("seller_contacts")
      .upsert({ seller_id: user.id, phone, whatsapp });
    if (contactError) {
      console.error("contact update failed:", contactError.message);
      return { status: "error", message: "Your profile was saved, but the phone number could not be updated." };
    }
  }

  revalidatePath("/", "layout");
  return { status: "success", message: "Your profile has been saved." };
}
