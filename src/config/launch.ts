/** The live site, or a local rehearsal of it: dev pages are closed and open decisions fail the build. */
export const IS_LAUNCH = process.env.VERCEL_ENV === "production" || process.env.READYLINE_LAUNCH === "1";
