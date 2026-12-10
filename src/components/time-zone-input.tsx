"use client";

import { useEffect, useState } from "react";

/** Sends the browser's time zone with a form so "today" matches the user's calendar. */
export function TimeZoneInput() {
  const [tz, setTz] = useState("UTC");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the browser zone is only known after mount
    setTz(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
  }, []);
  return <input type="hidden" name="timeZone" value={tz} />;
}
