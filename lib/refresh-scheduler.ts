export const REFRESH_INTERVAL = 3_600_000;
// The connection is often not usable at the exact moment it is reported back.
export const RECONNECT_DELAY = 1_000;

// Keep failed refresh attempts spaced apart, even when the saved data is old.
// The exception is a lost connection: retry once as soon as it returns.
export function startRefreshScheduler({
  refresh, isBusy, lastAttempt, lostConnection, isHidden, now = Date.now,
  schedule, cancel, listen,
}: {
  refresh: () => void;
  isBusy: () => boolean;
  lastAttempt: () => number;
  lostConnection: () => boolean;
  isHidden: () => boolean;
  now?: () => number;
  schedule: (callback: () => void, delay: number) => number;
  cancel: (id: number) => void;
  listen: (onResume: () => void, onReconnect: () => void) => () => void;
}) {
  let timer: number | undefined;
  let reconnected = false;
  const check = () => {
    if (timer !== undefined) cancel(timer);
    if (isHidden()) return;
    if (!isBusy()) {
      const shouldRetry = reconnected && lostConnection();
      reconnected = false;
      if (shouldRetry || now() - lastAttempt() >= REFRESH_INTERVAL) refresh();
    }
    // Still set when a request was running: look again once it has settled.
    timer = schedule(check, reconnected
      ? RECONNECT_DELAY : Math.max(1_000, REFRESH_INTERVAL - (now() - lastAttempt())));
  };
  const handleReconnect = () => {
    reconnected = true;
    if (timer !== undefined) cancel(timer);
    timer = schedule(check, RECONNECT_DELAY);
  };
  const unlisten = listen(check, handleReconnect);
  check();
  return () => {
    if (timer !== undefined) cancel(timer);
    unlisten();
  };
}
