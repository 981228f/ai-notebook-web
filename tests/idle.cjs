const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
  try{
    const p=await browser.newPage();
    p.setDefaultTimeout(6000);
    await p.clock.install();
    await p.goto(process.env.URL||'http://127.0.0.1:8758/');
    const pass='only a synthetic test';
    const click=name=>p.getByRole('button',{name,exact:true}).click();
    const unlock=async()=>{
      await p.getByText('Unlock AI Notebook',{exact:true}).waitFor();
      await p.locator('dialog input').fill(pass);await click('Unlock');
      await p.locator('.row').first().waitFor();
    };
    await p.locator('.row').first().waitFor();
    await p.click('#lock');await require('./save-kit.cjs')(p);
    for(const field of await p.locator('dialog input').all())await field.fill(pass);
    await click('Protect');await p.locator('dialog').waitFor({state:'hidden'});
    let navigations=0;
    p.on('framenavigated',frame=>{if(frame===p.mainFrame())navigations++});
    async function stayOpen(){
      const before=navigations;
      await p.clock.fastForward('02:00:00');
      await p.waitForTimeout(350);
      assert.equal(navigations,before,'idle notebook navigated');
      assert(await p.locator('.row').first().isVisible());
      assert(!await p.locator('dialog').isVisible());
    }
    await stayOpen();
    await p.click('#lock');await unlock();await stayOpen();
    await p.click('#settings');await click('Enable 5-minute auto-lock');
    await p.clock.fastForward('05:01');await unlock();
    await p.click('#settings');await click('Disable auto-lock');
    await stayOpen();
    await p.reload();await unlock();await stayOpen();
    console.log('Two-hour idle, manual lock, optional timeout, disabling and reopening passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
