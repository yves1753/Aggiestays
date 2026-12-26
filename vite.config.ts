import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import fs from "fs";
import path from "path";

const PUBLIC_PATHS = [
  "/",
  "/apartments",
  "/locations",
  "/gallery",
  "/contact",
  "/apartments/goba-lastanza",
  "/apartments/goba-lastanza-1br-pool",
  "/apartments/goba-lastanza-2br-duplex-pool",
  "/apartments/goba-lastanza-2br-luxury-pool",
  "/apartments/kijitonyama",
  "/apartments/sinza-mapambano",
  "/apartments/morocco-square",
  "/apartments/moshi-town",
];

function seoFilesPlugin() {
  return {
    name: "seo-files",
    apply: "build" as const,
    closeBundle() {
      const site = String(process.env.URL || process.env.VITE_SITE_URL || "https://aggiestays.netlify.app").replace(/\/$/, "");
      const urls = PUBLIC_PATHS.map(
        (p, i) =>
          `  <url><loc>${site}${p}</loc><changefreq>weekly</changefreq><priority>${i === 0 ? "1.0" : "0.8"}</priority></url>`,
      ).join("\n");
      const dist = path.resolve(__dirname, "dist");
      fs.writeFileSync(
        path.join(dist, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      );
      fs.writeFileSync(
        path.join(dist, "robots.txt"),
        `User-agent: *\nAllow: /\nDisallow: /checkout\nDisallow: /admin\nDisallow: /booking\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: Google-Extended\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`,
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), tsconfigPaths(), seoFilesPlugin()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  server: {
    host: "::",
    port: 8080,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8787",
        changeOrigin: true,
      },
    },
  },
  build: {
    target: "es2020",
    cssCodeSplit: true,
    sourcemap: false,
    minify: "esbuild",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("react-router")) return "router";
          if (id.includes("react-helmet")) return "helmet";
          if (id.includes("lucide-react")) return "icons";
          if (id.includes("@radix-ui")) return "radix";
          if (id.includes("react-dom") || id.includes("/react/") || id.includes("scheduler"))
            return "react";
          return "vendor";
        },
      },
    },
  },
});
