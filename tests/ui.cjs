const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.URL||'http://127.0.0.1:8758/';
const pass='Synthetic passphrase for test only';
const secret='private-test-'+Math.random();
const errors=[];
const options={viewport:{width:1376,height:840},permissions:['clipboard-read','clipboard-write']};
async function fresh(browser,opts={}){
 const context=await browser.newContext({...options,...opts});
 const p=await context.newPage();
 p.setDefaultTimeout(8000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base);
 await p.locator('.row').first().waitFor();
 return p;
}
async function save(p){
 await p.keyboard.press('Control+s');
 await p.waitForFunction(()=>document.querySelector('#status').textContent==='Saved');
}
async function click(p,t){await p.getByRole('button',{name:t,exact:true}).first().click()}
async function waitUnlock(p){
 await p.getByText('Unlock AI Notebook',{exact:true}).waitFor();
 await p.locator('dialog input').fill(pass);
 await click(p,'Unlock');
 await p.locator('.row').first().waitFor();
}
async function test(browser){
 const p=await fresh(browser);
 const clipboard=()=>p.evaluate(()=>navigator.clipboard.readText());
 assert.equal(await p.locator('.row').count(),5);
 await p.locator('#fill').click();
 const fields=p.locator('dialog textarea');
 await fields.first().fill('Test project');await fields.last().fill('Busy people');
 await click(p,'Copy filled prompt');await p.locator('dialog').waitFor({state:'hidden'});
 assert((await clipboard()).includes("Busy people"));
 assert((await p.locator('#body').inputValue()).includes('{{audience}}'));
 await p.locator('#new').click();
 await p.locator('#title').fill('Example note');
 await p.locator('#body').fill('Check [x] <img src=x onerror=alert(1)>');
 await p.locator('.addTag').click();
 await p.locator('#tagEntry').fill('TestTag');await p.keyboard.press('Enter');
 await save(p);
 await p.reload();await p.locator('.row').first().waitFor();
 await p.locator('#search').fill('[x]');
 assert.equal(await p.locator('.row').count(),1);
 assert.equal(await p.locator('.row img').count(),0);
 await p.locator('#more').click();await click(p,'Move to Trash');
 await p.locator('#nav button').filter({hasText:'Trash'}).click();
 await click(p,'Restore note');
 await p.locator('#nav button').filter({hasText:'Accounts'}).click();
 await p.locator('#quickNew').click();
 await require('./save-kit.cjs')(p);
 await p.locator('dialog input').first().fill(pass);
 await p.locator('dialog input').last().fill(pass);await click(p,'Protect');
 await p.locator('#username').waitFor({state:'visible'});
 await p.locator('#title').fill("Mail manager");await p.locator('#username').fill('demo@example.invalid');
 await p.locator('#password').fill(secret);
 assert.equal(await p.locator('#password').getAttribute('type'),'password');
 await save(p);
 assert(!await p.locator('#copy').isVisible());
 await p.locator('#search').fill(secret);assert.equal(await p.locator('.row').count(),0);
 await p.locator('#search').fill('example.invalid');assert.equal(await p.locator('.row').count(),1);
 await p.locator('#nav button').filter({hasText:'All notes'}).click();
 assert.equal(await p.locator('.row').count(),6);
 await p.locator('#select').click();
 for(const b of await p.locator('.row').all())await b.click();
 await p.locator('#context').click();
 const preview=await p.locator('dialog textarea').inputValue();
 assert(preview.includes("Example note")&&!preview.includes("Mail manager")&&!preview.includes(secret));
 await p.locator('#closeModal').click();await p.locator('#cancelSelect').click();
 await p.locator('#settings').click();
 const download=p.waitForEvent('download');await click(p,'Download encrypted backup');
 const data=fs.readFileSync(await (await download).path(),'utf-8');
 assert(!data.includes(secret)&&!data.includes("Example note")&&!data.includes("demo@example"));
 assert.equal(JSON.parse(data).records.length,7);
 await p.locator('#lock').click();await p.getByText('Unlock AI Notebook',{exact:true}).waitFor();
 await p.locator('dialog input').fill('wrong');await click(p,'Unlock');
 await p.getByText('Wrong notebook passphrase',{exact:false}).waitFor();
 await waitUnlock(p);
 await p.locator('#nav button').filter({hasText:'Accounts'}).click();
 assert.equal(await p.locator('#password').inputValue(),secret);
 console.log('Editor, search, prompt, trash, lock, encrypted backup, email lookup and AI exclusion passed');
 await p.context().setOffline(true);
 await p.reload();await waitUnlock(p);await p.context().setOffline(false);
 console.log('Offline reopen passed');
 const second=await p.context().newPage();await second.goto(base);
 await second.getByText('This notebook is open in another tab.',{exact:false}).waitFor({timeout:4500});await second.close();
 await p.close();
 const mobile=await fresh(browser,{viewport:{width:375,height:770}});
 await mobile.locator('.row').first().click();await mobile.locator('#body').waitFor();
 assert(await mobile.evaluate(()=>document.body.scrollWidth<=innerWidth));
 await mobile.locator('#back').click();await mobile.locator('#burger').click();await mobile.locator('#settings').click();
 const chooser=mobile.waitForEvent('filechooser');
 await click(mobile,'Restore encrypted backup');
 await (await chooser).setFiles({name:'demo.ainbweb',mimeType:'application/octet-stream',buffer:Buffer.from(data)});
 await require('./save-kit.cjs')(mobile);
 await mobile.locator('dialog input').first().fill(pass);
 await mobile.locator('dialog input').last().fill(pass);
 await click(mobile,'Protect');
 await mobile.getByText('Restore backup',{exact:true}).waitFor();
 await mobile.locator('dialog input').fill(pass);await click(mobile,'Restore');
 await mobile.locator('dialog').waitFor({state:'hidden'});
 await mobile.locator('#burger').click();
 await mobile.locator('#nav button').filter({hasText:'Accounts'}).click();
 await mobile.locator('.row').first().click();
 assert.equal(await mobile.locator('#password').inputValue(),secret);
 await mobile.close();
 console.log('Mobile navigation and second-tab protection passed');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
 try{await test(browser);assert.deepEqual(errors,[])}
 catch(e){console.error(errors);for(const c of browser.contexts())for(const p of c.pages())await p.screenshot({path:'work/ui-fail.png'});throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
