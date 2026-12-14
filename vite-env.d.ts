/// <reference types="vite/client" />

interface ImportMetaEnv {
  // GA4 measurement id (G-XXXX). Set in Vercel project env (Production) to enable
  // analytics; absent/blank => the <Analytics> component is a no-op. Must carry
  // the VITE_ prefix to be exposed to client code by Vite.
  readonly VITE_GA_MEASUREMENT_ID?: string;
  // Cloudflare Web Analytics beacon token (32 hex chars, from the site's JS
  // snippet in Cloudflare; not the site tag). Absent/malformed => no beacon.
  // Set in Vercel Production only.
  readonly VITE_CF_BEACON_TOKEN?: string;
  // Optional Buttondown publication username for the native hosted email embed
  // (free tier up to 100 subscribers; external form POST requires operator gate).
  readonly VITE_BUTTONDOWN_USERNAME?: string;
  // Gate enabling direct OIA Track B /ai-reliability links once oia-web deploys 200.
  readonly VITE_OIA_TRACK_B_LIVE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
