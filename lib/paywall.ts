/**
 * While the paywall is off, every account gets the full (Pro) feature set,
 * whatever plan it is on. Turn paid limits back on by setting
 * NEXT_PUBLIC_PAYWALL=on in the environment (Vercel → Settings → Environment
 * Variables) and redeploying. No code change needed.
 */
export const PAYWALL_ON = process.env.NEXT_PUBLIC_PAYWALL === 'on'
