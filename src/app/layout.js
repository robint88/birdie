import { Fredoka, Nunito } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import PromoPopup from "@/components/PromoPopup";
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
    "Birdie is a flight price alert built around your route, your dates, and your budget, not whatever's cheap to anywhere. Checks prices multiple times a day and emails you the moment your trip hits your price.",
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
    >
      <html lang="en" className={`${fredoka.variable} ${nunito.variable}`}>
        <head>
          {/* Meta Pixel */}
          <script
            dangerouslySetInnerHTML={{
              __html: `
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '1035857422662065');
                fbq('track', 'PageView');
              `,
            }}
          />
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              src="https://www.facebook.com/tr?id=1035857422662065&ev=PageView&noscript=1"
              alt=""
            />
          </noscript>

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
          <PromoPopup />
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  );
}
