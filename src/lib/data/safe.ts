/**
 * Use as .catch(logEmpty) on a data call: if the database is briefly
 * unreachable, the section shows its empty state instead of crashing the page.
 */
export function logEmpty(error: unknown): never[] {
  console.error(error instanceof Error ? error.message : error);
  return [];
}
