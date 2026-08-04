import { Fredoka, Nunito } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
  weight: ["600", "700"],
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  weight: ["400", "600"],
  display: "swap",
});

export const metadata = {
  title: "Birdie - Your Eye In The Sky ✈️",
  description:
    "Pick a trip and a price. Birdie watches flights daily and emails you the moment they drop below your target.",
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
    >
      <html lang="en" className={`${fredoka.variable} ${nunito.variable}`}>
        <head>
          <script
            nowprocket
            data-noptimize="1"
            data-cfasync="false"
            data-wpfc-render="false"
            seraphAccelCrit="1"
            data-no-defer="1"
            data-cmp-ab="2"
            dangerouslySetInnerHTML={{
              __html: `
                (function () {
                  var script = document.createElement("script");
                  script.async = 1;
                  script.setAttribute("data-cmp-ab","2");
                  script.src = 'https://tp-em.com/NTU3OTY2.js?t=557966';
                  document.head.appendChild(script);
                })();
              `,
            }}
          />
          <script
            type="text/javascript"
            dangerouslySetInnerHTML={{
              __html: `
                (function(c,l,a,r,i,t,y){
                    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                })(window, document, "clarity", "script", "xx9j6ocx0u");
              `,
            }}
          />
        </head>
        <body className="font-sans antialiased">
          {children}
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  );
}
