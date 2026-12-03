
import tailwindcss from "@tailwindcss/vite";
import { sveltekit } from "@sveltejs/kit/vite";
import { enhancedImages } from "@sveltejs/enhanced-img";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/LOTM-Reader/",
  plugins: [tailwindcss(), enhancedImages(), sveltekit()],
});

