export const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "year-desc", label: "Year: newest model" },
  { value: "mileage-asc", label: "Mileage: lowest" },
] as const;
export type SortValue = (typeof sortOptions)[number]["value"];
