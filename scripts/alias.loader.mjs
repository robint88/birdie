// Node ESM resolve hook that maps the project's "@/..." import alias (defined in
// jsconfig.json for the app) to the src/ directory, so standalone scripts can
// import the same modules the app does. Registered via alias.register.mjs.
import { pathToFileURL } from "node:url";
import { existsSync } from "node:fs";
import path from "node:path";

const srcRoot = path.join(process.cwd(), "src");

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/")) {
    let p = path.join(srcRoot, specifier.slice(2));
    if (!path.extname(p)) {
      if (existsSync(p + ".js")) p += ".js";
      else if (existsSync(p + ".jsx")) p += ".jsx";
      else if (existsSync(path.join(p, "index.js"))) p = path.join(p, "index.js");
    }
    return next(pathToFileURL(p).href, context);
  }
  return next(specifier, context);
}
