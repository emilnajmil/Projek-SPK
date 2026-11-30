/** Urutan alami kode: A1, A2, …, A10 (bukan A1, A10, A2). */
export function sortByKode<T extends { kode: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.kode.localeCompare(b.kode, "id", { numeric: true }));
}
