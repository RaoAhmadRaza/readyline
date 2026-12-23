import Link from "next/link";
import { Fragment, type ReactNode } from "react";

// The few markdown forms the trust pages use: paragraphs, "- " lists, "> " notes, a paragraph that is only
// `code` (a mono strip), "::name::" for a block the page supplies (alone in a paragraph, or inline inside one),
// and **bold**, `code` and [links](/x) inline.

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|::[a-z-]+::)/;

export function Inline({ text, blocks = {} }: { text: string; blocks?: Record<string, ReactNode> }) {
  return text.split(INLINE).map((part, i) => {
    const block = /^::([a-z-]+)::$/.exec(part);
    if (block) {
      if (!(block[1] in blocks)) throw new Error(`Trust page: no block "${block[1]}"`);
      return <Fragment key={i}>{blocks[block[1]]}</Fragment>;
    }
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (!link) return part;
    const [, label, href] = link;
    if (href.startsWith("/")) return <Link key={i} href={href}>{label}</Link>;
    // Email links say what they do.
    const isEmail = href.startsWith("mailto:");
    return (
      <a key={i} href={href} aria-label={isEmail ? `Email ${label}` : undefined}>
        {label}
      </a>
    );
  });
}

export function Prose({ text, blocks = {} }: { text: string; blocks?: Record<string, ReactNode> }) {
  return text
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk, i) => {
      const block = /^::([a-z-]+)::$/.exec(chunk);
      if (block) {
        if (!(block[1] in blocks)) throw new Error(`Trust page: no block "${block[1]}"`);
        return <div key={i}>{blocks[block[1]]}</div>;
      }
      if (chunk.startsWith("> ")) {
        return (
          <p key={i} className="tp-note">
            <Inline text={chunk.replace(/^> /gm, "")} blocks={blocks} />
          </p>
        );
      }
      if (/^`[^`]+`$/.test(chunk)) return <p key={i} className="tp-strip">{chunk.slice(1, -1)}</p>;
      if (chunk.startsWith("- ")) {
        return (
          <ul key={i} className="tp-list">
            {chunk.split(/\n(?=- )/).map((item, n) => (
              <li key={n}>
                <Inline text={item.slice(2)} blocks={blocks} />
              </li>
            ))}
          </ul>
        );
      }
      return (
        <p key={i}>
          <Inline text={chunk} blocks={blocks} />
        </p>
      );
    });
}
