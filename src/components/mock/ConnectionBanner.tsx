import { clockText, type MockState } from "./mockDemo";

/** Screen readers hear the same news once, from the section's status line. */
export function ConnectionBanner({ connection, isBannerOpen, current, timeLeft }: MockState) {
  return (
    <div aria-hidden="true" data-open={isBannerOpen || undefined} data-connection={connection} className="mock-banner">
      <i className="mock-banner-mark" />
      <span>
        {connection === "offline" && "Connection lost. Your answers are saved. The clock is still running."}
        {connection === "reconnecting" && "Reconnecting…"}
        {connection === "online" && `Back on question ${current}. ${clockText(timeLeft)} left.`}
      </span>
    </div>
  );
}
