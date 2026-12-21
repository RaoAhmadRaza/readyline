import "server-only";
import { evaluate } from "@mdx-js/mdx";
import Link from "next/link";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
import { guideQuestion } from "@/mocks/guideChecks";
import { CodeFigure } from "./CodeFigure";
import { formatDate, type TopicUpdate } from "./content";
import { CopyLink } from "./CopyLink";
import { GuideQuickCheck } from "./GuideQuickCheck";
import { highlight } from "./highlight";

// The parts a topic is written with (content/guide/<exam>/<section>.mdx). content.ts lints their order at build.

type Children = { children?: ReactNode };

function Topic({ id, title, updated, status, children }: Children & { id: string; title: string; updated?: TopicUpdate; status?: string }) {
  if (status === "unwritten") return null;
  return (
    <section className="gs-topic" aria-labelledby={id}>
      <div className="gs-topic-head">
        {/* Focus lands here on arrival from an explanation link. */}
        <h2 id={id} tabIndex={-1} data-topic="" className="gs-h2">
          {title}
        </h2>
        <CopyLink id={id} title={title} />
      </div>
      {updated && (
        <p className="gs-updated">
          <Link href="/updates">
            Updated {formatDate(updated.date)} for {updated.release}
          </Link>
        </p>
      )}
      {children}
    </section>
  );
}

const Idea = ({ children }: Children) => <div className="gs-idea gs-prose">{children}</div>;

const WhenToUse = ({ children }: Children) => (
  <>
    <h3 className="gs-h3">When to use it</h3>
    <div className="gs-when gs-prose">{children}</div>
  </>
);

const MixUp = ({ children }: Children) => (
  <div className="gs-mixup">
    <span className="gs-neq" aria-hidden="true">
      ≠
    </span>
    <div>
      <h3 className="gs-label">Easy to mix up</h3>
      <div className="gs-mixup-text">{children}</div>
    </div>
  </div>
);

/** MDX renders a fenced code block as <pre><code className="language-x">. WorkedExample takes it out and highlights it. */
const Fence = ({ children }: Children) => <pre>{children}</pre>;

const codeOf = (fence: ReactElement<Children>) => {
  const code = fence.props.children as ReactElement<{ children?: unknown }>;
  return String(code.props.children ?? "").replace(/\n$/, "");
};

async function WorkedExample({ file, lang, children }: Children & { file: string; lang: string }) {
  const parts = Children.toArray(children);
  const fence = parts.find((part): part is ReactElement<Children> => isValidElement(part) && part.type === Fence);
  if (!fence) throw new Error(`Guide: <WorkedExample file="${file}"> needs a fenced code block`);
  const source = codeOf(fence);
  return (
    <>
      <h3 className="gs-h3">Worked example</h3>
      <CodeFigure file={file} source={source} tokens={await highlight(source, lang)} />
      {parts.filter((part) => part !== fence)}
    </>
  );
}

/** The Sales exams' worked example: a short scenario instead of code. */
const Scenario = ({ children }: Children) => (
  <>
    <h3 className="gs-h3">Worked example</h3>
    <div className="gs-scenario gs-prose">
      <p className="gs-label" aria-hidden="true">
        Scenario
      </p>
      {children}
    </div>
  </>
);

const Steps = ({ children }: Children) => <div className="gs-steps gs-prose">{children}</div>;

function QuickCheck({ id }: { id: string }) {
  const question = guideQuestion(id);
  if (!question) throw new Error(`Guide: no quick check "${id}" in the guide bank (src/mocks/guideChecks.ts)`);
  return (
    <>
      <h3 className="gs-h3 gs-h3-check">Quick check</h3>
      <GuideQuickCheck question={question} />
    </>
  );
}

const Sources = ({ checked, children }: Children & { checked: string }) => (
  <div className="gs-sources">
    <h3 className="gs-label">Sources</h3>
    <ul>{children}</ul>
    <p className="gs-checked">checked {formatDate(checked)}</p>
  </div>
);

const Source = ({ href, children }: Children & { href: string }) => (
  <li>
    Official documentation:{" "}
    <a href={href} target="_blank" rel="noopener">
      {children} ↗<span className="sr-only"> (opens in a new tab)</span>
    </a>
  </li>
);

/** Links inside the text: site links stay in the tab; anything else opens a new one and says so. */
function Anchor({ href = "", children }: Children & { href?: string }) {
  if (href.startsWith("/") || href.startsWith("#")) return <Link href={href}>{children}</Link>;
  return (
    <a href={href} target="_blank" rel="noopener">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

const InlineCode = ({ children, className }: Children & { className?: string }) => (
  <code className={className ?? "gs-inline-code"}>{children}</code>
);

const components = { Topic, Idea, WhenToUse, MixUp, WorkedExample, Scenario, Steps, QuickCheck, Sources, Source, pre: Fence, code: InlineCode, a: Anchor };

/** Compiles the section at build; the result is cached with the prerendered page. */
export async function SectionBody({ body }: { body: string }) {
  "use cache";
  const { default: Content } = await evaluate(body, { ...runtime, baseUrl: import.meta.url });
  return <Content components={components} />;
}
