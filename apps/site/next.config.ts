import { createMDX } from "fumadocs-mdx/next"
import type { NextConfig } from "next"

const config: NextConfig = {
  // Fully static: `next build` writes the site to out/.
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
  agentRules: false,
  // The hero runs the real editor, which ships as TypeScript source.
  transpilePackages: ["@mindmap/editor"],
}

export default createMDX()(config)
