import { PrismaClient } from "@prisma/client";
import { sendAlertEmail } from "@/lib/email";

const prisma = new PrismaClient();

export async function POST(request) {
  try {
    console.log("[send-test-alerts] Starting email send...");

    const alertsToSend = [
      { watchId: "cmt8vurk80001jo04kchus892", to: "arthurkatherine96@gmail.com" },
      { watchId: "cms3gje9k0001l404gv80k2q1", to: "arthurkatherine96@gmail.com" },
      { watchId: "cmt6zk1ws0003la04vd7mz3ua", to: "emmajtaylor90@googlemail.com" },
      { watchId: "cmt6ziph50001la04yisjvsux", to: "emmajtaylor90@googlemail.com" }
    ];

    const results = [];

    for (const item of alertsToSend) {
      try {
        const watch = await prisma.watch.findUnique({
          where: { id: item.watchId }
        });

        const alert = await prisma.alert.findFirst({
          where: { watchId: item.watchId },
          orderBy: { emailedAt: "desc" }
        });

        if (!watch || !alert) {
          results.push({
            watchId: item.watchId,
            to: item.to,
            status: "FAILED",
            error: "Watch or alert not found"
          });
          continue;
        }

        console.log(`[send-test-alerts] Sending to ${item.to}...`);

        await sendAlertEmail({
          to: item.to,
          watch,
          pricePence: alert.price
        });

        results.push({
          watchId: item.watchId,
          to: item.to,
          status: "SENT"
        });

        console.log(`[send-test-alerts] ✓ Email sent to ${item.to}`);
      } catch (err) {
        console.error(`[send-test-alerts] ✗ Error for ${item.to}:`, err.message);
        results.push({
          watchId: item.watchId,
          to: item.to,
          status: "FAILED",
          error: err.message
        });
      }
    }

    const sent = results.filter(r => r.status === "SENT").length;

    return new Response(
      JSON.stringify({
        ok: true,
        sent,
        total: results.length,
        results
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[send-test-alerts] Fatal error:", err.message);
    return new Response(
      JSON.stringify({ ok: false, error: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  } finally {
    await prisma.$disconnect();
  }
}
