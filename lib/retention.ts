/**
 * Retention rules for disruption reports. Shared by the public API (which hides
 * expired reports immediately) and the cleanup job (which deletes them later).
 */

/** A report expires this long after its last activity (creation or vote). */
export const REPORT_TTL_MS = 4 * 60 * 60 * 1000;

/** A report is removed once its reliability score drops to this value. */
export const MIN_VOTES = -10;

export function activeReportsFilter(now = Date.now()) {
  return {
    updatedAt: { gte: new Date(now - REPORT_TTL_MS) },
    votes: { gt: MIN_VOTES },
  };
}
