import "server-only";

export const markerLimit = 500;

export function viewportResult<T extends unknown[]>(spots: T) {
  const data: T[number][] =
    spots.length > markerLimit ? spots.slice(0, markerLimit) : spots;
  return { data, meta: { truncated: data.length === markerLimit } };
}
