const assert=require('node:assert/strict'),{chromium}=require('playwright');
const base=process.env.URL||'http://127.0.0.1:8758/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
 try{
 const p=await b.newPage({serviceWorkers:'block'});
 p.on('pageerror',e=>console.error(e.message.slice(0,160)));
 p.setDefaultTimeout(12000);
 await p.goto(base);await p.locator('.row').first().waitFor();
 if(process.env.MIGRATION){
  const bundle=JSON.parse(require("node:fs").readFileSync("work/migration.ainbweb"));
  const rows=await p.evaluate(async data=>{
    const {unlock,unpack}=await import('./storage.js');
    const key=await unlock(data.info,"Synthetic example only");
    return Promise.all(data.records.map(r=>unpack(key,r)));
  },bundle);
  assert.equal(rows[0].title,"Olá");assert.equal(rows[1].password,"dummy-only");
  console.log("Desktop notebook and vault migration passed");
 }
 const proof=await p.evaluate(async()=>{
  const {Library}=await import('./library.js');
  const {uid}=await import('./storage.js');
  const {remoteHeader}=await import('./sync.js');
  const store=new Map(),user={uuid:uid(),username:"test"};
  const auth={isSignedIn:()=>true,getUser:async()=>user};
  const kv={
    async set(k,v,opts){
      if(Array.isArray(k)){
        if(!v.disableSharing)throw Error('Missing privacy flag');
        for(const pair of k)store.set(pair.key,pair.value);
        return true;
      }
      if(!opts.disableSharing||!opts.onlyIfAbsent)throw Error('Unsafe root write');
      if(store.has(k))return false;
      store.set(k,v);return true;
    },
    async get(k){return Array.isArray(k)?k.map(id=>store.get(id)??null):store.get(k)??null},
    async del(k){store.delete(k);return true},
    async list({pattern,cursor}){
      const keys=[...store.keys()].filter(k=>k.startsWith(pattern)).sort();
      const offset=Number(cursor||0);
      return {items:keys.slice(offset,offset+1),cursor:offset+1<keys.length?String(offset+1):undefined};
    }
  };
  const service={auth,kv};
  function check(x,label){if(!x)throw Error(label)}
  const a=await Library.open(uid()),b=await Library.open(uid());
  const sample={id:uid(),kind:"prompt",title:"confidential",body:"Private message",tags:[],favorite:false,trashed:false,updated:42};
  const login={...sample,id:uid(),kind:'login',password:'fake password',username:'example@example.invalid',url:''};
  const pass='An example phrase 2026';
  await a.start([sample,login]);await b.start([]);
  await a.secure(pass);await a.linkNew(service,user);await a.sync(service);
  const payload=JSON.stringify([...store]);
  for(const s of [sample.title,sample.body,login.password,login.username,pass])check(!payload.includes(s),'plaintext leakage');
  const head=await remoteHeader(kv);
  let bad=false;
  try{await b.join(service,user,head,'invalid',[])}catch{bad=true}
  check(bad&&!(await b.db.all()).length,'wrong passphrase rejected');
  const joined=await b.join(service,user,head,pass,[]);
  check(joined.find(n=>n.id===login.id).password===login.password,'login recovery');
  const before=await kv.get("ainb1.root");
  await a.write([[sample.id,{...sample,body:'Version A'}]]);
  await b.write([[sample.id,{...sample,body:'Version B'}]]);
  await a.sync(service);await b.sync(service);await a.sync(service);
  for(const device of [a,b]){
    const texts=(await device.read(pass)).map(n=>n.body);
    check(texts.includes('Version A')&&texts.includes('Version B'),'concurrent edit lost');
  }
  await b.write([[login.id,null]]);await b.sync(service);await a.sync(service);
  check(!(await a.read(pass)).some(n=>n.kind==='login'),'delete did not propagate');
  await a.write([[sample.id,{...sample,body:'Queued'}]]);
  let denied=false;
  try{await a.sync({auth:{...auth,getUser:async()=>({uuid:'other'})},kv})}catch{denied=true}
  check(denied,'account mismatch');
  const set=kv.set;kv.set=async()=>{throw Error('offline')};
  try{await a.sync(service)}catch{}
  check((await a.db.one(sample.id)).dirty,'missing offline retry');
  kv.set=set;await a.sync(service);await b.sync(service);
  check((await b.read(pass)).some(n=>n.body==='Queued'),'retry lost');
  check(JSON.stringify(before)===JSON.stringify(await remoteHeader(kv)),'overwritten cloud key');
  let release,started;
  const stall=new Promise(ok=>release=ok),uploading=new Promise(ok=>started=ok);
  kv.set=async(...args)=>{started();await stall;return set(...args)};
  await a.write([[sample.id,{...sample,body:"In flight"}]]);
  const sending=a.sync(service,false);
  await uploading;
  await a.write([[sample.id,{...sample,body:"Later edit"}]]);
  release();await sending;
  check((await a.db.one(sample.id)).dirty,"late acknowledgment lost edit");
  kv.set=set;await a.sync(service);await b.sync(service);
  const after=(await b.read(pass)).map(n=>n.body);
  check(after.includes("Later edit")&&!after.includes("In flight"),"racing write lost");
  const recovery=await a.createRecovery(pass);
  const reset=await a.recover(recovery);
  await reset("Synthetic replacement 2026");
  await a.sync(service);
  check((await remoteHeader(kv)).wrapped===before.wrapped,"Recovery changed cloud key");
  check((await a.read("Synthetic replacement 2026")).length===after.length,"Recovery lost entries");
  const bundle=await a.backup();
  const record=bundle.records[0];record.box=record.box.slice(0,21)+(record.box[21]==='A'?'B':'A')+record.box.slice(22);
  let rejected=false;try{await b.restore(bundle,'Synthetic replacement 2026',[])}catch{rejected=true}
  check(rejected,'modified backup accepted');
  return true;
 });
 assert(proof);console.log('Two IndexedDB notebooks + simulated Puter KV: pairing, wrong key, pagination, conflict, delete, account switch, offline retry and tampering passed');
 await p.locator('#sync').click();
 const signin=p.getByText('Sign in with Puter',{exact:true});
 await signin.waitFor();
 const popup=p.waitForEvent('popup');
 await signin.click();
 const sign=await popup;await sign.waitForURL(url=>url.protocol==='https:'&&(url.hostname==='puter.com'||url.hostname.endsWith('.puter.com')));
 console.log('Real SDK opened',new URL(sign.url()).origin,'authentication popup. No account used.');
 await sign.close();
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,480));process.exitCode=1})
