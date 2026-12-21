"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { InfoIcon } from "./icons";
import { FOUND_BY, formatDay, groupByMonth, normaliseRef, refId, type Correction } from "./logic";
import { arrive, CopyLink, TrustH2 } from "./TrustShell";

type Page = { items: Correction[]; total: number };
type Filter = { exam: string; q: string };
type Props = { initial: Page; exams: { key: string; name: string }[] };

const fetchPage = async ({ exam, q }: Filter, page: number, fixture: boolean, signal?: AbortSignal): Promise<Page> => {
  const params = new URLSearchParams({ page: String(page) });
  if (exam) params.set("exam", exam);
  if (q) params.set("ref", q);
  if (fixture) params.set("fixture", "1");
  const response = await fetch(`/api/corrections?${params}`, { signal });
  if (!response.ok) throw new Error(`corrections: ${response.status}`);
  return response.json();
};

/** ?exam=b2c&q=B2C-0142 (and ?fixture=1 in development), kept in step with the filters without a new history entry. */
function writeUrl({ exam, q }: Filter, fixture: boolean) {
  const params = new URLSearchParams();
  if (fixture) params.set("fixture", "1");
  if (exam) params.set("exam", exam);
  if (q) params.set("q", normaliseRef(q).slice(1));
  const search = params.size ? `?${params}` : "";
  window.history.replaceState(window.history.state, "", `${window.location.pathname}${search}${window.location.hash}`);
}

const noSubscribe = () => () => {};

function readUrl(search: string, exams: Props["exams"]) {
  const params = new URLSearchParams(search);
  const exam = params.get("exam") ?? "";
  return { exam: exams.some(({ key }) => key === exam) ? exam : "", q: params.get("q") ?? "", fixture: params.get("fixture") === "1" };
}

