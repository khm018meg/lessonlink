import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // While developing, send every request that starts with /api to the
  // FastAPI backend on port 8000 (so the frontend can just call "/api/...").
  server: {
    // host: true = also reachable from other devices on the same Wi-Fi (LAN),
    // at http://<this computer's IP>:5173 (Vite prints the "Network" address when it starts).
    host: true,
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
})
