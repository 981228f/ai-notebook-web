const {chromium}=require("playwright"),assert=require("node:assert/strict");
const base=process.env.URL||"http://127.0.0.1:8758/";
const label="Back up to Google Drive or Proton Drive";
const click=(p,name)=>p.getByRole("button",{name,exact:true}).click();
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome"});
 try{
 const p=await browser.newPage({permissions:["clipboard-read","clipboard-write"]});
 p.setDefaultTimeout(6000);
 const errors=[],foreign=[];
 p.on("pageerror",e=>errors.push(e.message));
 p.on("request",r=>{if(!r.url().startsWith(base))foreign.push(new URL(r.url()).hostname)});
 const clipboard=()=>p.evaluate(()=>navigator.clipboard.readText());
 // Legacy social links must go straight to the notebook.
 await p.goto(base+"start.html",{waitUntil:"commit"});
 await p.waitForURL(base);
 await p.locator(".row").first().waitFor();
 for(const width of [320,390,768,900,1350]){
   await p.setViewportSize({width,height:850});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Overflow at "+width);
 }
 assert((await p.inputValue("#body")).includes("{{idea}}"));
 await p.locator("#fill").click();
 const fields=p.locator("dialog textarea");
 await fields.first().fill("<b>sample</b> $&");
 await fields.last().fill("Music students");
 await click(p,"Copy filled prompt");
 await p.locator("dialog").waitFor({state:"hidden"});
 const text=await clipboard();
 assert(text.includes("Music students")&&text.includes("<b>sample</b> $&")&&!text.includes("{{"));
 await p.locator("#settings").click();
 await click(p,"Install AI Notebook");
 await p.getByRole("heading",{name:"Install AI Notebook"}).waitFor();
 await click(p,"Done");
 assert.deepEqual(foreign,[]);
 const manifest=await p.evaluate(async()=>await (await fetch("app.webmanifest")).json());
 for(const icon of manifest.icons.filter(i=>i.type==="image/png")){
   const dims=await p.evaluate(async src=>{const i=new Image();i.src=src;await i.decode();return i.width+"x"+i.height},icon.src);
   assert.equal(dims,icon.sizes);
 }
 console.log("Legacy redirect, clipboard, mobile widths, install guide and manifest passed");
 await p.evaluate(()=>{
   window.showSaveFilePicker=async()=>({createWritable:async()=>({
     write:async file=>{window.saved=await file.text()},close:async()=>{window.closedFile=true}
   })});
   Object.defineProperties(navigator,{
     canShare:{value:({files})=>files[0].type==="text/plain"},
     share:{value:async({files})=>{window.shared={name:files[0].name,text:await files[0].text()}}}
   });
 });
 await p.locator("#settings").click();
 await click(p,label);
 const pass="temporary example only";
 await require("./save-kit.cjs")(p);
 await p.locator("dialog input").first().fill(pass);
 await p.locator("dialog input").last().fill(pass);
 await click(p,"Protect");
 await click(p,"Save to a folder");
 await p.waitForFunction(()=>window.closedFile);
 await click(p,"Share encrypted file");
 await p.waitForFunction(()=>window.shared);
 const result=await p.evaluate(async pass=>{
   const {unlock,unpack}=await import("./storage.js");
   const bundle=JSON.parse(window.saved),key=await unlock(bundle.info,pass);
   const notes=await Promise.all(bundle.records.map(r=>unpack(key,r)));
   return window.shared.text===window.saved&&window.shared.name.endsWith(".ainbweb.txt")&&
     notes.some(n=>n.title==="Sharpen my idea")&&!window.saved.includes("Sharpen my idea")&&!window.saved.includes(pass);
 },pass);
 assert(result);
 const download=p.waitForEvent("download");
 await click(p,"Download file");
 assert((await download).suggestedFilename().endsWith(".ainbweb"));
 assert.deepEqual(foreign,[]);
 assert.deepEqual(errors,[]);
 console.log("Verified encrypted backup contents across simulated share and folder pickers, plus download");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
