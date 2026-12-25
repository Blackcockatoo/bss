import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({executablePath:process.env.EXPRESSIONS_CHROMIUM,args:process.env.EXPRESSIONS_CHROMIUM_ARGS?.split(" ")});
const origin = process.env.INSTINCT_URL || "http://127.0.0.1:3211";
const dir = process.env.INSTINCT_SHOTS || "/tmp/instinct";
await mkdir(dir,{recursive:true});
try {
  for(const form of ["auralia","evolved","geometry"]) {
    const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const p=await ctx.newPage();
    p.setDefaultTimeout(15000);
    const errors=[],network=[];
    p.on("pageerror",e=>errors.push(e.message));
    ctx.on("request",r=>{if(new URL(r.url()).origin!==origin || r.method()!=="GET") network.push([r.method(),new URL(r.url()).origin]);});
    await p.addInitScript(form=>{
      localStorage.setItem("bss:meta-pet:pet-form:v1",form);
      window.writes=0;
      const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){if(k.startsWith("metapet:genesis:")) window.writes++;return original.call(this,k,v)};
    },form);
    await p.goto(origin+"/pet");
    const stage=p.locator('[data-alive-touch="'+form+'"]');
    await stage.waitFor();
    await stage.evaluate(el=>el.scrollIntoView({block:"center"}));
    await p.waitForTimeout(2200);
    const metrics=await p.evaluate(()=>new Promise(resolve=>{
      const d=[],heap=performance.memory?.usedJSHeapSize;
      let start,last;
      function tick(t){
        start??=t;
        if(last)d.push(t-last);
        last=t;
        if(t-start<8000)return requestAnimationFrame(tick);
        d.sort((a,b)=>a-b);
        resolve({fps:+(1000*d.length/(t-start)).toFixed(1),p95:+d[Math.floor(d.length*.95)].toFixed(1),heap,after:performance.memory?.usedJSHeapSize,writes:window.writes,overflow:document.documentElement.scrollWidth-innerWidth});
      }
      requestAnimationFrame(tick);
    }));
    await p.locator("[data-alive-stage]").screenshot({path:dir+"/"+form+".png"});
    await p.locator("[data-genesis] summary").tap();
    await p.getByRole("button",{name:"Remember pet habits"}).tap();
    const obj=p.locator("[data-kind][data-alive-interactive]");
    await obj.evaluate(el=>{
      el.addEventListener("pointerup",()=>{
        const t=performance.now();
        const observer=new MutationObserver(()=>{
          if(document.querySelector("[data-stage-gesture-status]").textContent) {
            window.latency=Math.round(performance.now()-t);observer.disconnect();
          }
        });
        observer.observe(document.body,{childList:true,subtree:true,characterData:true});
      },{once:true});
    });
    await obj.tap();
    await p.waitForFunction(()=>window.writes>=2);
    const stats=await p.evaluate(()=>({latency:window.latency,writes:window.writes}));
    console.log(form,JSON.stringify({...metrics,...{touch:stats},errors,network}));
    assert.equal(metrics.overflow,0);assert.equal(metrics.writes,0);assert.equal(stats.writes,2);
    assert.deepEqual(errors,[]);
    if(form==="auralia" && !process.env.BASELINE) {
      await p.waitForFunction(async()=>!!(await caches.match("/pet",{ignoreVary:true})));
      await ctx.setOffline(true);
      const response=await p.reload();
      console.log("Disconnected",response.status());
      await stage.waitFor();
      await obj.tap();
      await p.waitForFunction(()=>window.writes===1);
      await ctx.setOffline(false);
      await p.goto(origin+"/schools/field");
      await p.waitForTimeout(700);
      await ctx.setOffline(true);
      const blocked=await p.goto(origin+"/pet").then(r=>r.status()).catch(()=>0);
      assert.ok([0,503].includes(blocked));
      assert.equal(await p.locator("[data-alive-stage]").count(),0);
      console.log("Field prevents offline consumer",blocked);
    }
    await ctx.close();
  }
} finally {await browser.close()}
