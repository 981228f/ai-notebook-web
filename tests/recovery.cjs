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
 await p.click('#lock');await enter(first);await press('Protect');
 await p.locator('dialog').waitFor({state:'hidden'});
 await p.click('#lock');await press('Forgot my password?');
 await p.getByText(/No recovery code was set up/).waitFor();
 await press('Email me instructions');
 const guide=p.waitForEvent('download');await press('Download instructions');
 assert.match(fs.readFileSync(await (await guide).path(),'utf8'),/Use recovery code/);
 await press('Back');
 const old=await download('Download locked backup');
 assert.equal(old.records.length,5);
 await press('Back to unlock');await enter(first);await press('Unlock');
 await p.click('#settings');await press('Save with a different passphrase');
 await enter(next);
 const rescue=await download('Save backup');
 assert.notEqual(old.info.wrapped,rescue.info.wrapped);
 await p.click('#settings');await press('Create recovery code');await enter(first);await press('Create code');
 const code=await p.textContent('.recovery-code');
 await press('Done');await p.click('#lock');await press('Forgot my password?');
 await press('Use recovery code');await enter('incorrect');await press('Continue');
 await p.getByText(/Invalid recovery code/).waitFor();
 await enter(code);await press('Continue');
 await p.getByText('Choose a new passphrase',{exact:true}).waitFor();
 await enter(next);await press('Reset and unlock');await p.locator('.row').first().waitFor();
 await p.click('#lock');await press('Forgot my password?');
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
 console.log('Locked export, rescue backup, wrong code, one-time reset, old pass rejection and reload passed');
 if(!process.env.URL){
   const q=await browser.newPage({serviceWorkers:'block'});
   q.setDefaultTimeout(5000);
   const click=name=>q.getByRole('button',{name,exact:true}).click();
   await q.route(base,async route=>{
     const response=await route.fetch();
     const body=(await response.text()).replace('</head>','<meta name="recovery-email" content="public service_test template_test"></head>').replace("connect-src 'self'","connect-src 'self' https://api.emailjs.com");
     await route.fulfill({response,body});
   });
   const requests=[];
   await q.route('https://api.emailjs.com/**',async route=>{
     requests.push(route.request().postDataJSON());
     await route.fulfill({status:requests.length===1?429:200,body:'OK',headers:{'Access-Control-Allow-Origin':'*'}});
   });
   await q.goto(base);await q.locator('.row').first().waitFor();await q.click('#lock');
   for(const f of await q.locator('dialog input').all())await f.fill(first);
   await click('Protect');await q.click('#lock');await click('Forgot my password?');await click('Email me instructions');
   await q.locator('input[type=email]').fill('invalid');await click('Send instructions');
   assert.equal(requests.length,0);
   await q.locator('input[type=email]').fill('example@example.org');await click('Send instructions');
   await q.getByText(/could not be confirmed/).waitFor();await click('Send instructions');
   await q.getByText(/Request accepted/).waitFor();
   assert.equal(requests.length,2);
   for(const request of requests)assert.deepEqual(request,{user_id:'public',service_id:'service_test',template_id:'template_test',template_params:{to_email:'example@example.org'}});
   console.log('Simulated mail failure, retry and minimal payload passed');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
