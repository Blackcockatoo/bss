// Exercise the actual stage and CSV in an isolated browser. No live credentials.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
const dir = process.env.INSTINCT_SHOTS || "/tmp/instinct";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.EXPRESSIONS_CHROMIUM,args:process.env.EXPRESSIONS_CHROMIUM_ARGS?.split(" ")});
try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const problems=[];
  page.on("pageerror",e=>problems.push(e.message));
  page.setDefaultTimeout(18000);
  await page.addInitScript(()=>localStorage.setItem("bss:meta-pet:pet-form:v1","geometry"));
  await page.goto("http://127.0.0.1:3211/pet");
  const geometryStage=page.locator('[data-alive-touch="geometry"]');
  await geometryStage.waitFor();
  const skip=page.getByRole("button",{name:"Skip tutorial",exact:true});
  if(await skip.isVisible()) await skip.click();
  await page.waitForTimeout(1800);
  await geometryStage.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  await geometryStage.tap({trial:true});
  const stageStatus=page.locator("[data-stage-gesture-status]");
  const centre=await geometryStage.boundingBox();
  for(let n=0;n<3;n++){
    await page.touchscreen.tap(centre.x+centre.width/2,centre.y+centre.height/2);
    if(n<2)await page.waitForTimeout(270);
  }
  await stageStatus.filter({hasText:/^Reply: three beats/}).waitFor();
  console.log("Rhythm",await stageStatus.innerText());
  await page.getByRole("button", { name: "Draw on pet", exact: true }).click();
  await geometryStage.scrollIntoViewIfNeeded();
  const box = await geometryStage.boundingBox();
  assert.ok(box);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (const side of [1, -1, 1, -1]) {
    for (let step = 1; step <= 14; step++) {
      const phase = step / 14 * Math.PI * 2;
      await page.mouse.move(x + side * box.width * .17 * (1 - Math.cos(phase)), y + box.height * .2 * Math.sin(phase));
    }
  }
  await page.mouse.up();
  await stageStatus.filter({ hasText: "Your companion echoed the figure eight." }).waitFor();
  console.log("Pattern",await stageStatus.innerText());
  await page.locator("[data-genesis] summary").tap();
  await page.getByRole("button",{name:"Run twin experiment"}).tap();
  const lab=page.getByRole("region",{name:"Twin experiment"});
  await lab.waitFor();
  assert.equal(await lab.locator("svg rect").count(),360);
  assert.ok((await lab.boundingBox()).height<1200);
  await page.setViewportSize({width:390,height:1600});
  await lab.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  await lab.screenshot({path:dir+"/twins.png"});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  const initial=await lab.innerText();
  const download=page.waitForEvent("download");
  await lab.getByRole("button",{name:/Save all simulated/}).tap();
  const csv=await readFile(await (await download).path(),"utf8");
  assert.equal(csv.split("\n").length,6181);
  await lab.getByLabel(/Give B/).check();
  assert.notEqual(await lab.innerText(),initial);
  await lab.getByLabel(/MOSS60/).uncheck();
  await lab.getByRole("combobox").selectOption("1");
  await lab.getByRole("button",{name:/New twins/}).tap();
  await lab.getByText(/New twins · 61/).waitFor();
  assert.deepEqual(problems,[]);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith("metapet:genesis:"))),false);
  console.log("Twin lab passed. 6,180 events. No habit record.");
} finally { await browser.close(); }
