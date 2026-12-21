"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SUPPORT } from "@/config/support";
import { sendEmail } from "./email";
import { createLimiter, processContact, type ContactResult, type Fields } from "./rules";

// ponytail: in memory, per server instance, reset on deploy. Move to a shared store (Redis, Postgres) before running several.
const limiter = createLimiter();

export type ContactState = ContactResult & { values?: Omit<Fields, "website"> };

const field = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
};

/** The first address in X-Forwarded-For is the visitor's on Vercel, which sets the header itself. */
async function visitorIp() {
  const all = await headers();
  return all.get("x-forwarded-for")?.split(",")[0]?.trim() || all.get("x-real-ip") || "unknown";
}

/**
 * The form's one way in. With JavaScript the page calls it directly; without, the browser posts the form here
 * and the page renders again with this state, or goes to /contact#sent after a send (post, redirect, get).
 */
export async function sendContact(_previous: ContactState, data: FormData): Promise<ContactState> {
  const fields: Fields = {
    topic: field(data, "topic"),
    email: field(data, "email"),
    message: field(data, "message"),
    ref: field(data, "ref"),
    website: field(data, "website"),
  };
  const result = await processContact(fields, {
    support: SUPPORT,
    ip: await visitorIp(),
    now: Date.now(),
    appVersion: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "dev",
    limiter,
    send: sendEmail,
    onSpam: () => console.info("[contact] honeypot filled"),
  });

  if (result.status === "sent") {
    if (field(data, "js") !== "1") redirect("/contact#sent");
    return result;
  }
  return { ...result, values: { topic: fields.topic, email: fields.email, message: fields.message, ref: fields.ref } };
}
