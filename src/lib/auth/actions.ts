"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { waitSeconds, waitText } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { getSiteOrigin } from "./origin";
import { safeNext } from "./redirect";
import {
  fieldErrorsOf,
  forgotSchema,
  loginSchema,
  registerSchema,
  resetSchema,
  type FormState,
} from "./schema";

const tooMany = "Too many attempts. Please wait a few minutes and try again.";
const generic = "Something went wrong. Please try again in a few minutes.";

/* ---------------------------------------------------------------- Log in */

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").slice(0, 300);

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = loginSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error), values };
  }
  // 10 tries per account and 100 per network every 15 minutes (password guessing).
  const wait = Math.max(
    await waitSeconds("login", 10, 900, { ip: true, id: parsed.data.email }),
    await waitSeconds("login-ip", 100, 900),
  );
  if (wait > 0) {
    return {
      status: "error",
      message: `Too many login attempts. For your safety, please wait ${waitText(wait)} before trying again.`,
      values,
      retryAt: Date.now() + wait * 1000,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    switch (error.code) {
      case "invalid_credentials":
        return { status: "error", message: "The email or password is incorrect.", values };
      case "email_not_confirmed":
        return {
          status: "error",
          message: "Please confirm your email address first. Open the link we sent to your inbox.",
          unconfirmedEmail: parsed.data.email,
          values,
        };
      case "over_request_rate_limit":
        return { status: "error", message: tooMany };
      default:
        console.error("login failed:", error.code, error.message);
        return { status: "error", message: generic };
    }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_banned")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profile?.is_banned) {
    await supabase.auth.signOut();
    return {
      status: "error",
      message: "This account has been suspended. Please contact support if you think this is a mistake.",
    };
  }

  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}

/* -------------------------------------------- Resend confirmation email */

export async function resendConfirmation(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = forgotSchema.safeParse({ email: formData.get("email") ?? "" });
  if (!parsed.success) return { status: "error", message: "Please enter a valid email address." };
  const resendWait = await waitSeconds("resend", 5, 3600);
  if (resendWait > 0) return { status: "error", message: `Too many emails requested. Please wait ${waitText(resendWait)}.` };

  const supabase = await createClient();
  const origin = await getSiteOrigin();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: { emailRedirectTo: `${origin}/auth/confirm?next=/dashboard` },
  });
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { status: "error", message: tooMany };
  }
  if (error) console.error("resend failed:", error.code, error.message);
  // Same answer either way, so nobody can test which emails have accounts.
  return { status: "success", message: "If that account is waiting for confirmation, a new email is on its way." };
}

/* --------------------------------------------------------------- Sign up */

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  if (formData.get("hp_extra_7")) return { status: "success" }; // spam bot
  const values = {
    accountType: text(formData, "accountType"),
    fullName: text(formData, "fullName"),
    email: text(formData, "email"),
    terms: text(formData, "terms"),
  };

  const parsed = registerSchema.safeParse({
    accountType: formData.get("accountType") ?? "",
    fullName: formData.get("fullName") ?? "",
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
    terms: formData.get("terms") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error), values };
  }
  // 20 new accounts per network per hour. Many Pakistani mobile users share one
  // IP address, so network-wide limits must stay generous.
  const wait = await waitSeconds("register", 20, 3600);
  if (wait > 0) {
    return { status: "error", message: `Too many sign-ups from this connection. Please wait ${waitText(wait)}.`, values };
  }

  const v = parsed.data;
  const supabase = await createClient();
  const origin = await getSiteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: v.email,
    password: v.password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/dashboard`,
      // Read by the database when the profile is created. "admin" is never accepted.
      data: { full_name: v.fullName, account_type: v.accountType },
    },
  });

  if (error) {
    switch (error.code) {
      case "weak_password":
        return { status: "error", fieldErrors: { password: "This password is too easy to guess. Please choose another." }, values };
      case "email_address_invalid":
        return { status: "error", fieldErrors: { email: "Please use a real email address." }, values };
      case "over_email_send_rate_limit":
      case "over_request_rate_limit":
        return { status: "error", message: tooMany };
      case "signup_disabled":
        return { status: "error", message: "New sign-ups are paused right now. Please try again later." };
      case "user_already_exists":
      case "email_exists":
        // Do not reveal that the email has an account.
        return { status: "success" };
      default:
        console.error("sign up failed:", error.code, error.message);
        return { status: "error", message: generic };
    }
  }

  // If email confirmation is switched off in Supabase, the user is logged in straight away.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/dashboard?welcome=1");
  }
  return { status: "success" };
}

/* --------------------------------------------------------------- Log out */

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

/* -------------------------------------------------------- Forgot password */

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = forgotSchema.safeParse({ email: formData.get("email") ?? "" });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: { email: text(formData, "email") } };
  }
  const resetWait = await waitSeconds("reset", 5, 3600);
  if (resetWait > 0) return { status: "error", message: `Too many reset emails requested. Please wait ${waitText(resetWait)}.` };

  const supabase = await createClient();
  const origin = await getSiteOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  });
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { status: "error", message: tooMany };
  }
  if (error) console.error("password reset failed:", error.code, error.message);
  return { status: "success" };
}

/* ------------------------------------------------------ Set new password */

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse({
    password: formData.get("password") ?? "",
    confirm: formData.get("confirm") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error) };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) {
    return { status: "error", message: "Your reset link has expired. Please request a new one." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    switch (error.code) {
      case "same_password":
        return { status: "error", fieldErrors: { password: "Please choose a password you have not used before." } };
      case "weak_password":
        return { status: "error", fieldErrors: { password: "This password is too easy to guess. Please choose another." } };
      case "reauthentication_needed":
        return { status: "error", message: "Your reset link has expired. Please request a new one." };
      default:
        console.error("update password failed:", error.code, error.message);
        return { status: "error", message: generic };
    }
  }

  revalidatePath("/", "layout");
  redirect("/dashboard?password=updated");
}

/* ------------------------------------------------------ Become a seller */

export async function becomeSeller(formData: FormData) {
  const back = formData.get("next") === "/sell" ? "/sell" : "/dashboard";
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) redirect(`/login?next=${back}`);

  // The database only allows buyer <-> seller here; it never allows "admin".
  const { error } = await supabase
    .from("profiles")
    .update({ role: "seller" })
    .eq("id", claims.claims.sub)
    .eq("role", "buyer");
  if (error) console.error("become seller failed:", error.message);

  revalidatePath("/", "layout");
  if (back === "/sell" && !error) redirect("/sell");
  redirect(error ? "/dashboard?seller=failed" : "/dashboard?seller=1");
}
