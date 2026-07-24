// Registers the "@/..." alias resolve hook for scripts. Use with:
//   node --import ./scripts/alias.register.mjs scripts/<some-test>.js
import { register } from "node:module";
register("./alias.loader.mjs", import.meta.url);
