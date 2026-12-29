"use client";

import { Menu } from "@base-ui/react/menu";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { AlertIcon } from "@/components/contact/icons";
import { ExamRows, MENU_OFFSET, type ExamChoice } from "./ExamMenu";
import { LOG_OUT_FAILED, logOut } from "./logOut";

/** Below this the bar has no room for the exam's name, so its rows move in here. Same width as in menu.css. */
const NARROW = "(max-width: 1099px)";

const watchNarrow = (listener: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

export function AccountMenu({ email, initial, ...choice }: ExamChoice & { email: string; initial: string }) {
  const isNarrow = useSyncExternalStore(watchNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const [hasFailed, setFailed] = useState(false);
  const face = (
    <span className="menu-initial" aria-hidden="true">
      {initial}
    </span>
  );
  return (
    <>
      <Menu.Root modal={false} onOpenChange={() => setFailed(false)}>
        <Menu.Trigger className="menu-account" aria-label={`Account menu, ${email}`}>
          {face}
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={MENU_OFFSET} align="end" className="menu-positioner">
            <Menu.Popup className="menu-popup menu-popup-account">
              <div className="menu-email" title={email}>
                {email}
              </div>
              <Menu.Separator className="menu-line" />
              {isNarrow && (
                <>
                  <ExamRows {...choice} />
                  <Menu.Separator className="menu-line" />
                </>
              )}
              <Menu.LinkItem className="menu-row" closeOnClick render={<Link href="/account" prefetch={false} />}>
                Account
              </Menu.LinkItem>
              <Menu.Item
                className="menu-row"
                closeOnClick={false}
                onClick={async () => {
                  setFailed(false);
                  setFailed(!(await logOut()));
                }}
              >
                Log out
              </Menu.Item>
              {hasFailed && (
                <div role="alert" className="menu-failed">
                  <AlertIcon className="menu-failed-icon" />
                  {LOG_OUT_FAILED}
                </div>
              )}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      {/* Shown only without JavaScript, instead of the button: the account page has its own log-out form. */}
      <a href="/account" className="menu-account menu-account-plain" aria-label={`Account, ${email}`}>
        {face}
      </a>
    </>
  );
}
