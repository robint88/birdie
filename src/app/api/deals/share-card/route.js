export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const departure = searchParams.get("from") || "Route";
  const destination = searchParams.get("to") || "Unknown";
  const price = searchParams.get("price") || "£0";
  const currency = searchParams.get("currency") || "GBP";

  // SVG card dimensions and styling
  const width = 1200;
  const height = 630;

  // Using oklch colors from the brand
  const cream = "#fffbf5";
  const coral = "#f97e68";
  const sky = "#d0e8f2";
  const ink = "#1a1a1a";

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
  <defs>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Nunito:wght@400;600&display=swap');
      .fredoka-bold { font-family: 'Fredoka', sans-serif; font-weight: 700; }
      .fredoka-semi { font-family: 'Fredoka', sans-serif; font-weight: 600; }
      .nunito-regular { font-family: 'Nunito', sans-serif; font-weight: 400; }
      .nunito-semi { font-family: 'Nunito', sans-serif; font-weight: 600; }
    </style>
  </defs>

  <!-- Background -->
  <rect width="${width}" height="${height}" fill="${cream}"/>

  <!-- Accent stripe -->
  <rect width="${width}" height="120" fill="${sky}"/>

  <!-- Main content area -->
  <rect y="120" width="${width}" height="${height - 120}" fill="${cream}"/>

  <!-- Route text -->
  <text x="${width / 2}" y="200" class="fredoka-semi" font-size="48" text-anchor="middle" fill="${ink}">
    ${departure} → ${destination}
  </text>

  <!-- Price - large and bold -->
  <text x="${width / 2}" y="370" class="fredoka-bold" font-size="140" text-anchor="middle" fill="${coral}">
    ${price}
  </text>

  <!-- Tagline -->
  <text x="${width / 2}" y="460" class="nunito-semi" font-size="36" text-anchor="middle" fill="${ink}">
    Found by Birdie, under budget 🐦
  </text>

  <!-- Branding footer -->
  <line x1="120" y1="520" x2="${width - 120}" y2="520" stroke="${sky}" stroke-width="2"/>

  <text x="120" y="580" class="nunito-semi" font-size="24" fill="${ink}">
    Birdie
  </text>

  <text x="120" y="608" class="nunito-regular" font-size="16" fill="${ink}">
    getbirdie.uk
  </text>

  <!-- Paper plane icon placeholder -->
  <circle cx="${width - 150}" cy="555" r="35" fill="${coral}"/>
  <text x="${width - 150}" y="575" text-anchor="middle" class="fredoka-bold" font-size="32" fill="${cream}">
    ✈️
  </text>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
