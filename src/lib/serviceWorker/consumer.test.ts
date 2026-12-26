import { expect, it, vi } from "vitest";
import { generateServiceWorkerSource } from "./source";

it("refuses a cached pet on expired permission, Field entry or School and rotates the nonce on reload",async()=>{
  const origin="https://example.com";
  const cookies=new Map([["metapet-pet-window","open"]]);
  const rows=new Map([["meta-pet-consumer-v1","pet"],["meta-pet-field-pack-v1","school"]]);
  const listeners = new Map<string,(event:Record<string,unknown>)=>void>();
  const worker = {
    location:{origin,hostname:"example.com"},
    cookieStore:{get:async (name:string)=>cookies.has(name)?{value:cookies.get(name)}:null},
    addEventListener:(name:string,handler:(event:Record<string,unknown>)=>void)=>listeners.set(name,handler),
  };
  const caches={
    delete:vi.fn(async(name:string)=>rows.delete(name)),
    open:async(name:string)=>({
      match:async()=>rows.has(name)?new Response('<script nonce="original"></script>',{
        headers:{"Content-Security-Policy":"script-src 'nonce-original'"},
      }):undefined,
    }),
  };
  const offline=async()=>{throw Error("unavailable");};
  new Function("self","caches","fetch",generateServiceWorkerSource({emergencyNoop:false}))(worker,caches,offline);
  function visit(){
    let result!:Promise<Response>;
    listeners.get("fetch")!({
      request:{url:origin+"/pet",method:"GET",mode:"navigate"},
      respondWith:(p:Promise<Response>)=>{result=p;},
    });
    return result;
  }
  const first=await visit();
  expect(first.status).toBe(200);
  const html=await first.text();
  expect(html).not.toContain("original");
  expect(first.headers.get("Content-Security-Policy")).toContain(html.split('"')[1]);
  expect(await (await visit()).text()).not.toBe(html);
  cookies.clear();
  expect((await visit()).status).toBe(503);
  cookies.set("metapet-pet-window","open");
  cookies.set("metapet-field-ui","1");
  expect((await visit()).status).toBe(503);
  cookies.delete("metapet-field-ui");
  worker.location.hostname="metapet.school";
  expect((await visit()).status).toBe(503);
  worker.location.hostname="example.com";
  const remove:Promise<unknown>[]=[];
  listeners.get("fetch")!({
    request:{url:origin+"/schools/field",method:"GET",mode:"navigate"},
    waitUntil:(p:Promise<unknown>)=>remove.push(p),
    respondWith:(p:Promise<Response>)=>remove.push(p),
  });
  await Promise.all(remove);
  expect(caches.delete).toHaveBeenCalledWith("meta-pet-consumer-v1");
  expect(rows.get("meta-pet-field-pack-v1")).toBe("school");
  expect((await visit()).status).toBe(503);
});

it("discards partially downloaded assets after interruption and preserves the last working page",async()=>{
  const origin="https://example.com";
  const page=origin+"/pet";
  const old=origin+"/_next/static/old.js";
  const next=origin+"/_next/static/next.js";
  const css=origin+"/_next/static/next.css";
  const entries=new Map([[page,"prior"],[old,"prior"]]);
  const worker={
    location:{origin,hostname:"example.com"},
    cookieStore:{get:async(name:string)=>name==="metapet-pet-window"?{value:"open"}:null},
    addEventListener:vi.fn(),
  };
  const cache={
    match:async(url:string)=>entries.get(url),
    put:async(url:string)=>{await new Promise(resolve=>setTimeout(resolve,3)); entries.set(url,"new");},
    delete:async(request:Request|string)=>entries.delete(typeof request==="string"?request:request.url),
    keys:async()=>[...entries.keys()].map(url=>({url})),
  };
  let interrupted=true;
  const network=async(url:string)=>{
    if(url===css && interrupted)throw Error("disconnected");
    if(url===page)return {ok:true,url,headers:new Headers({"X-Pet-Shell":"consumer","content-type":"text/html"}),
      clone:()=>({text:async()=>"<html></html>"})};
    return new Response("asset");
  };
  const prepare=new Function("self","caches","fetch",generateServiceWorkerSource({emergencyNoop:false})+"\nreturn preparePet;")(
    worker,{open:async()=>cache},network);
  await expect(prepare([next,css])).rejects.toThrow();
  await new Promise(resolve=>setTimeout(resolve,15));
  expect([...entries]).toEqual([[page,"prior"],[old,"prior"]]);
  interrupted=false;
  await prepare([next,css]);
  expect(entries.get(page)).toBe("new");
  expect(entries.has(old)).toBe(false);
  expect(entries.get(next)).toBe("new");
  expect(entries.get(css)).toBe("new");
});
