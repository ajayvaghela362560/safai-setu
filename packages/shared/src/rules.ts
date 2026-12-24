/** Business rules from the case study, as numbers the code can test against. */
export const RULES = {
  /** BR-01: two reports are probably the same spot within this distance and window. */
  DUP_RADIUS_M: 50,
  DUP_WINDOW_MS: 72 * 3600_000,
  /** The after photo must be taken within this distance of the before photo. */
  AFTER_MAX_DISTANCE_M: 50,
  /** F4: ask for a retake when GPS accuracy is worse than this. */
  GPS_RETAKE_ACCURACY_M: 30,
  /** BR-22: an op synced more than 24 h after it was made is flagged late_sync. */
  LATE_SYNC_MS: 24 * 3600_000,
  /** BR-22: a device clock that jumps by more than 5 min is flagged. */
  CLOCK_JUMP_MS: 5 * 60_000,
  /**
   * After vs before of the SAME task. The after photo is meant to be taken from
   * the same spot (the camera shows the before photo as a ghost), so an honest
   * pair is structurally similar: the sample pairs differ by only 3-10 bits.
   * Only a near-identical pair (re-shot dirty scene, nothing changed) is flagged.
   */
  SAME_SCENE_HAMMING: 2,
  /** TDD BR-03 near reuse across DIFFERENT tasks in the same H3 r9 cell (not yet checked in the MVP). */
  NEAR_DUP_HAMMING: 8,
  /** F7: appeals must be filed within 3 working days of a return. */
  APPEAL_WORKING_DAYS: 3,
  /** Escalation: to the Chief SI at 100 % of the SLA, to the DHO 24 h later. */
  ESCALATE_DHO_AFTER_MS: 24 * 3600_000,
  /** sync_ops are kept this long for idempotent replays. */
  SYNC_OPS_TTL_MS: 7 * 24 * 3600_000,
  MAX_CHANGES: 200,
  /** F4 photo rules. */
  PHOTO_MAX_PX: 1280,
  THUMB_PX: 320,
  WEBP_QUALITY: 0.7,
  MIN_BRIGHTNESS: 40,
  MIN_SHARPNESS: 60,
} as const;

/** Add working days (Mon–Sat; SMC field staff work six days) to a time. */
export function addWorkingDays(ms: number, days: number): number {
  const d = new Date(ms);
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    // IST is UTC+5:30, so shift before reading the weekday.
    const ist = new Date(d.getTime() + 5.5 * 3600_000);
    if (ist.getUTCDay() !== 0) left--;
  }
  return d.getTime();
}
