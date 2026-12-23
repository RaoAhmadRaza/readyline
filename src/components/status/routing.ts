// Where moved URLs go, and which exam URLs nobody knows. Pure: src/proxy.ts applies it to each request.

type Exam = { slug: string; formerSlugs: string[] };
type Rule = { source: string; destination: string };

const MAX_PATH = 200;

export const movedPaths = (exams: Exam[], rules: Rule[]): ReadonlyMap<string, string> =>
  new Map([
    ...rules.map(({ source, destination }) => [source, destination] as const),
    ...exams.flatMap(({ slug, formerSlugs }) => formerSlugs.map((former) => [`/exams/${former}`, `/exams/${slug}`] as const)),
  ]);

/** The current URL for a moved one or anything below it, or null. The longest match wins. */
export function newPathFor(pathname: string, moved: ReadonlyMap<string, string>): string | null {
  const path = pathname.replace(/\/+$/, "");
  for (let end = path.length; end > 0; end = path.lastIndexOf("/", end - 1)) {
    const target = moved.get(path.slice(0, end));
    // One slash at a time: "//evil.com" would be another site.
    if (target) return (target + path.slice(end)).replace(/\/{2,}/g, "/");
  }
  return null;
}

/** The path to log when it names an exam we don't have, or null. */
export function unknownExamPath(pathname: string, known: ReadonlySet<string>): string | null {
  const slug = /^\/exams\/([^/]+)/.exec(pathname)?.[1];
  return slug === undefined || known.has(slug) ? null : pathname.slice(0, MAX_PATH);
}
