"use client";

import { useState, useEffect, useRef, useId } from "react";
import { filterMockPlaces } from "@/lib/airports";

// When mock mode is on for the client, filter the small local list instead of
// calling Duffel — so the autocomplete works with no token. (The server search
// uses MOCK_FLIGHTS; this public mirror lets the browser skip the /api/places
// round-trip. Set both for a fully offline local run.)
const MOCK =
  process.env.NEXT_PUBLIC_MOCK_FLIGHTS === "1" ||
  process.env.NEXT_PUBLIC_MOCK_FLIGHTS === "true";

const labelClass = "block text-sm font-semibold text-ink mb-1.5";
const inputClass =
  "w-full rounded-2xl border border-sky-100 bg-cream/50 px-4 py-3 text-ink outline-none transition focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-100";

const displayValue = (place) => (place ? `${place.name} (${place.iata})` : "");

// A live place autocomplete for "flying from" / "flying to". Lets the user pick
// either a specific airport or a whole city (metro area). `onSelect` receives
// the chosen place object, or null while the field is edited but not re-picked.
export default function PlaceAutocomplete({
  label,
  initial = null,
  onSelect,
  placeholder = "City or airport",
}) {
  const [query, setQuery] = useState(initial ? displayValue(initial) : "");
  const [selected, setSelected] = useState(initial);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [touched, setTouched] = useState(false);
  const containerRef = useRef(null);
  const uid = useId();

  // Close the dropdown when clicking outside the component.
  useEffect(() => {
    function onDocMouseDown(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  // Debounced lookup. Re-runs on each keystroke; the cleanup cancels both the
  // pending timer and any in-flight request so stale responses can't land.
  useEffect(() => {
    if (!touched) return; // don't search on mount or right after a selection
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setOpen(true);
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        let places;
        if (MOCK) {
          places = filterMockPlaces(q);
        } else {
          const res = await fetch(`/api/places?query=${encodeURIComponent(q)}`, {
            signal: ctrl.signal,
          });
          if (!res.ok) throw new Error("lookup failed");
          const json = await res.json();
          places = json.places ?? [];
        }
        setResults(places);
        setActiveIndex(-1);
      } catch (e) {
        if (e.name !== "AbortError") {
          setError("Couldn't load places. Please try again.");
          setResults([]);
        }
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, MOCK ? 120 : 300);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, touched]);

  function choose(place) {
    setSelected(place);
    setQuery(displayValue(place));
    setResults([]);
    setOpen(false);
    setTouched(false);
    setActiveIndex(-1);
    onSelect?.(place);
  }

  function onChange(e) {
    setQuery(e.target.value);
    setTouched(true);
    if (selected) {
      setSelected(null);
      onSelect?.(null); // invalidate until the user picks a real suggestion
    }
  }

  function onKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && results[activeIndex]) {
        e.preventDefault();
        choose(results[activeIndex]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showDropdown = open && touched && query.trim().length >= 2;
  const showEmpty = showDropdown && !loading && !error && results.length === 0;
  const listId = `${uid}-list`;

  return (
    <div className="relative" ref={containerRef}>
      <label className={labelClass} htmlFor={`${uid}-input`}>
        {label}
      </label>
      <input
        id={`${uid}-input`}
        type="text"
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        className={inputClass}
        placeholder={placeholder}
        value={query}
        onChange={onChange}
        onFocus={() => {
          if (touched && query.trim().length >= 2) setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />

      {showDropdown && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-2xl border border-sky-100 bg-white py-1 shadow-lift"
        >
          {loading && (
            <li className="flex items-center gap-2 px-4 py-3 text-sm text-ink-soft">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-sky-200 border-t-sky-500" />
              Searching…
            </li>
          )}

          {error && (
            <li className="px-4 py-3 text-sm font-medium text-coral-dark">
              {error}
            </li>
          )}

          {showEmpty && (
            <li className="px-4 py-3 text-sm text-ink-soft">
              No places match “{query.trim()}”. Try a city or airport name.
            </li>
          )}

          {!loading &&
            !error &&
            results.map((p, i) => (
              <li key={p.id} role="option" aria-selected={i === activeIndex}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => choose(p)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left ${
                    i === activeIndex ? "bg-sky-50" : "hover:bg-sky-50/60"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-ink">
                      <span className="font-medium">{p.name}</span>{" "}
                      <span className="text-ink-soft">· {p.iata}</span>
                    </span>
                    <span className="block truncate text-xs text-ink-soft">
                      {p.type === "city"
                        ? "City — searches all airports"
                        : [p.cityName, p.countryCode]
                            .filter(Boolean)
                            .join(" · ")}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      p.type === "city"
                        ? "bg-sky-100 text-sky-700"
                        : "bg-cream-deep text-ink-soft"
                    }`}
                  >
                    {p.type === "city" ? "All airports" : "Airport"}
                  </span>
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
