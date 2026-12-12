/* Runs both UI paths in isolated Chromium contexts. No provider, samples or API keys required. */
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
const corpus=JSON.parse(fs.readFileSync("work/corpus.json"));
const samples=Number(process.env.SAMPLES||11);
const base=process.env.URL||'http://127.0.0.1:8758/';
const report={samples,measurements:[]};
const instrumentation=`
window.bench={
  mount(data){items=data;current=items[0];render();document.body.offsetHeight},
  async run(what,count){
    const timing=[];
    for(let i=0;i<count;i++){
      const t=performance.now();
      if(what==="edit"){
        $("body").value+="!";$("body").oninput();
      }else{
        $("search").value=["developer","function","business","python",""][i%5];$("search").oninput();
      }
      document.body.offsetHeight;
      timing.push(performance.now()-t);
    }
    return timing;
  }
};`;
async function one(b,edition,size){
 const p=await b.newPage({viewport:{width:1240,height:800},serviceWorkers:"block"});
 p.on("pageerror",e=>{throw e});
 const cdp=await p.context().newCDPSession(p);
 await cdp.send("Performance.enable",{timeDomain:"threadTicks"});
 const cpu=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value])).TaskDuration;
 const mem=async()=>{await cdp.send("HeapProfiler.collectGarbage");return (await cdp.send("Runtime.getHeapUsage")).usedSize};
 if(edition==="v1"){
  await p.goto("file://"+process.cwd()+"/tests/v1/index.html");
  await p.evaluate(instrumentation);
 }else{
  await p.route('**/notebook.js',r=>r.fulfill({contentType:'application/javascript',
    body:fs.readFileSync('site/notebook.js','utf8').replace(/init\(\);\s*$/, 'async function unused(){}')+instrumentation+'\nlib={write:async()=>{}};'}));
  await p.goto(base);
 }
 await p.evaluate(rows=>bench.mount(rows),corpus.slice(0,size));
 const measure=async(type,n)=>{
   await p.evaluate(t=>bench.run(t,1),type);
   const before=await cpu();
   const list=await p.evaluate(([t,n])=>bench.run(t,n),[type,n]);
   const after=await cpu();
   list.sort((a,b)=>a-b);
   return {medianMs:+list[n>>1].toFixed(3),p95Ms:+list[Math.floor(.95*n)].toFixed(3),cpuMs:+(1000*(after-before)/n).toFixed(3)};
 };
 const dom=await p.locator(".row").count();
 const heap=await mem();
 const edit=await measure("edit",samples);
 const search=await measure("search",10);
 const heapAfterSearch=await mem();
 const browserSession=await b.newBrowserCDPSession();
 const {processInfo}=await browserSession.send("SystemInfo.getProcessInfo");
 await browserSession.detach();
 const renderers=processInfo.filter(r=>r.type==="renderer");
 let rendererRssKiB=null;
 if(process.platform==="linux"&&renderers.length){
   try{rendererRssKiB=renderers.reduce((sum,r)=>sum+Number(fs.readFileSync("/proc/"+r.id+"/status","utf8").match(/VmRSS:\s+(\d+)/)[1]),0)}catch{}
 }
 const result={edition,size,dom,heap,heapAfterSearch,rendererCount:renderers.length,rendererRssKiB,edit,search};
 report.measurements.push(result);console.log(JSON.stringify(result));
 await p.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome"});
 try{
  report.chrome=b.version();
  for(const n of [100,1000,corpus.length]){
    if(!process.env.ONLY_WEB)await one(b,'v1',n);
    await one(b,'web',n);
  }
  const page=await b.newPage({serviceWorkers:'block'});
  await page.goto(base);
  report.storage=await page.evaluate(async rows=>{
    const {Library}=await import('./library.js');
    const lib=await Library.open("bench-"+crypto.randomUUID());
    const t=performance.now();
    await lib.start(rows);
    const initialMs=Math.round(performance.now()-t);
    const stored=await lib.db.all();
    const bytes=data=>new TextEncoder().encode(JSON.stringify(data)).length;
    const first=rows[0];first.body+='!';
    const start=performance.now();
    await lib.write(new Map([[first.id,first]]));
    const savedMs=performance.now()-start;
    const one=await lib.db.one(first.id);
    return {entries:rows.length,initialMs,savedMs,baselinePayload:bytes(rows)+40,webPayload:bytes(stored),
      changedPayload:bytes(one),fullSyncBody:bytes(stored.map(r=>({key:'ainb1.r.'+r.rev,value:r.box}))),
      editSyncBody:bytes([{key:'ainb1.r.'+one.rev,value:one.box}])};
  },corpus);
  console.log(report.storage);
  fs.writeFileSync(process.env.OUT||'work/benchmark.json',JSON.stringify(report,null,2)+'\n');
  const last=report.measurements.at(-1);
  assert(last.dom<=20&&last.edit.medianMs<8&&last.search.medianMs<100,"Editor regression");
  const original=report.measurements.at(-2);
  if(original?.edition==="v1")assert(last.edit.medianMs*100<original.edit.medianMs,"Edit speedup fell below 100x");
  assert(report.storage.webPayload<report.storage.baselinePayload*.75,"Compression regression");
  assert(report.storage.editSyncBody<report.storage.fullSyncBody/1000,"Delta regression");
  assert(report.storage.changedPayload<report.storage.baselinePayload/1000,"Write regression");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
