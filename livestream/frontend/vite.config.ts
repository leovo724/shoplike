import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// BACKEND_URL is set in the Docker environment (docker-compose).
// Falls back to localhost:8081 for local dev outside Docker.
const backendUrl = process.env.BACKEND_URL || "http://localhost:8081";

// SHOP_URL points to the PHP/nginx server.
// In Docker: http://likeshop-nginx (container name). Outside Docker: http://localhost.
const shopUrl = process.env.SHOP_URL || "http://localhost";

export default defineConfig({
  plugins: [react()],
  base: '/livestream/',
  server: {
    host: "0.0.0.0", // accept connections from outside the container
    allowedHosts: true,
    port: 3000,
    proxy: {
      "/api": { target: backendUrl, changeOrigin: true },
      "/shop": { target: shopUrl, changeOrigin: true },
      "/uploads": { target: shopUrl, changeOrigin: true },
    },
  },
});
