import { z } from "zod";

const email = z.string().trim().toLowerCase().min(1, "Please enter your email address.").email("Please enter a valid email address.").max(254);

export const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password.").max(72),
});

export const registerSchema = z.object({
  accountType: z.enum(["buyer", "seller"], { message: "Please choose an account type." }),
  fullName: z.string().trim().min(2, "Please enter your full name.").max(80, "Use 80 characters or fewer."),
  email,
  password: newPassword,
  terms: z.literal("on", { message: "Please accept the terms to continue." }),
});

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match." });

export type FormState<F extends string = string> = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Partial<Record<F, string>>;
  /** What the user typed (never passwords), so the form keeps it after an error. */
  values?: Record<string, string>;
  /** Email to offer "resend confirmation" for. */
  unconfirmedEmail?: string;
  /** Too many attempts: the time (ms since 1970) when the form may be used again. */
  retryAt?: number;
};

export function fieldErrorsOf<F extends string>(error: z.ZodError): Partial<Record<F, string>> {
  const out: Partial<Record<F, string>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as F;
    out[key] ??= issue.message;
  }
  return out;
}
