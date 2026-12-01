export const OIA_TRACK_B_LIVE =
  (typeof import.meta !== 'undefined' &&
    Boolean((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_OIA_TRACK_B_LIVE === 'true')) ||
  (typeof process !== 'undefined' && process.env?.VITE_OIA_TRACK_B_LIVE === 'true');

export const AI_RELIABILITY_TARGET_URL =
  'https://www.orionintelligenceagency.com/ai-reliability?utm_source=danmercede&utm_medium=referral&utm_campaign=track_b_bridge';
export const AI_RELIABILITY_FALLBACK_URL =
  'https://www.orionintelligenceagency.com/readiness-scan?utm_source=danmercede&utm_medium=referral&utm_campaign=track_b_bridge';

export function resolveTrackBBridgeHref(live: boolean = OIA_TRACK_B_LIVE): string {
  return live ? AI_RELIABILITY_TARGET_URL : AI_RELIABILITY_FALLBACK_URL;
}
