const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.URL||'http://127.0.0.1:8758/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
 try{
 const p=await b.newPage();
 p.setDefaultTimeout(6000);
 const click=name=>p.getByRole('button',{name,exact:true}).click();
 const enter=async text=>{for(const f of await p.locator('dialog input').all())await f.fill(text)};
 const select=async files=>{
   const event=p.waitForEvent("filechooser");await click("Select PDFs");await (await event).setFiles(files);
 };
 await p.goto(base);await p.locator('.row').first().waitFor();
 await p.click('#lock');
 await p.getByText(/YOU CANNOT RECOVER/).waitFor();
 const files=await require('./save-kit.cjs')(p);
 assert(files.every(file=>file.buffer.includes("Forgot your password?")));
 const first='synthetic-password1',second='synthetic-password2';
 await enter(first);await click('Protect');await p.click('#lock');
 await click('Forgot your password?');await click('Use recovery kit');
 await select(files.slice(0,2));await p.getByText(/Select three or four/).waitFor();
 await select([files[0],files[1],files[0]]);await p.getByText(/Duplicate sheet/).waitFor();
 await select(files.slice(1));
 await p.getByText('Choose a new passphrase',{exact:true}).waitFor();
 await enter(second);await click('Reset and unlock');await p.locator('.row').first().waitFor();
 await p.reload();await p.locator('dialog input').waitFor();
 await enter(first);await click('Unlock');await p.getByText(/Wrong notebook/).waitFor();
 await enter(second);await click('Unlock');await p.locator('.row').first().waitFor();
 assert.equal(await p.locator('.row').count(),5);
 await p.click('#lock');await click('Forgot your password?');await click('Use recovery kit');
 await p.locator('dialog summary').click();
 for(const i of [0,1,3]){
   const line=files[i].buffer.toString().split("\n")[1].split(' ').slice(3).join(' ');
   await p.locator('dialog input').nth(i).fill(line);
 }
 await click("Use words");await p.getByText("Choose a new passphrase",{exact:true}).waitFor();
 await click('Cancel');await enter(second);await click("Unlock");await p.locator('.row').first().waitFor();
 await p.evaluate(async()=>{
   const {makeKit,readSheets,combine}=await import('./kit.js');
   const {Library}=await import('./library.js');
   const {uid}=await import('./storage.js');
   const {remoteHeader}=await import('./sync.js');
   const kit=makeKit(),other=makeKit(),sheets=kit.sheets.map(s=>new Blob([s]));
   for(let i=0;i<4;i++){
     const result=await readSheets(sheets.filter((_,j)=>i!==j).reverse(),kit.id);
     if(result!==kit.phrase)throw Error('Parity mismatch');
   }
   for(const invalid of [[...sheets.slice(0,2),new Blob([other.sheets[3]])],[...sheets.slice(0,2),new Blob([kit.sheets[3]+'x'])]]){
     let ok=false;try{await readSheets(invalid,kit.id)}catch{ok=true}
     if(!ok)throw Error('Invalid kit accepted');
   }
   const lib=await Library.open(uid()),user={uuid:uid()},store=new Map();
   const service={auth:{isSignedIn:()=>true,getUser:async()=>user},kv:{
     get:async k=>Array.isArray(k)?k.map(x=>store.get(x)??null):store.get(k)??null,list:async({pattern})=>({items:[...store.keys()].filter(k=>k.startsWith(pattern))}),
     set:async(k,v)=>{if(Array.isArray(k))k.forEach(x=>store.set(x.key,x.value));else store.set(k,v);return true}
   }};
   const pass='synthetic password',row={id:uid(),title:'sample',body:'private',tags:[],kind:'note',trashed:false,favorite:true,updated:Date.now()};
   await lib.start([row]);await lib.secure(pass);await lib.linkNew(service,user);await lib.enableKit(pass,kit,service);await lib.sync(service);
   const head=await remoteHeader(service.kv);
   const backup=await lib.backup();
   if(JSON.stringify([backup,...store.values()]).includes(kit.phrase))throw Error('Exposed phrase');
   const fresh=await Library.open(uid());await fresh.start([]);
   const joined=await fresh.join(service,user,head,'a different password',[],kit.phrase);
   if(joined[0]?.body!==row.body)throw Error('Cloud kit failed');
   await fresh.sync(service);
   const added=await fresh.restore(backup,kit.phrase,[],true);
   if(added[0]?.body!==row.body)throw Error('Backup kit failed');
 });
 console.log('PDF downloads, all missing sheets, wrong/mixed files, local reset, backup and simulated cloud recovery passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
