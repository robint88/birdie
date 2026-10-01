// Standalone check of withDbConnectRetry (src/lib/checkWatches.js) using fake
// queries - touches no DB and makes no Duffel calls. Run with:
//   node --env-file=.env --import ./scripts/alias.register.mjs test-db-retry.mjs
// Exits 0 when all three cases behave as expected, 1 otherwise.
import { withDbConnectRetry } from "@/lib/checkWatches";

// Fake the error Prisma raises when Neon's pooler drops a cold-start
// connection: "Can't reach database server", code P1001.
function fakeP1001() {
  const err = new Error(
    "Can't reach database server at `ep-still-art-zah6jzks-pooler.c-2.eu-west-2.aws.neon.tech:5432`"
  );
  err.code = "P1001";
  return err;
}

let failures = 0;
function report(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` - ${detail}` : ""}`);
  if (!ok) failures++;
}

// --- Case 1: P1001 on attempts 1 and 2, succeeds on attempt 3 ---------------
// Expect: two warn lines, then the query result; ~2s total (500ms + 1500ms).
console.log("Case 1: cold start - P1001 twice, then recovery\n");
{
  let calls = 0;
  const started = Date.now();
  const rows = await withDbConnectRetry("test:cold-start", async () => {
    calls++;
    if (calls < 3) throw fakeP1001();
    return [{ id: "watch_1" }, { id: "watch_2" }];
  });
  const elapsed = Date.now() - started;
  report(
    "recovers after retries",
    calls === 3 && rows.length === 2,
    `attempts=${calls}, rows=${rows.length}`
  );
  report("backoff waited ~2000ms", elapsed >= 1900, `elapsed=${elapsed}ms`);
}

// --- Case 2: P1001 every time - gives up after the 3rd attempt --------------
console.log("\nCase 2: outage - P1001 on every attempt\n");
{
  let calls = 0;
  let thrown = null;
  try {
    await withDbConnectRetry("test:outage", async () => {
      calls++;
      throw fakeP1001();
    });
  } catch (err) {
    thrown = err;
  }
  report(
    "throws after 3 attempts",
    calls === 3 && thrown?.code === "P1001",
    `attempts=${calls}, code=${thrown?.code}`
  );
}

// --- Case 3: non-connection error - no retry, fails fast --------------------
console.log("\nCase 3: real query bug - throws immediately, no retry\n");
{
  let calls = 0;
  let thrown = null;
  const started = Date.now();
  try {
    await withDbConnectRetry("test:query-bug", async () => {
      calls++;
      const err = new Error(
        "Invalid `prisma.watch.findMany()` invocation: Unknown field `nope`"
      );
      err.code = "P2009"; // query validation error - not a connection problem
      throw err;
    });
  } catch (err) {
    thrown = err;
  }
  const elapsed = Date.now() - started;
  report(
    "thrown on first attempt",
    calls === 1 && thrown?.code === "P2009",
    `attempts=${calls}, code=${thrown?.code}`
  );
  report("no backoff delay", elapsed < 400, `elapsed=${elapsed}ms`);
}

console.log(`\n${failures === 0 ? "All cases passed." : `${failures} check(s) FAILED.`}`);
process.exit(failures === 0 ? 0 : 1);
