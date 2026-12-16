import {defineConfig} from "vite"
import react from "@vitejs/plugin-react"
export default defineConfig({
  /* in-sense hardware entry */
  build: { rollupOptions: { input: { meditation: "index.html", hardware: "hardware/index.html", hardwareEnglish: "hardware-en/index.html" } } },
  base:"/designproto1/",plugins:[react()],server:{host:"0.0.0.0",port:8443,strictPort:true},preview:{host:"0.0.0.0",port:8443}})
