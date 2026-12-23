/** Identyfikator UUID z Core — tylko taki trafia do adresu powrotu i ścieżek panelu. */
export const isId = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
