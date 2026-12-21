import { useEffect, useState, useSyncExternalStore } from "react";
import { readVote, saveVote } from "@/components/shop/useVote";
import { parseVoteView, type VoteView } from "@/data/vote";

const ENDPOINT = "/api/vote";
const EMAIL_KEY = "readyline:vote-email";
const TIMEOUT_MS = 6000;

const noSubscription = () => () => {};

const readEmailGiven = () => {
  try {
    return window.localStorage.getItem(EMAIL_KEY) === "1";
  } catch {
    return false;
  }
};

const post = (body: object) =>
  fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

/** One vote per device, shared with the landing card. Results stay hidden until the server says there are enough votes. */
export function useExamVote() {
  const saved = useSyncExternalStore(noSubscription, readVote, () => null);
  const wasEmailGiven = useSyncExternalStore(noSubscription, readEmailGiven, () => false);
  const [choice, setChoice] = useState<string>();
  const [phase, setPhase] = useState<"choosing" | "sending" | "failed" | "voted">("choosing");
  const [view, setView] = useState<VoteView>({ showResults: false });
  const [emailPhase, setEmailPhase] = useState<"idle" | "sending" | "saved" | "failed">("idle");

  // A return visit asks whether results may be shown yet.
  useEffect(() => {
    if (saved === null) return;
    fetch(ENDPOINT, { signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => setView(parseVoteView(body)))
      .catch(() => setView({ showResults: false })); // no results is the safe default
  }, [saved]);

  const vote = async () => {
    if (!choice || phase === "sending" || phase === "voted") return;
    setPhase("sending");
    try {
      const response = await post({ optionId: choice });
      if (!response.ok) throw new Error(`Vote failed with ${response.status}`);
      setView(parseVoteView(await response.json()));
      saveVote(choice);
      setPhase("voted");
    } catch {
      setPhase("failed"); // the choice stays picked; Vote tries again
    }
  };

  const sendEmail = async (email: string) => {
    setEmailPhase("sending");
    try {
      const response = await post({ optionId: choice ?? saved, email });
      if (!response.ok) throw new Error(`Email failed with ${response.status}`);
      window.localStorage.setItem(EMAIL_KEY, "1");
      setEmailPhase("saved");
    } catch {
      setEmailPhase("failed");
    }
  };

  const hasVoted = phase === "voted" || (phase === "choosing" && saved !== null);
  return {
    picked: choice ?? saved ?? undefined,
    setChoice,
    phase,
    hasVoted,
    isEmailGiven: wasEmailGiven || emailPhase === "saved",
    view,
    vote,
    emailPhase,
    sendEmail,
  };
}
