"use client";

import { useState } from "react";

export default function CollapsibleSection({ id, title, children, className = "" }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section id={id} className={className}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full text-left flex items-center gap-2 py-2 hover:opacity-75 transition-opacity"
      >
        <span className="text-xl font-semibold text-ink">
          {title}
        </span>
        <span className="text-ink-soft text-lg leading-none">
          {isExpanded ? "−" : "+"}
        </span>
      </button>
      {isExpanded && <div className="mt-4">{children}</div>}
    </section>
  );
}
