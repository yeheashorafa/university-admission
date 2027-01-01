/**
 * The path a new application takes. V1 offers one, so the student has nothing to choose: the server's list
 * decides. With none, or with several and no way to choose yet, there is no path and the wizard stops.
 */
export function soleOfferedPath<T>(types: readonly T[] | undefined): T | undefined {
  return types?.length === 1 ? types[0] : undefined;
}
