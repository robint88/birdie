import { ImageResponse } from "next/og";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const departure = searchParams.get("from") || "Route";
  const destination = searchParams.get("to") || "Unknown";
  const price = searchParams.get("price") || "£0";

  // Brand colors (oklch)
  const cream = "#fffbf5";
  const coral = "#f97e68";
  const sky = "#d0e8f2";
  const ink = "#1a1a1a";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: cream,
          fontFamily: "sans-serif",
        }}
      >
        {/* Accent stripe */}
        <div
          style={{
            height: "120px",
            backgroundColor: sky,
            width: "100%",
          }}
        />

        {/* Main content */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            gap: "30px",
            padding: "40px",
          }}
        >
          {/* Route */}
          <div
            style={{
              fontSize: "48px",
              fontWeight: "600",
              color: ink,
              textAlign: "center",
            }}
          >
            {departure} → {destination}
          </div>

          {/* Price */}
          <div
            style={{
              fontSize: "140px",
              fontWeight: "700",
              color: coral,
              lineHeight: "1",
            }}
          >
            {price}
          </div>

          {/* Tagline */}
          <div
            style={{
              fontSize: "36px",
              fontWeight: "600",
              color: ink,
              textAlign: "center",
            }}
          >
            Found by Birdie, under budget 🐦
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            padding: "40px",
            borderTop: `2px solid ${sky}`,
            marginTop: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "4px",
            }}
          >
            <div
              style={{
                fontSize: "24px",
                fontWeight: "600",
                color: ink,
              }}
            >
              Birdie
            </div>
            <div
              style={{
                fontSize: "16px",
                fontWeight: "400",
                color: ink,
              }}
            >
              getbirdie.uk
            </div>
          </div>

          {/* Plane icon */}
          <div
            style={{
              width: "70px",
              height: "70px",
              backgroundColor: coral,
              borderRadius: "50%",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              fontSize: "40px",
            }}
          >
            ✈️
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
