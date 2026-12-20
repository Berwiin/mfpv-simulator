// Zkopíruje sestavený CesiumJS z node_modules do app/cesium, aby hra nepotřebovala CDN.
const fs = require("fs"), path = require("path");
const src = path.join(__dirname, "..", "node_modules", "cesium", "Build", "Cesium");
const dst = path.join(__dirname, "..", "app", "cesium");
if (!fs.existsSync(src)) { console.error("CesiumJS nenalezen, spusť npm install"); process.exit(1); }
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true, filter: f => !f.endsWith(".d.ts") && !f.endsWith(".map") });
console.log("CesiumJS zkopírován do app/cesium");
