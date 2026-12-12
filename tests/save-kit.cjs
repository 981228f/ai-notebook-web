const fs=require("node:fs"),assert=require("node:assert/strict");
module.exports=async function saveKit(p){
 const saved=[];
 for(let i=1;i<=4;i++){
   const wait=p.waitForEvent('download');
   await p.getByRole('button',{name:'Save PDF '+i,exact:true}).click({timeout:15000});
   const file=await wait;
   saved.push({name:file.suggestedFilename(),mimeType:"application/pdf",buffer:fs.readFileSync(await file.path())});
 }
 assert(await p.locator("dialog").evaluate(d=>d.scrollWidth<=d.clientWidth+1));
 const chooser=p.waitForEvent("filechooser");
 await p.getByRole('button',{name:'Verify all 4 PDFs'}).click();
 await (await chooser).setFiles(saved);
 await p.locator('dialog input').first().waitFor();
 return saved;
};
