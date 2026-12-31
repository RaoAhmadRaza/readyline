import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { isLoggedOut, sendJson } from "@/components/app-dialog/useSending";
import { getSnapshot, ONLINE, sendWhenConnected, subscribe } from "@/components/offline/connection";

type Ticks = Record<string, boolean>;
type Of = { exam: string; sample: string | null; /** The plan's version: ticks belong to it. */ plan: string };

const without = (ticks: Ticks, id: string): Ticks => Object.fromEntries(Object.entries(ticks).filter(([other]) => other !== id));

const CHANGED = 409;
const keyFor = (exam: string) => `rl:plan-ticks:${exam}`;

/** Ticks that never reached the server, unless the plan was built again since. */
function readWaiting({ exam, plan }: Of): Ticks {
  try {
    const kept = JSON.parse(localStorage.getItem(keyFor(exam)) ?? "null") as { plan?: unknown; ticks?: unknown } | null;
    if (kept?.plan !== plan || typeof kept.ticks !== "object" || kept.ticks === null) return {};
    return Object.fromEntries(Object.entries(kept.ticks).filter((entry): entry is [string, boolean] => typeof entry[1] === "boolean"));
  } catch {
    return {}; // storage is blocked or damaged: the tick is still sent while the page is open
  }
}

function writeWaiting({ exam, plan }: Of, ticks: Ticks) {
  try {
    if (Object.keys(ticks).length === 0) localStorage.removeItem(keyFor(exam));
    else localStorage.setItem(keyFor(exam), JSON.stringify({ plan, ticks }));
  } catch {
    // Without storage a tick lasts as long as the page.
  }
}

/** Reading ticked by hand: shown at once, kept on the device until the server has it, and taken back if it can't be saved. */
export function useTicks(of: Of) {
  const router = useRouter();
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, () => ONLINE).status === "offline";
  /** What this page shows instead of the server's answer. */
  const [shown, setShown] = useState<Ticks>({});
  const [failed, setFailed] = useState<{ id: string; isDone: boolean } | null>(null);
  const waiting = useRef<Ticks>({});
  const isSending = useRef(false);

  function keep(id: string, isDone: boolean | null) {
    const others = without(waiting.current, id);
    waiting.current = isDone === null ? others : { ...others, [id]: isDone };
    writeWaiting(of, waiting.current);
  }

  async function send() {
    if (isSending.current) return;
    isSending.current = true;
    for (let id = Object.keys(waiting.current)[0]; id; id = Object.keys(waiting.current)[0]) {
      let sent = waiting.current[id];
      try {
        await sendWhenConnected(
          () => {
            sent = waiting.current[id];
            return sendJson("PUT", "/api/my-plan", { ...of, task: id, isDone: sent });
          },
          () => {},
        );
        // Pressed again meanwhile: that answer goes next.
        if (waiting.current[id] === sent) keep(id, null);
      } catch (error) {
        console.error("[my plan: tick]", error);
        keep(id, null);
        setShown((ticks) => without(ticks, id));
        // A plan that changed elsewhere, or a login that ended, shows itself when the page is read again.
        if (!isLoggedOut(error) && (error as { status?: number }).status !== CHANGED) setFailed({ id, isDone: sent });
      }
    }
    isSending.current = false;
    router.refresh();
  }

  function tick(id: string, isDone: boolean) {
    setFailed(null);
    setShown((ticks) => ({ ...ticks, [id]: isDone }));
    keep(id, isDone);
    void send();
  }

  const resume = useEffectEvent(() => {
    waiting.current = readWaiting(of);
    if (Object.keys(waiting.current).length === 0) return;
    setShown(waiting.current);
    void send();
  });
  useEffect(() => resume(), []);

  return { shown, isOffline, hasFailed: failed !== null, tick, retry: () => failed && tick(failed.id, failed.isDone) };
}
