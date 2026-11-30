export function studentSortDirection(value: string) {
  if (!value) return undefined;
  return value.endsWith('-desc') ? 'descending' as const : 'ascending' as const;
}

export function sortStudentsByName<T>(
  rows: T[],
  value: string,
  nameOf: (row: T) => string,
  surnameOf?: (row: T) => string,
) {
  if (!value) return rows;
  const last = value.startsWith('last-');
  const direction = value.endsWith('-desc') ? -1 : 1;
  const surname = (row: T) => surnameOf?.(row) || nameOf(row).trim().split(/\s+/).at(-1) || '';
  const key = last ? surname : nameOf;
  return [...rows].sort((a, b) => direction * (
    key(a).localeCompare(key(b), 'en-AU', {sensitivity: 'base'}) ||
    nameOf(a).localeCompare(nameOf(b), 'en-AU', {sensitivity: 'base'})
  ));
}
