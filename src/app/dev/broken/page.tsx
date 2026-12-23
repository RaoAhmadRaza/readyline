import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { IS_LAUNCH } from "@/config/launch";
import { Breakable } from "./Breakable";

export const metadata = { title: "Broken on purpose (dev)", robots: { index: false } };
export const instant = false;

/**
 * Fails on purpose, to see and test the error page. In the browser: the button. On the server: a request with the
 * header `x-break: 1`. Never on the live site.
 */
export default async function Broken() {
  const isBroken = (await headers()).get("x-break") === "1";
  if (IS_LAUNCH) notFound();
  if (isBroken) throw new Error("Broken on purpose: secret server detail");
  return (
    <main style={{ padding: "3rem 1.25rem" }}>
      <h1>All fine</h1>
      <Breakable />
    </main>
  );
}
