// A small starter list of popular city/airport codes so the v1 create-watch
// form can offer a clean dropdown without a live autocomplete service.
//
// The `iata` values are city codes (Duffel accepts IATA city codes and expands
// them to the airports serving the city, which is what we want for "Manchester
// -> Tokyo" style searches). For a fuller list later, swap this for Duffel's
// Places Suggestions endpoint — see src/lib/duffel.js (resolveCity).

export const CITIES = [
  { city: "London", iata: "LON", country: "United Kingdom" },
  { city: "Manchester", iata: "MAN", country: "United Kingdom" },
  { city: "Edinburgh", iata: "EDI", country: "United Kingdom" },
  { city: "Birmingham", iata: "BHX", country: "United Kingdom" },
  { city: "Bristol", iata: "BRS", country: "United Kingdom" },
  { city: "Dublin", iata: "DUB", country: "Ireland" },
  { city: "Paris", iata: "PAR", country: "France" },
  { city: "Amsterdam", iata: "AMS", country: "Netherlands" },
  { city: "Barcelona", iata: "BCN", country: "Spain" },
  { city: "Madrid", iata: "MAD", country: "Spain" },
  { city: "Lisbon", iata: "LIS", country: "Portugal" },
  { city: "Rome", iata: "ROM", country: "Italy" },
  { city: "Berlin", iata: "BER", country: "Germany" },
  { city: "Reykjavik", iata: "REK", country: "Iceland" },
  { city: "New York", iata: "NYC", country: "United States" },
  { city: "Los Angeles", iata: "LAX", country: "United States" },
  { city: "Toronto", iata: "YTO", country: "Canada" },
  { city: "Tokyo", iata: "TYO", country: "Japan" },
  { city: "Bangkok", iata: "BKK", country: "Thailand" },
  { city: "Singapore", iata: "SIN", country: "Singapore" },
  { city: "Dubai", iata: "DXB", country: "United Arab Emirates" },
  { city: "Sydney", iata: "SYD", country: "Australia" },
  { city: "Cape Town", iata: "CPT", country: "South Africa" },
];

// Look a city up by its IATA code (used to render city names from stored codes).
export function cityByIata(iata) {
  return CITIES.find((c) => c.iata === iata?.toUpperCase());
}
