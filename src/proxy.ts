import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { noteMissingExam } from "@/components/status/missingExams";
import { movedPaths, newPathFor, unknownExamPath } from "@/components/status/routing";
import { PATH_HEADER, SESSION_COOKIE } from "@/config/cookies";
import { IS_LAUNCH } from "@/config/launch";
import { readMaintenance, retryAfterSeconds } from "@/config/maintenance";
import { redirects } from "@/config/redirects";
import { examPages } from "@/data/exams/pages";
import { loginPath, needsLogin, nextPath } from "@/lib/nextPath";

const MOVED = movedPaths(examPages, redirects);
const knownExams = new Set(examPages.map(({ slug }) => slug));

/** No route has this name, so it shows app/not-found.tsx, complete in the HTML and with a real 404. */
const NOT_HERE = "/not-here";
const MAINTENANCE_PAGE = "/maintenance";
const PAGE_TIMEOUT_MS = 5_000;
/** On the proxy's own request for the maintenance page, so that one isn't answered with the page again. */
const OWN_REQUEST = "x-readyline-maintenance";

/** Set by hand in a team member's browser, with the value of MAINTENANCE_BYPASS. The site never sets it. */
const BYPASS_COOKIE = "readyline_bypass";
const MIN_SECRET = 16;

const sha256 = (text: string) => createHash("sha256").update(text).digest();

function isTeam(request: NextRequest) {
  const secret = process.env.MAINTENANCE_BYPASS ?? "";
  const sent = request.cookies.get(BYPASS_COOKIE)?.value ?? "";
  return secret.length >= MIN_SECRET && timingSafeEqual(sha256(sent), sha256(secret));
}

/** The page's HTML, or one plain sentence if even that can't be rendered. */
async function maintenanceHtml(request: NextRequest) {
  try {
    const page = await fetch(new URL(MAINTENANCE_PAGE, request.url), {
      headers: { [OWN_REQUEST]: "1" },
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
    if (page.ok) return await page.text();
    console.error(`[maintenance] The page answered ${page.status}.`);
  } catch (error) {
    console.error("[maintenance] The page couldn't be fetched.", error);
  }
  return "<!doctype html><html lang=en><meta name=viewport content='width=device-width'><title>Updating | Readyline</title><h1>We're updating Readyline.</h1><p><a href=''>Try again</a></p></html>";
}

/** Next drops the status of a rewrite, so the page is fetched and answered here with its 503. */
async function maintenanceResponse(request: NextRequest, endsAt?: string) {
  const retryAfter = retryAfterSeconds(endsAt, Date.now());
  const headers = { "Cache-Control": "no-store", ...(retryAfter !== null && { "Retry-After": String(retryAfter) }) };
  const isPage = request.method === "GET" && !request.nextUrl.pathname.startsWith("/api/");
  if (!isPage) return NextResponse.json({ success: false, error: "We're updating Readyline." }, { status: 503, headers });
  return new NextResponse(await maintenanceHtml(request), { status: 503, headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } });
}

/**
 * Signed-in pages: without a session cookie, straight to the login. With one, the page gets its own address, so that
 * src/app/(app)/layout.tsx, which checks the session itself, can send an expired one to the login and back.
 */
function signedInPage(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const query = new URLSearchParams([...searchParams].filter(([name]) => name !== "_rsc")).toString();
  const path = nextPath(query ? `${pathname}?${query}` : pathname) ?? pathname;
  if (!request.cookies.has(SESSION_COOKIE)) {
    const response = NextResponse.redirect(new URL(loginPath(path), request.url), 303);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, path);
  return NextResponse.next({ request: { headers } });
}

/** `moved` is for tests: no exam has a former name yet. */
export async function route(request: NextRequest, moved = MOVED) {
  const { pathname } = request.nextUrl;
  const maintenance = readMaintenance(process.env.MAINTENANCE);
  if (maintenance.on && pathname !== "/api/health" && !isTeam(request)) {
    const isOwnRequest = pathname === MAINTENANCE_PAGE && request.headers.has(OWN_REQUEST);
    return isOwnRequest ? NextResponse.next() : maintenanceResponse(request, maintenance.endsAt);
  }
  const isClosed = (!maintenance.on && pathname === MAINTENANCE_PAGE) || (IS_LAUNCH && /^\/dev(\/|$)/.test(pathname));
  if (isClosed) return NextResponse.rewrite(new URL(NOT_HERE, request.url));

  const newPath = newPathFor(pathname, moved);
  if (newPath) {
    const url = request.nextUrl.clone();
    url.pathname = newPath;
    return NextResponse.redirect(url, 301);
  }

  const missing = unknownExamPath(pathname, knownExams);
  if (!missing) return needsLogin(pathname) ? signedInPage(request) : NextResponse.next();
  if (request.method === "GET") noteMissingExam(missing);
  return NextResponse.rewrite(new URL(NOT_HERE, request.url));
}

export const proxy = (request: NextRequest) => route(request);

export const config = {
  // Everything but static files.
  matcher: "/((?!_next/static|_next/image|.*\\.(?:avif|webp|png|jpg|jpeg|svg|ico|glb|woff2|css|js|map)$).*)",
};
