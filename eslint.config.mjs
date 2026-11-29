import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [".next/**", "node_modules/**", "out/**", "coverage/**", "public/sw.js", "next-env.d.ts", "pipeline/**", "test-results/**", "playwright-report/**"],
  },
];

export default config;
