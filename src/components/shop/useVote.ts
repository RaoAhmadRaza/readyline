import { useState, useSyncExternalStore } from "react";
import { voteOptions, type VoteOption } from "@/data/products";
import { parseResults } from "./shop.logic";

const KEY = "readyline:vote";
const ENDPOINT = "/api/vote";
const SPINNER_MS = 400;
const TIMEOUT_MS = 6000;

const noSubscription = () => () => {};

export const readVote = () => {
  try {
    const saved = window.localStorage.getItem(KEY);
    return voteOptions.find(({ id }) => id === saved)?.id ?? null;
  } catch {
    return null; // storage is blocked: this visit counts as new
  }
};

export const saveVote = (id: string) => {
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    // Storage is blocked: the vote still shows until the page closes.
  }
};

const post = (body: object) =>
  fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS) });

/** The figures after the vote, or null when it did not go through. A missing route falls back to the figures in products.ts. */
const sendVote = async (option: string): Promise<VoteOption[] | null> => {
  try {
    const response = await post({ option });
    if (response.status === 404) return voteOptions;
    return (response.ok && parseResults(await response.json(), voteOptions)) || null;
  } catch {
    return null;
  }
};

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** One vote per device. Someone who voted before sees the results straight away. */
export function useVote() {
  const saved = useSyncExternalStore(noSubscription, readVote, () => null);
  const [choice, setChoice] = useState<string>();
  const [phase, setPhase] = useState<"choosing" | "sending" | "failed" | "voted">("choosing");
  const [results, setResults] = useState(voteOptions);
  const [emailState, setEmailState] = useState<"empty" | "sending" | "saved" | "failed">("empty");
  const picked = choice ?? saved ?? undefined;

  const vote = async () => {
    if (!choice || phase === "sending" || phase === "voted") return;
    setPhase("sending");
    const [next] = await Promise.all([sendVote(choice), wait(SPINNER_MS)]);
    if (!next) return setPhase("failed");
    saveVote(choice);
    setResults(next);
    setPhase("voted");
  };

  const sendEmail = async (email: string) => {
    setEmailState("sending");
    try {
      const response = await post({ option: picked, email });
      setEmailState(response.ok ? "saved" : "failed");
    } catch {
      setEmailState("failed");
    }
  };

  return { picked, setChoice, isSending: phase === "sending", hasVoted: phase === "voted" || (phase === "choosing" && saved !== null), hasFailed: phase === "failed", isFresh: phase === "voted", results, vote, emailState, sendEmail };
}
