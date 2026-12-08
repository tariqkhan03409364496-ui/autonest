import type { SortValue } from "./search-options";

/** Filters exactly as they appear in the address bar (?brand=toyota&city=1 ...). */
export type CarFilters = {
  q?: string;
  brand?: string;
  model?: string;
  category?: string;
  city?: number;
  priceMin?: number;
  priceMax?: number;
  yearMin?: number;
  yearMax?: number;
  condition?: "new" | "used";
  fuel?: string;
  transmission?: string;
  sort: SortValue;
  page: number;
};

