import { z } from "zod";

export const topics = [
  { value: "general", label: "General question" },
  { value: "advertisement", label: "Help with an advertisement" },
  { value: "payment", label: "Payment or package" },
  { value: "fraud", label: "Report fraud or a fake advertisement" },
  { value: "technical", label: "Website problem" },
  { value: "other", label: "Something else" },
] as const;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(80, "Name is too long."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^(\+?[0-9 ()-]{7,20})?$/, "Please enter a valid phone number, or leave it empty.")
    .transform((v) => v || null),
  topic: z.enum(["general", "advertisement", "payment", "fraud", "technical", "other"]),
  subject: z.string().trim().min(3, "Please add a short subject.").max(120, "Subject is too long."),
  message: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters.")
    .max(3000, "Message is too long (3,000 characters maximum)."),
  carRef: z
    .string()
    .trim()
    .max(300)
    .transform((v) => v || null),
});

export type ContactFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<keyof z.input<typeof contactSchema>, string>>;
};
