// Choices shown in the "Post an ad" form. Values match the database enums.

export const conditionOptions = [
  { value: "used", label: "Used" },
  { value: "new", label: "New" },
] as const;

export const fuelOptions = [
  { value: "petrol", label: "Petrol" },
  { value: "diesel", label: "Diesel" },
  { value: "hybrid", label: "Hybrid" },
  { value: "electric", label: "Electric" },
  { value: "cng", label: "CNG" },
  { value: "lpg", label: "LPG" },
] as const;

export const transmissionOptions = [
  { value: "manual", label: "Manual" },
  { value: "automatic", label: "Automatic" },
] as const;

export const assemblyOptions = [
  { value: "local", label: "Local" },
  { value: "imported", label: "Imported" },
] as const;

export const featureOptions = [
  "Air conditioning",
  "Climate control",
  "Power steering",
  "Power windows",
  "Power mirrors",
  "ABS",
  "Airbags",
  "Alloy rims",
  "Immobilizer",
  "Keyless entry",
  "Push start",
  "Cruise control",
  "Navigation",
  "Reverse camera",
  "Parking sensors",
  "Sunroof",
  "Leather seats",
  "Steering controls",
  "Bluetooth",
  "USB / AUX",
  "Rear AC vents",
  "Fog lights",
  "LED headlights",
  "Cool box",
] as const;

export const MIN_YEAR = 1970;
export const MAX_PHOTOS = 20;
export const MIN_PHOTOS = 1;

export function yearOptions(): number[] {
  const last = new Date().getFullYear() + 1;
  return Array.from({ length: last - MIN_YEAR + 1 }, (_, i) => last - i);
}
