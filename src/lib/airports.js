// Small ILLUSTRATIVE place list used ONLY in mock mode (MOCK_FLIGHTS on), so the
// autocomplete can be exercised without a live Duffel connection. This is NOT a
// real dataset - when mock mode is off, places come live from Duffel's Place
// Suggestions API (see suggestPlaces in src/lib/duffel.js and /api/places).
//
// Entries mirror the normalised shape suggestPlaces() returns, and mix `city`
// (metro area covering several airports, e.g. LON) and `airport` types so both
// render paths get tested.

export const MOCK_PLACES = [
  { id: "LON", type: "city", iata: "LON", name: "London", cityName: "London", countryCode: "GB" },
  { id: "LHR", type: "airport", iata: "LHR", name: "Heathrow", cityName: "London", countryCode: "GB" },
  { id: "LGW", type: "airport", iata: "LGW", name: "Gatwick", cityName: "London", countryCode: "GB" },
  { id: "MAN", type: "airport", iata: "MAN", name: "Manchester", cityName: "Manchester", countryCode: "GB" },
  { id: "EDI", type: "airport", iata: "EDI", name: "Edinburgh", cityName: "Edinburgh", countryCode: "GB" },
  { id: "PAR", type: "city", iata: "PAR", name: "Paris", cityName: "Paris", countryCode: "FR" },
  { id: "CDG", type: "airport", iata: "CDG", name: "Charles de Gaulle", cityName: "Paris", countryCode: "FR" },
  { id: "AMS", type: "airport", iata: "AMS", name: "Amsterdam Schiphol", cityName: "Amsterdam", countryCode: "NL" },
  { id: "NYC", type: "city", iata: "NYC", name: "New York", cityName: "New York", countryCode: "US" },
  { id: "JFK", type: "airport", iata: "JFK", name: "John F. Kennedy", cityName: "New York", countryCode: "US" },
  { id: "TYO", type: "city", iata: "TYO", name: "Tokyo", cityName: "Tokyo", countryCode: "JP" },
  { id: "HND", type: "airport", iata: "HND", name: "Haneda", cityName: "Tokyo", countryCode: "JP" },
  { id: "DXB", type: "airport", iata: "DXB", name: "Dubai International", cityName: "Dubai", countryCode: "AE" },
  { id: "SIN", type: "airport", iata: "SIN", name: "Singapore Changi", cityName: "Singapore", countryCode: "SG" },
];

// Filter the mock list the way Duffel's suggestions endpoint would - matching on
// place name, city name, or IATA code. Cities sort ahead of their airports.
export function filterMockPlaces(query, limit = 8) {
  const q = (query ?? "").trim().toLowerCase();
  if (q.length < 2) return [];
  return MOCK_PLACES.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.iata.toLowerCase().includes(q) ||
      (p.cityName && p.cityName.toLowerCase().includes(q))
  )
    .sort((a, b) => (a.type === b.type ? 0 : a.type === "city" ? -1 : 1))
    .slice(0, limit);
}
