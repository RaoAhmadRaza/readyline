"use client";

/**
 * A script in the page's HTML that runs while the page is read, before first paint. When React draws the page in the
 * browser instead (a link, Back), a script never runs and React logs an error for it, so there it is plain text.
 */
export const InlineScript = ({ code }: { code: string }) => (
  <script type={typeof window === "undefined" ? undefined : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: code }} />
);
