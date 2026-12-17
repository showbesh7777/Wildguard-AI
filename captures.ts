/** App link for a captured photo stored in the captures bucket. */
export function captureUrl(path: string | null | undefined): string | null {
  return path ? `/api/public/captures/${path}` : null;
}
