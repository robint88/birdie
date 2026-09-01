export function buildBookingFlightsUrl(fromIata, toIata, departureDate, returnDate = null) {
  const depDate = new Date(departureDate);
  const depDateStr = depDate.toISOString().split("T")[0];

  const label = "affnetcj-11795693_pub-8027939_site-101843793_pname-Birdie_clkid-_cjevent-2c7c13b7a62011f180fa008a0a18b8fb";

  if (returnDate) {
    const retDate = new Date(returnDate);
    const retDateStr = retDate.toISOString().split("T")[0];
    return `https://flights.booking.com/flights/${fromIata}.AIRPORT-${toIata}.AIRPORT/?type=ROUNDTRIP&adults=1&cabinClass=ECONOMY&from=${fromIata}.AIRPORT&to=${toIata}.AIRPORT&depart=${depDateStr}&return=${retDateStr}&sort=BEST&aid=811995&label=${label}`;
  } else {
    return `https://flights.booking.com/flights/${fromIata}.AIRPORT-${toIata}.AIRPORT/?type=ONEWAY&adults=1&cabinClass=ECONOMY&from=${fromIata}.AIRPORT&to=${toIata}.AIRPORT&depart=${depDateStr}&sort=BEST&aid=811995&label=${label}`;
  }
}

export function buildBookingHotelsUrl(destination, departureDate, returnDate = null) {
  const params = new URLSearchParams({
    aid: "811995",
    label: "affnetcj-11795693_pub-8027939_site-101843793_pname-Birdie_clkid-_cjevent-2c7c13b7a62011f180fa008a0a18b8fb",
    ss: destination,
    group_adults: "1",
    no_rooms: "1",
  });

  // Parse departure date (YYYY-MM-DD format) - check-in for hotels
  const depDate = new Date(departureDate);
  params.append("checkin_year", depDate.getFullYear());
  params.append("checkin_month", String(depDate.getMonth() + 1).padStart(2, "0"));
  params.append("checkin_monthday", String(depDate.getDate()).padStart(2, "0"));

  // Parse return date if provided - check-out for hotels
  if (returnDate) {
    const retDate = new Date(returnDate);
    params.append("checkout_year", retDate.getFullYear());
    params.append("checkout_month", String(retDate.getMonth() + 1).padStart(2, "0"));
    params.append("checkout_monthday", String(retDate.getDate()).padStart(2, "0"));
  }

  return `https://www.booking.com/searchresults.en-us.html?${params.toString()}`;
}

export function extractDomain(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace("www.", "");
  } catch {
    return "partner site";
  }
}
