"use client";

import { useState } from "react";
import { changelog } from "@/data/trust";
import { Sticker } from "../hero/Sticker";
import { TipSlot } from "../home/TipSlot";
import { ChangelogEntry } from "./ChangelogEntry";

const STICKER_REST = -8;

/** One wrapper each for the pointer and the entrance. */
export function ChangelogCard() {
  const [openDate, setOpenDate] = useState<string>();

  return (
    <div className="trust-log">
      <div data-drift="8">
        <div data-card className="trust-card">
          <div className="trust-card-head">
            <h3 data-card-title className="trust-card-title">
              Changelog
            </h3>
            <TipSlot id="trust-public-tip" tip="Anyone can read it. No account needed.">
              <button type="button" data-public aria-describedby="trust-public-tip" className="trust-public-chip">
                public
              </button>
            </TipSlot>
          </div>
          <ul className="trust-entries">
            {changelog.map((change, i) => (
              <ChangelogEntry key={change.date} change={change} index={i} isOpen={openDate === change.date} onToggle={() => setOpenDate(openDate === change.date ? undefined : change.date)} />
            ))}
          </ul>
          <a href="/corrections" className="trust-all">
            <span data-all className="trust-all-text">
              See all corrections{" "}
              <span aria-hidden="true" className="trust-all-arrow">
                →
              </span>
            </span>
          </a>
        </div>
      </div>
      <div data-drift="14" className="trust-sticker-slot">
        <div data-slap>
          <Sticker rest={STICKER_REST} peeled={0} className="trust-sticker">
            <b className="trust-sticker-text">
              every fix
              <br />
              is public
            </b>
          </Sticker>
        </div>
      </div>
    </div>
  );
}
