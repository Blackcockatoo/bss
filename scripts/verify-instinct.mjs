import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const origin = process.env.INSTINCT_URL || "http://127.0.0.1:3211";
const dir = process.env.INSTINCT_SHOTS || "/tmp/instinct";
await mkdir(dir,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.EXPRESSIONS_CHROMIUM, args:process.env.EXPRESSIONS_CHROMIUM_ARGS?.split(" ")});
const errors = [];
const key = "bss:meta-pet:body-spec:v";
async function run(width, legacy) {
  const name = width + (legacy ? "-legacy" : "-new");
  const context = await browser.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600,reducedMotion:"reduce"});
  const page = await context.newPage();
  page.on("pageerror",e=>errors.push(e.message));
  page.setDefaultTimeout(15000);
  const button = name=>page.getByRole("button",{name,exact:typeof name==="string"}).first();
  const stage = page.locator('[data-alive-touch="evolved"]');
  const shot = async(label,loc)=>{
    if(loc) await loc.evaluate(el=>el.scrollIntoView({block:"center"}));
    await page.screenshot({path:dir+"/"+name+"-"+label+".png"});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+" overflow");
  };
  const atlas = page.getByTestId("vimana-field-atlas");
  const scanCount = async()=>Number((await page.locator("body").innerText()).match(/Scans\s+(\d+)/)?.[1]);
  const explore = async()=>{
    await page.locator('a[href="/app/activities?tab=vimana"]').first().click();
    await atlas.waitFor();
    if(await button("Skip tutorial").isVisible()) await button("Skip tutorial").click();
  };
  const forge = async first=>{
    await button(/Advanced.*Mechanics Lab/).click();
    await button("Form").click();
    await button("Evolved / Body Forge").click();
    await page.getByRole("link",{name:"Open Body Forge"}).click();
    await page.getByText("Aura lab",{exact:true}).first().waitFor();
    const shape = page.locator("label").filter({hasText:/^Shape/}).locator("select").first();
    if(first && legacy) await page.getByLabel(/Preset name/).evaluate(el=>el.value).then(v=>assert.equal(v,"Legacy Save"));
    if(!first) assert.equal(await shape.inputValue(),"manta");
    await shape.selectOption(first?"manta":"crystal");
    await shot(first?"forge":"return",shape);
    await button(/Set inherited body/i).click();
    await stage.waitFor();
    await page.reload();
    await stage.waitFor();
    const raw=await page.evaluate(k=>localStorage.getItem(k),key+"3");
    assert.ok(raw?.includes(first?'"manta"':'"crystal"'));
    await shot(first?"manta":"crystal",stage);
  };
  try {
    if(legacy) {
      await page.goto(origin+"/robots.txt");
      await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({name:"Legacy Save",bodyWidth:101,shape:"bean"})),key+"1");
    }
    await page.goto(origin+"/pet");
    await page.locator("[data-alive-touch]").first().waitFor();
    await forge(true);
    await explore();
    const menu=page.locator("label").filter({hasText:/^Destination/}).locator("select").first();
    const index=(await menu.locator("option").allTextContents()).findIndex(t=>!/Mastered|Explored|Scanned/.test(t));
    assert.ok(index>=0);
    await menu.selectOption({index});
    const before=await scanCount();
    await button(/^(Detect Signal|Scan Signal|Enter Field|Deep Scan)$/).click();
    await page.waitForFunction(n=>Number(document.body.innerText.match(/Scans\s+(\d+)/)?.[1])>n,before);
    await shot("atlas",atlas);
    await button("Fly the route").click();
    await button("Left lane").click();
    await page.getByText(/Flight complete/).first().waitFor({state:"attached"});
    const scans=await scanCount();
    await page.waitForTimeout(1500);
    await page.reload();
    await atlas.waitFor();
    await page.waitForFunction(n=>Number(document.body.innerText.match(/Scans\s+(\d+)/)?.[1])===n,scans,{timeout:8000});
    assert.equal(await scanCount(),scans);
    await page.goto(origin+"/pet");
    await stage.waitFor();
    await forge(false);
    await explore();
    await page.waitForFunction(n=>Number(document.body.innerText.match(/Scans\s+(\d+)/)?.[1])===n,scans,{timeout:8000});
    assert.equal(await scanCount(),scans);
    await menu.selectOption({index:(index+1)%await menu.locator("option").count()});
    await button("Fly the route").waitFor();
    console.log("PASS",name,{before,scans});
  } catch(e) {
    console.log("FAIL",name,e.message.slice(0,600),page.url(),(await page.locator("body").innerText()).slice(0,800));
    await page.screenshot({path:dir+"/"+name+"-error.png"});
    process.exitCode=1;
  } finally { await context.close(); }
}
try {
  for (const width of [390,1280]) for(const legacy of [false,true]){
    await run(width,legacy);
    if(process.exitCode) break;
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
