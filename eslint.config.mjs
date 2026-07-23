import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals"),
  {
    rules: {
      // Copy is full of apostrophes ("it's", "you'll"); escaping them as
      // &apos; hurts readability more than it helps.
      "react/no-unescaped-entities": "off",
    },
  },
];

export default eslintConfig;
