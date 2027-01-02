/**
 * The site's one public address. ledgedesk.com is canonical everywhere: a NEXT_PUBLIC_SITE_URL still holding the old
 * agdesk.vercel.app address (as Vercel's settings did on 2 Jan 2027) is ignored, so it can't reach a canonical tag, a
 * link preview or a citation again.
 */
const env = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
export const SITE_URL = env && !/\.vercel\.app$/i.test(env) ? env : "https://ledgedesk.com";
