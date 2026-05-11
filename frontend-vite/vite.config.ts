import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Static frontend for the public site.
export default defineConfig({
  base: "/",
  plugins: [react()],
});
