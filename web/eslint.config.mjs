import next from "eslint-config-next/core-web-vitals";

// The plugin objects must be named in the same block that changes their rules.
const plugins = Object.assign({}, ...next.map((c) => c.plugins || {}));

const config = [
  ...next,
  { ignores: [".next/**", "node_modules/**", "shots/**", ".data/**"] },
  {
    // Found in the existing app when lint was added (2026-12-02). Warnings for now so CI can
    // require lint without a code change in the same PR. Fix them in their own PR, then remove this block.
    plugins: { "react-hooks": plugins["react-hooks"], "@next/next": plugins["@next/next"] },
    rules: {
      "@next/next/no-html-link-for-pages": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
    },
  },
];

export default config;
