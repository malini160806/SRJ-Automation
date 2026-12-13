function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Case-insensitive, whitespace-trimmed exact match for a department name. */
export function departmentMatcher(department: string): RegExp {
  return new RegExp(`^${escapeRegExp(department.trim())}$`, 'i');
}
