import { pitch } from "../src/lib/pitch.ts";
import { readFileSync, writeFileSync } from "node:fs";
const embed = (file: string) =>
  "data:image/" +
  (file.endsWith("jpg") ? "jpeg" : "png") +
  ";base64," +
  readFileSync("public/" + file).toString("base64");
const assets = [
  "sp.jpg",
  "sample-measure.png",
  "sample-passport.png",
  "sample-compare.png",
].map(embed);
const css = readFileSync("src/app/edition.css", "utf8").slice(
  readFileSync("src/app/edition.css", "utf8").indexOf(".spPitch {"),
);
writeFileSync(
  "../StreamersPoint-Investor.html",
  `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>StreamersPoint</title><style>
*{box-sizing:border-box}body{margin:0;background:#050407;color:white;font:16px Arial,sans-serif}button{font:inherit;cursor:pointer;color:white;background:#221b34;border:1px solid #493768;padding:12px 16px;border-radius:12px}.row{display:flex;justify-content:space-between;gap:10px;align-items:center}.primary{background:#7945f2}button:disabled{opacity:.45}h2{overflow-wrap:anywhere}
${css.replaceAll(":has(figure)", ":has(figure:not([hidden]))")}
.spPitch{inset:0;height:fit-content;overflow:auto}.spPitch figure{min-width:0}figure[hidden],img[hidden]{display:none!important}figure img{max-width:100%}.spPitch figcaption{font-size:14px}.spPitch section>div{flex:1}
</style><body><main class="spPitch"><div class="row"><small id="num"></small><button id="lang">EN</button></div><section aria-live="polite"><div><h2></h2><p></p></div><img id="logo" alt=""><figure><img alt=""><figcaption></figcaption></figure></section><div class="row"><button id="prev"></button><button class="primary" id="next"></button></div></main><script>
const decks=${JSON.stringify([pitch(true), pitch(false)]).replaceAll("<", "\\u003c")},assets=${JSON.stringify(assets)},el=s=>document.querySelector(s);
let i=0,l=0;
function render(){
const slides=decks[l];document.documentElement.lang=l?"en":"tr";
el("#num").textContent=(i+1)+" / "+slides.length;el("#lang").textContent=l?"TR":"EN";
el("h2").textContent=slides[i][0];el("p").textContent=slides[i][1];
el("#logo").src=assets[0];el("#logo").hidden=i!==0;
const shot=i>0&&i<4;el("figure").hidden=!shot;if(shot)el("figure img").src=assets[i]
el("figcaption").textContent=l?"Product preview · Turkish test data":"Ürün örneği · Test verileri"
el("#prev").disabled=i===0;el("#prev").textContent=l?"← Previous":"← Önceki";el("#next").textContent=i===slides.length-1?(l?"Restart":"Başa dön"):(l?"Next →":"Sonraki →")
el("main").scrollTop=0}
el("#lang").onclick=()=>{l=1-l;render()};el("#prev").onclick=()=>{i=Math.max(0,i-1);render()};el("#next").onclick=()=>{i=(i+1)%decks[l].length;render()}
document.onkeydown=e=>{if(e.key==="ArrowRight")el("#next").click();if(e.key==="ArrowLeft")el("#prev").click()};render()
</script></body></html>`,
);
