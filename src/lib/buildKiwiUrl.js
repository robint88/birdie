export function buildKiwiUrl(departureIata, destinationIata, departureDate, returnDate = null) {
  const params = new URLSearchParams({
    from: departureIata,
    to: destinationIata,
    departure: departureDate,
    marker: "759753",
  });

  if (returnDate) {
    params.append("return", returnDate);
  }

  return `https://www.kiwi.com/deep?${params.toString()}`;
}
