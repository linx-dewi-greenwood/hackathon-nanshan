// Reuse the project's bundled Three.js r172 modules, including when npm is offline.
const fs = require("node:fs");
const read = name => fs.readFileSync(name,"utf8");
const data = name => fs.readFileSync(name).toString("base64");
const images = ["shops.webp","coins.webp","street.png"].map(name => {
  const [key,format] = name.split(".");
  return "--"+key+":url(data:image/"+format+";base64,"+data(name)+");";
});
const css = ":root{"+images.join("")+"}"+read("theme.css")+read("map.css")+read("miniature.css")+read("trade.css")+read("v7.css")+read("ai-diagnosis.css")+read("shop-support.css")+read("world.css")+read("cover.css")+read("ticker.css");
const sites = JSON.parse(read("sites.json"));
const landmarks = JSON.parse(read("osm_index.json")).map(row=>row[4]);
if(sites.length!==landmarks.length) throw new Error("Site index mismatch");
const js = [read("three-local.js"), read("business.js"), read("engine.js"), read("storefront.js"), read("district.js"), read("location.js"), read("simulation.js"), read("attribution.js"), read("commentary.js"), read("memorial.js"), read("intelligence.js"), read("ai-diagnosis.js"), read("shop-support.js"), read("forecast.js"), read("trade.js"), read("main.js"), read("dialogue.js"), read("agents.js"), read("competition.js"), read("world.js"), read("crowd.js"), read("chat.js"), read("danmaku.js"), read("home-model.js")].join("\n")
  .replace("MODEL_BYTES",()=>data("model.bin"))
  .replace("LAYERS_DATA",()=>read("layers.json"))
  .replace("ROOFS",()=>JSON.stringify(sites))
  .replace("LANDMARKS",()=>JSON.stringify(landmarks));
const out = read("index.html").replace("THESTYLE",()=>css)
  .replace("THEJS",()=>("(()=>{\n"+js+"\n})();\n/* "+read("THREE-LICENSE.txt")+" */").replace(/<\/script>/gi,"<\\/script>"));
fs.mkdirSync("dist",{recursive:true});
fs.writeFileSync("dist/index.html",out);
fs.writeFileSync("../Start.html",out);
