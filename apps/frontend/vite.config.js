import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@pos/shared": resolve(__dirname, "../shared/src/index.ts")
        }
    },
    server: {
        port: 5173
    }
});
