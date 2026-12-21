// The question bank's change log: one row per question rechecked, updated, retired or added. /updates counts its
// release entries from here. Empty until the bank is in a database.
import type { BankChange } from "@/components/trustpages/logic";

export const BANK_CHANGES: BankChange[] = [];

/** When the updates log opened: the page's "Last updated" until the first entry. */
export const UPDATES_SINCE = "2026-12-21";
