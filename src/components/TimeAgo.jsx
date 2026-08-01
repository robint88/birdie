"use client";

import { useEffect, useState } from "react";

export default function TimeAgo({ value }) {
  const [display, setDisplay] = useState("just now");

  useEffect(() => {
    if (!value) {
      setDisplay("not yet");
      return;
    }

    const updateDisplay = () => {
      const diffMs = Date.now() - new Date(value).getTime();
      const mins = Math.round(diffMs / 60000);
      if (mins < 1) setDisplay("just now");
      else if (mins < 60) setDisplay(`${mins} min ago`);
      else {
        const hours = Math.round(mins / 60);
        if (hours < 24) setDisplay(`${hours} hr ago`);
        else {
          const days = Math.round(hours / 24);
          setDisplay(`${days} day${days === 1 ? "" : "s"} ago`);
        }
      }
    };

    updateDisplay();
    const interval = setInterval(updateDisplay, 60000); // Update every minute
    return () => clearInterval(interval);
  }, [value]);

  return display;
}
