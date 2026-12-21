import "server-only";
import { maskEmail, type OutgoingEmail } from "./rules";

/** Where support email goes out. Pick a provider (Resend, Postmark, SES…) and add an adapter here. */
type EmailProvider = { send: (email: OutgoingEmail) => Promise<void> };

/** Development only: says that an email would go, without the message or the full address. */
const consoleProvider: EmailProvider = {
  send: async ({ to, replyTo, subject }) => {
    console.info(`[contact] would send "${subject}" to ${to}, reply to ${maskEmail(replyTo)}`);
  },
};

/**
 * CONTACT_PROVIDER=console logs instead of sending. In production with no provider every send fails,
 * so the learner sees "Couldn't send. Email us…" instead of a message that silently went nowhere.
 */
function provider(): EmailProvider | null {
  if (process.env.CONTACT_PROVIDER === "console" || process.env.NODE_ENV !== "production") return consoleProvider;
  return null;
}

export async function sendEmail(email: OutgoingEmail) {
  const chosen = provider();
  if (!chosen) {
    console.error("[contact] No email provider is set (CONTACT_PROVIDER). The message was not sent.");
    throw new Error("No email provider");
  }
  try {
    await chosen.send(email);
  } catch (error) {
    // The subject carries only the topic and code, never the message.
    // Only the error's name: some providers echo the request, message included, in theirs.
    console.error(`[contact] Sending "${email.subject}" failed: ${error instanceof Error ? error.name : "unknown error"}`);
    throw error;
  }
}
