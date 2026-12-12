const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.URL||'http://127.0.0.1:8758/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
 try{
 const p=await browser.newPage();
 p.setDefaultTimeout(6000);
 const press=name=>p.getByRole('button',{name,exact:true}).click();
 const field=p.locator('dialog input');
 const enter=async value=>{await field.first().fill(value);if(await field.count()===2)await field.last().fill(value)};
 const first='test-only original phrase',next='test-only replacement phrase';
 const download=async label=>{
   const event=p.waitForEvent('download');await press(label);
   return JSON.parse(fs.readFileSync(await (await event).path(),'utf8'));
 };
 await p.goto(base);await p.locator('.row').first().waitFor();
 // Reproduce a pre-kit notebook, then exercise the original one-time code path.
 await p.evaluate(async pass=>{
   const {Library}=await import('./library.js');
   const lib=await Library.open();await lib.read();await lib.secure(pass);
 },first);
 await p.reload();await field.waitFor();await enter(first);await press('Unlock');
 await p.locator('dialog').waitFor({state:'hidden'});
 await p.click('#lock');await press('Forgot your password?');
 await p.getByText(/No recovery code was set up/).waitFor();
 const old=await download('Download locked backup');
 assert.equal(old.records.length,5);
 await press('Back to unlock');await enter(first);await press('Unlock');
 await p.click('#settings');await press('Save with a different passphrase');
 await enter(next);
 const rescue=await download('Save backup');
 assert.notEqual(old.info.wrapped,rescue.info.wrapped);
 await p.click('#settings');await press('Create recovery code');await enter(first);await press('Create code');
 const code=await p.textContent('.recovery-code');
 await press('Done');await p.click('#lock');await press('Forgot your password?');
 await press('Use recovery code');await enter('incorrect');await press('Continue');
 await p.getByText(/Invalid recovery code/).waitFor();
 await enter(code);await press('Continue');
 await p.getByText('Choose a new passphrase',{exact:true}).waitFor();
 await enter(next);await press('Reset and unlock');await p.locator('.row').first().waitFor();
 await p.click('#lock');await press('Forgot your password?');
 await p.getByText(/No recovery code was set up/).waitFor();
 await press('Back to unlock');await enter(first);await press('Unlock');
 await p.getByText(/Wrong notebook passphrase/).waitFor();
 await enter(next);await press('Unlock');await p.locator('.row').first().waitFor();
 assert.equal(await p.locator('.row').count(),5);
 await p.evaluate(async({old,rescue,first,next})=>{
   const {unlock,unpack}=await import('./storage.js');
   for(const [bundle,pass] of [[old,first],[rescue,next]]){
     const key=await unlock(bundle.info,pass);
     for(const record of bundle.records)await unpack(key,record);
   }
 },{old,rescue,first,next});
 await p.click('#settings');await press('Create 24-word recovery kit');
 await require('./save-kit.cjs')(p);await enter(next);await press('Activate kit');
 await p.getByText(/Recovery kit .* active/).waitFor();
 console.log('Locked export, rescue backup, wrong code, one-time reset, old pass rejection and reload passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
