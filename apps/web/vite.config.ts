import { defineConfig } from "vite";

const proxy = {
  "/v1": process.env.API_ORIGIN ?? "http://127.0.0.1:8000",
  "/health": process.env.API_ORIGIN ?? "http://127.0.0.1:8000",
};

export default defineConfig({ server: { proxy }, preview: { proxy } });
