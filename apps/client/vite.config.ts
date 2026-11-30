import { defineConfig } from "vite";

export default defineConfig({
  cacheDir:process.env.VECINOS_TEST_CACHE,
  optimizeDeps:{include:["three","@colyseus/sdk","@dimforge/rapier3d-compat"]},
  server: process.env.NODE_ENV === "test" ? {hmr:false,watch:null} : {},
});

