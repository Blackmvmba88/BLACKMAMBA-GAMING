import { defineConfig } from "vite";

const proxy = {
  "/rally-api": process.env.RALLY_ORIGIN ?? "http://127.0.0.1:4188",
  "/v1": process.env.API_ORIGIN ?? "http://127.0.0.1:8000",
  "/health": process.env.API_ORIGIN ?? "http://127.0.0.1:8000",
};

export default defineConfig({ server: { proxy }, preview: { proxy } });
