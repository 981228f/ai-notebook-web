const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const base=process.env.URL||'http://127.0.0.1:8758/';
const db=new Map(),pass="synthetic test secret";
let rootAcks=0,failUpload=0,uploads=0,stall=null;
const stage=async(first=false)=>{
 const p=await b.newPage({serviceWorkers:'block'});
 p.setDefaultTimeout(5500);
 await p.exposeFunction("kv",async(op,k,v,opts)=>{
    if(op==='get')return Array.isArray(k)?k.map(i=>db.get(i)??null):db.get(k)??null;
    if(op==='list')return {items:[...db.keys()].filter(x=>x.startsWith(k.pattern))};
    if(op==='del'){db.delete(k);return true}
    if(Array.isArray(k)){
      uploads++;
      if(failUpload>0){failUpload--;throw new Error("Network error")}
      if(stall)await stall;
      k.forEach(({key,value})=>db.set(key,value));
    }else{
      assert(opts.onlyIfAbsent);
      if(db.has(k))return false;
      db.set(k,v);
      if(!rootAcks++)throw new Error("Network error");
    }
    return true;
 });
 await p.addInitScript(first=>{
    window.calls={login:0,user:0};
    let signed=!first;
    window.puter={auth:{isSignedIn:()=>signed,signIn:async()=>{
        calls.login++;if(window.blocked)throw {error:"popup_blocked"};
        signed=true;
      },getUser:async()=>{
        if(first&&++calls.user<=2)throw {status:503};
        return {uuid:"fake",username:"Test"};
      }},
      kv:Object.fromEntries(['get','set','list','del'].map(op=>[op,(...args)=>window.kv(op,...args)]))};
 },first);
 await p.goto(base);await p.locator('.row').first().waitFor();
 return p;
}
const button=(p,name)=>p.getByRole("button",{name,exact:true}).click();
const done=p=>p.getByText("Synced just now",{exact:true}).waitFor();
const connect=async p=>{await p.locator('#sync').click();await button(p,'Connect notebook')};
try{
 const p=await stage(true);
 await p.evaluate(async()=>{
   const {session,register}=await import('./sync.js');
   const {guest,protect}=await import('./storage.js');
   let calls=0;
   const fake={auth:{isSignedIn:()=>true},kv:{get:async()=>{calls++;throw {status:403}}}};
   try{await session(fake).kv.get("key")}catch{}
   if(calls!==1)throw Error('Permission error was retried');
   const one=await protect((await guest()).key,"test example key");
   const other=await protect((await guest()).key,"different test key");
   let denied=false;
   try{await register({set:async()=>false,get:async()=>other},one)}catch{denied=true}
   if(!denied)throw Error('Foreign root accepted');
 });
 await p.locator('#new').click();await p.locator('#title').fill('Synthetic title');await p.locator('#body').fill('Cross-device text');
 await p.locator('#sync').click();
 await button(p,"Sign in with Puter");
 await require("./save-kit.cjs")(p);
 await p.locator('dialog input').first().waitFor({timeout:8500});
 assert.equal(await p.evaluate(()=>calls.login),1,"sign-in must happen once");
 await p.locator('dialog input').first().fill(pass);await p.locator('dialog input').last().fill(pass);
 failUpload=1;
 await button(p,'Protect');await done(p);
 assert.equal(rootAcks,1);
 assert.equal(uploads,2);
 console.log("Single-click login recovered from two 503s, a lost key-write response and a failed first upload");
 const q=await stage();await connect(q);await q.locator('dialog input').fill(pass);
 await button(q,'Unlock & merge');await done(q);
 await q.locator('.row').filter({hasText:"Synthetic title"}).first().click();
 assert.equal(await q.locator('#body').inputValue(),'Cross-device text');
 let release;
 stall=new Promise(ok=>release=ok);
 await q.locator('#body').fill('Edited on device 2');
 await q.locator('#cloudHint').filter({hasText:"Syncing"}).waitFor({timeout:10000});
 await q.locator('#sync').click();await button(q,'Sync now');
 release();await done(q);
 const blocked=await stage(true);await blocked.evaluate(()=>window.blocked=true);
 await blocked.locator('#sync').click();await button(blocked,'Sign in with Puter');
 await blocked.getByText(/allow pop-ups/i).waitFor();
 assert.equal(await blocked.evaluate(()=>calls.login),1);
 await blocked.close();
 await p.locator('#sync').click();await button(p,'Sync now');await done(p);
 assert.equal(await p.locator('#body').inputValue(),'Edited on device 2');
 assert(!JSON.stringify([...db]).includes('Cross-device text'));
 console.log('UI: cloud opt-in, merge, auto-upload and sync back worked in two isolated browsers using simulated provider.');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
