import { AlertIcon } from "@/components/contact/icons";

type SendTroubleProps = { isOffline: boolean; hasFailed: boolean; offline: string; failed: string };

/** Why nothing was sent, above the buttons. Always there, so that it is announced. */
export const SendTrouble = ({ isOffline, hasFailed, offline, failed }: SendTroubleProps) => (
  <p role="status" className="app-dialog-trouble">
    {(isOffline || hasFailed) && (
      <>
        <AlertIcon />
        <span>{isOffline ? offline : failed}</span>
      </>
    )}
  </p>
);
