import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
const cert=process.env.VECINOS_TLS_CERT, key=process.env.VECINOS_TLS_KEY;
if(Boolean(cert)!==Boolean(key)) throw Error("VECINOS_TLS_CERT and VECINOS_TLS_KEY must be supplied together");
const test=process.env.NODE_ENV==="test";
export default defineConfig({
  cacheDir:process.env.VECINOS_TEST_CACHE,
  optimizeDeps:{include:["three","@colyseus/sdk","@dimforge/rapier3d-compat"]},
  server:{
    ...(test?{hmr:false,watch:null}:{}),
    ...(cert&&key?{https:{cert:readFileSync(cert),key:readFileSync(key)}}:{}),
    proxy:{"/salas":{
      target:"http://127.0.0.1:"+(process.env.VITE_SERVER_PORT??process.env.PORT??2567),
      ws:true,changeOrigin:true,rewrite:(url:string)=>url.replace(/^\/salas/,""),
    }},
  },
});
