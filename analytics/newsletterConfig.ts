export const PUBLIC_MAILING_ADDRESS = '46 Shopping Plaza, Chagrin Falls, OH 44022' as const;
export const BUTTONDOWN_EMBED_BASE = 'https://buttondown.com/api/emails/embed-subscribe/' as const;
export const BUTTONDOWN_FREE_TIER_MAX_SUBSCRIBERS = 100 as const;

export interface ButtondownConfig {
  username: string;
  actionUrl: string;
  hostedUrl: string;
}

const VALID_USERNAME = /^[a-z0-9][a-z0-9_-]{1,63}$/i;
const DISABLED_USERNAME_SENTINELS = new Set([
  'false',
  'true',
  'null',
  'undefined',
  'off',
  'no',
  'none',
  'disabled',
  'placeholder',
  'changeme',
  'unset',
]);

export function resolveButtondownConfig(rawUsername?: string | null): ButtondownConfig | null {
  const trimmed = rawUsername?.trim() ?? '';
  if (!trimmed || DISABLED_USERNAME_SENTINELS.has(trimmed.toLowerCase()) || !VALID_USERNAME.test(trimmed)) return null;
  return {
    username: trimmed,
    actionUrl: `${BUTTONDOWN_EMBED_BASE}${trimmed}`,
    hostedUrl: `https://buttondown.com/${trimmed}`,
  };
}
