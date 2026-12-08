import { z } from "zod";
import { featureOptions, MAX_PHOTOS, MIN_PHOTOS, MIN_YEAR } from "@/config/car-options";
import { normalizePkMobile } from "@/lib/phone";

const intField = (label: string) =>
  z.coerce.number({ message: `Please enter the ${label}.` }).int(`Please enter a whole number.`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer.`)
    .transform((v) => (v === "" ? null : v));

const phone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizePkMobile(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a Pakistani mobile number, e.g. 0300 1234567." });
      return z.NEVER;
    }
    return n;
  });

export const adSchema = z.object({
  carId: z.uuid(),
  brandId: intField("brand").positive("Please choose a brand."),
  modelId: intField("model").positive("Please choose a model."),
  categoryId: z.coerce.number().int().positive().nullable().catch(null),
  year: intField("year").min(MIN_YEAR, "Please choose the year.").max(new Date().getFullYear() + 1, "Please choose the year."),
  condition: z.enum(["new", "used"], { message: "Please choose the condition." }),
  fuelType: z.enum(["petrol", "diesel", "hybrid", "electric", "cng", "lpg"], { message: "Please choose the fuel type." }),
  transmission: z.enum(["manual", "automatic"], { message: "Please choose the transmission." }),
  assembly: z.enum(["local", "imported"], { message: "Please choose local or imported." }),
  mileageKm: intField("mileage").min(0, "Mileage cannot be negative.").max(2_000_000, "Please check the mileage."),
  engineCc: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .pipe(z.number().int("Please enter a whole number.").min(50, "Please check the engine size.").max(10000, "Please check the engine size.").nullable()),
  color: optionalText(40),
  registeredCity: optionalText(60),
  cityId: intField("city").positive("Please choose the city where the car is."),
  price: intField("price").min(10_000, "The price must be at least PKR 10,000.").max(2_000_000_000, "Please check the price."),
  title: z.string().trim().min(5, "Use at least 5 characters.").max(120, "Use 120 characters or fewer."),
  description: z.string().trim().max(5000, "Use 5,000 characters or fewer."),
  features: z.array(z.enum(featureOptions)).max(50),
  photos: z
    .array(z.string().max(300))
    .min(MIN_PHOTOS, "Please add at least one photo.")
    .max(MAX_PHOTOS, `You can add up to ${MAX_PHOTOS} photos.`),
  phone,
  whatsapp: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = normalizePkMobile(v);
      if (!n) {
        ctx.addIssue({ code: "custom", message: "Enter a Pakistani mobile number, or leave it empty." });
        return z.NEVER;
      }
      return n;
    }),
});

export type AdField = keyof z.input<typeof adSchema>;

export type AdFormState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Partial<Record<AdField, string>>;
};

/** Photos must be in the seller's own folder for this ad, with a random file name. */
export function isOwnPhotoPath(path: string, userId: string, carId: string) {
  const re = new RegExp(`^${userId}/${carId}/[0-9a-f-]{36}\\.(webp|jpg)$`);
  return re.test(path);
}
