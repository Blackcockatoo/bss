// Disposable local profiles only. Run two production builds on loopback.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const browser=await chromium.launch({executablePath:process.env.EXPRESSIONS_CHROMIUM,
  args:process.env.EXPRESSIONS_CHROMIUM_ARGS?.split(" ")});
const dir=process.env.BEDROCK_SHOTS||"/tmp/bedrock";
await mkdir(dir,{recursive:true});
const candidate="http://127.0.0.1:3211";
const original="http://127.0.0.1:3209";
const screen={viewport:{width:390,height:844},hasTouch:true,isMobile:true};
const obj="[data-kind][data-alive-interactive]";
const key="metapet:genesis:";
async function exercise(origin,n){
 const ctx=await browser.newContext({...screen,reducedMotion:"reduce"});
 try{
 const outside=[];
 ctx.on("request",r=>{if(new URL(r.url()).origin!==origin||r.method()!=="GET")outside.push(r.method())});
 const p=await ctx.newPage();
 p.setDefaultTimeout(30000);
 await p.addInitScript(prefix=>{
   const write=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
     if(window.testQuota&&k.startsWith(prefix))throw new DOMException("test quota","QuotaExceededError");
     return write.call(this,k,v);
   };
 },key);
 await p.goto(origin+"/pet");
 const panel=p.locator("[data-genesis]");
 await panel.locator("summary").tap();
 await panel.getByRole("button",{name:"Remember pet habits"}).tap();
 await panel.locator("meter").first().waitFor();
 await p.locator(obj).tap();
 await p.waitForFunction(()=>document.querySelector('meter[aria-label="Exploring"]').value===3);
 await p.evaluate(()=>{window.testQuota=true});
 await p.locator(obj).tap();
 await panel.getByText(/could not save|storage change failed/i).waitFor();
 await panel.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
 await p.setViewportSize({width:390,height:1250});
 await panel.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
 await panel.screenshot({path:dir+"/"+n+".png"});
 const stored=()=>p.evaluate(prefix=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith(prefix)))).explore,key);
 assert.equal(await stored(),3);
 console.log(n,"quota",await panel.locator("summary").innerText(),await stored());
 if(origin===original)return;
 assert.equal(await panel.locator("meter").count(),4);
 await p.evaluate(()=>{window.testQuota=false});
 await p.locator(obj).tap();
 await p.waitForFunction(()=>document.querySelector('meter[aria-label="Exploring"]').value===6);
 await p.waitForFunction(async()=>!!await caches.match("/pet",{ignoreVary:true}));
 await ctx.setOffline(true);
 assert.equal((await p.reload()).status(),200);
 await p.locator(obj).tap();
 await p.waitForFunction(prefix=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith(prefix)))).explore===9,key);
 await ctx.setOffline(false);
 await p.goto(origin+"/schools/field/offline");
 const result=await p.evaluate(async()=>{
   const sw=(await navigator.serviceWorker.ready).active;
   const manifest=await (await fetch("/schools/field/pack.json")).json();
   const channel=new MessageChannel();
   return new Promise(resolve=>{
     channel.port1.onmessage=e=>resolve(e.data.ok);
     sw.postMessage({type:"FIELD_PACK_INSTALL",manifest},[channel.port2]);
     setTimeout(()=>resolve(false),90000);
   });
 });
 assert.equal(result,true);
 await ctx.setOffline(true);
 for(const path of ["/schools/field/lessons","/pet","/schools/field","/schools/field/print/meet-the-system"]){
   const r=await p.goto(origin+path);
   console.log(n,path,r.status());
   assert.equal(r.status(),path==="/pet"?503:200);
   assert.equal(await p.locator("[data-genesis],[data-alive-stage]").count(),0);
 }
 assert.deepEqual(outside,[]);
 console.log(n,"PASS isolated Field Pack, no outside requests or non-GETs");
 }finally{await ctx.close()}
}
try{
 if(!process.env.CANDIDATE_ONLY)await exercise(original,"original");
 for(const n of ["first","second"])await exercise(candidate,n);
}finally{await browser.close()}
