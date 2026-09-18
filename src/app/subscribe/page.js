import SubscribeClient from "./SubscribeClient";
import { isSeptemberOfferLive } from "@/lib/promo";

// Static, but re-rendered at most hourly so the September offer drops off
// without a redeploy (the date check would otherwise freeze at build time).
export const revalidate = 3600;

export default function SubscribePage() {
  return <SubscribeClient offerLive={isSeptemberOfferLive()} />;
}