function CorrectionCard({ row }: { row: Correction }) {
  const id = refId(row.ref);
  return (
    <article id={id} className="tp-card tp-fix" data-arrive="" tabIndex={-1} aria-label={`Correction ${row.ref}`}>
      <div className="tp-fix-head">
        <p className="tp-fix-meta">
          <time dateTime={row.date}>{formatDay(row.date)}</time>
          <span aria-hidden="true">|</span>
          <span className="tp-ref">{row.ref}</span>
          <span aria-hidden="true">|</span>
          <span>{row.section}</span>
        </p>
        <CopyLink id={id} label={`correction ${row.ref}`} />
      </div>
      <dl className="tp-fix-dl">
        <div>
          <dt>What was wrong</dt>
          <dd>{row.wrong}</dd>
        </div>
        <div>
          <dt>What changed</dt>
          <dd>{row.changed}</dd>
        </div>
        <div>
          <dt>Rescored</dt>
          <dd>
            {row.rescored ? (
              <span className="tp-pill" data-tone="mint">
                Yes · learners who answered it were rescored on {formatDay(row.rescoredOn!)}
              </span>
            ) : (
              <span className="tp-pill" data-tone="pale">
                No · the right answer did not change
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt>Found by</dt>
          <dd>{FOUND_BY[row.foundBy]}</dd>
        </div>
      </dl>
    </article>
  );
}

export function CorrectionsList({ initial, exams }: Props) {
  /** The filters the address asked for; null while prerendering and hydrating, so nothing loads twice. */
  const search = useSyncExternalStore(noSubscribe, () => window.location.search, () => null);
  const fromUrl = useMemo(() => (search === null ? null : readUrl(search, exams)), [search, exams]);
  const [edited, setFilter] = useState<Filter | null>(null);
  const urlFilter = edited ?? fromUrl;
  const filter = urlFilter ?? { exam: "", q: "" };
  const isFixture = fromUrl?.fixture ?? false;
  const isEdited = edited !== null;
  /** The filter by value: "b2c0142" and "B2C-0142" are one search, so rewriting the address doesn't reload. */
  const filterKey = urlFilter ? JSON.stringify([urlFilter.exam, normaliseRef(urlFilter.q)]) : null;
  /** The list on screen, with the filter it was loaded for and the last page it holds. */
  const [data, setData] = useState({ ...initial, key: "", page: 1 });
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const firstNew = useRef<string | null>(null);
  const latestKey = useRef<string | null>(null);
  const hasArrived = useRef(false);

  useEffect(() => {
    if (filterKey === null) return;
    latestKey.current = filterKey;
    const [exam, ref] = JSON.parse(filterKey) as [string, string];
    const wanted = { exam, q: ref.slice(1) };
    writeUrl(wanted, isFixture);
    const isPlain = !exam && !ref && !isFixture;
    const controller = new AbortController();
    const load = isPlain ? Promise.resolve(initial) : fetchPage(wanted, 1, isFixture, controller.signal);
    load.then(
      (next) => {
        setData({ ...next, key: filterKey, page: 1 });
        setError(null);
        // Announce only what the learner asked for, not the first load.
        if (isEdited) setSaid(`${next.items.length} correction${next.items.length === 1 ? "" : "s"} shown`);
        // A link to /corrections#B2C-0142 lands once its card exists; later filtering leaves focus where it is.
        if (!hasArrived.current) {
          hasArrived.current = true;
          requestAnimationFrame(arrive);
        }
      },
      (reason: unknown) => {
        if (controller.signal.aborted) return;
        setError("Couldn't load corrections. Check your connection and try again.");
        console.error(reason);
      },
    );
    return () => controller.abort();
  }, [filterKey, isFixture, isEdited, initial]);

  // After "Load more": focus the first new card.
  useEffect(() => {
    if (!firstNew.current) return;
    document.getElementById(firstNew.current)?.focus();
    firstNew.current = null;
  }, [data]);

  /** Load more waits for the current filter's list, runs once at a time, and drops an answer for an old filter. */
  const canLoadMore = !isLoadingMore && data.key === (filterKey ?? "") && data.items.length < data.total;
  const loadMore = async () => {
    if (!canLoadMore) return;
    const key = data.key;
    setIsLoadingMore(true);
    try {
      const next = await fetchPage(filter, data.page + 1, isFixture);
      if (latestKey.current !== null && latestKey.current !== key) return;
      firstNew.current = next.items[0] ? refId(next.items[0].ref) : null;
      setData((was) => ({ items: [...was.items, ...next.items], total: next.total, key, page: was.page + 1 }));
      setError(null);
      setSaid(`${data.items.length + next.items.length} corrections shown`);
    } catch (reason) {
      setError("Couldn't load more corrections. Try again.");
      console.error(reason);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const ref = filter.q ? normaliseRef(filter.q) : "";
  const examName = exams.find(({ key }) => key === filter.exam)?.name;

  return (
    <>
      {/* A search result page isn't worth indexing: the plain list is. */}
      {filter.q && <meta name="robots" content="noindex" />}
      <div className="tp-filters">
        <div className="tp-pill-row" role="group" aria-label="Exam">
          {[{ key: "", name: "All" }, ...exams].map(({ key, name }) => (
            <button key={key || "all"} type="button" className="tp-filter" aria-pressed={filter.exam === key} onClick={() => setFilter({ ...filter, exam: key })}>
              {name}
            </button>
          ))}
        </div>
        <div className="tp-search">
          <label htmlFor="tp-ref" className="tp-label">
            Find a reference
          </label>
          <input
            id="tp-ref"
            type="search"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            placeholder="#B2C-0142"
            value={filter.q}
            onChange={(event) => setFilter({ ...filter, q: event.target.value })}
          />
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      {error && (
        <p className="tp-error" role="alert">
          {error}
        </p>
      )}

      {data.total === 0 && !error && (
        <div className="tp-card tp-empty">
          <InfoIcon className="tp-empty-icon" />
          {ref ? (
            <p>
              No correction for {ref}. That question hasn&rsquo;t needed one.{" "}
              <button type="button" className="tp-text-btn" onClick={() => setFilter({ ...filter, q: "" })}>
                Clear search
              </button>
            </p>
          ) : examName ? (
            <p>No corrections for {examName} yet.</p>
          ) : (
            <p>No corrections yet. When we fix a question, it appears here with what was wrong.</p>
          )}
        </div>
      )}

      {groupByMonth(data.items).map(({ id, title, items }) => (
        <section key={id} className="tp-section" aria-labelledby={id}>
          <TrustH2 id={id}>{title}</TrustH2>
          <div className="tp-entries">
            {items.map((row) => (
              <CorrectionCard key={row.ref} row={row} />
            ))}
          </div>
        </section>
      ))}

      {data.total > 0 && (
        <div className="tp-more">
          <p className="tp-fineprint">
            Showing {data.items.length} of {data.total}
          </p>
          {data.items.length < data.total && (
            <button type="button" className="tp-more-btn" onClick={loadMore} disabled={!canLoadMore} aria-busy={isLoadingMore}>
              Load more
            </button>
          )}
        </div>
      )}
    </>
  );
}
