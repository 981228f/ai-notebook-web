import {words} from "./words.js";
import {uid} from "./storage.js";

// 24 independent 11-bit indices. A fourth XOR parity sheet repairs one loss.
// Two sheets still leave 88 unknown random bits before the password KDF.
export function makeKit(){
  const values=Array.from(crypto.getRandomValues(new Uint16Array(24)),x=>x&2047);
  const rows=[values.slice(0,8),values.slice(8,16),values.slice(16)];
  rows.push(parity(rows));
  const id=uid();
  const sheets=rows.map((r,i)=>sheet(id,i,r.map(n=>words[n])));
  return {id,sheets,phrase:values.map(n=>words[n]).join(" ")};
}
const parity=rows=>Array.from({length:8},(_,i)=>rows.reduce((x,r)=>x^r[i],0));
export function combine(lines){
  const rows=[];
  for(const [i,line] of lines.entries()){
    if(!line.trim())continue;
    const r=line.toLowerCase().trim().split(/\s+/).map(w=>words.indexOf(w));
    if(r.length!==8||r.includes(-1))throw Error("Check the eight words on sheet "+(i+1)+".");
    rows[i]=r;
  }
  const present=rows.filter(Boolean);
  if(present.length<3)throw Error("Provide at least three different sheets.");
  const missing=[0,1,2,3].find(i=>!rows[i]);
  if(missing!==undefined)rows[missing]=parity(present);
  else if(parity(rows).some(x=>x))throw Error("The four sheets do not match.");
  return rows.slice(0,3).flat().map(i=>words[i]).join(" ");
}
export async function readSheets(files,id,all=false){
  if(files.length<(all?4:3)||files.length>4)throw Error(all?"Select all four saved PDFs.":"Select three or four PDFs.");
  const lines=["","","",""];
  for(const file of files){
    if(file.size>20000)throw Error("Select the original recovery PDFs.");
    const raw=await file.text();
    const match=raw.match(/\n%AINB1 ([a-f0-9]{32}) ([1-4]) ([a-z ]+)\n/);
    if(!match||match[1]!==id)throw Error("Wrong kit. Use the original PDFs for "+id.slice(0,10)+".");
    const i=Number(match[2])-1;
    if(lines[i])throw Error("Duplicate sheet. Select different numbers.");
    lines[i]=match[3];
    // Printed instructions affect PDF lengths and offsets. Accept both exact layouts.
    const list=lines[i].split(" ");
    if(sheet(id,i,list)!==raw&&sheet(id,i,list,true)!==raw)
      throw Error("This PDF changed. Enter its printed words instead.");
  }
  return combine(lines);
}
// Fixed ASCII-only layout, no PDF interpreter or executable content.
function sheet(id,i,list,legacy=false){
  let stream="0.07 0.26 0.22 rg 0 674 612 118 re f\n";
  function text(x,y,size,s,bold=false,color="0.07 0.2 0.18"){
    stream+=color+" rg BT /"+(bold?"B":"R")+" "+size+" Tf "+x+" "+y+" Td ("+s+") Tj ET\n";
  }
  text(46,747,12,"AI NOTEBOOK     /     PRIVATE RECOVERY KIT",true,"0.7 0.92 0.84");
  text(46,705,26,i===3?"Spare sheet":"Recovery words",true,"1 1 1");
  text(477,705,24,"0"+(i+1)+" / 04",true,"1 1 1");
  text(46,636,12,"KIT ID    "+id.slice(0,10).toUpperCase(),true);
  text(46,596,18,"Keep any three sheets to recover access.",true);
  text(46,571,12,"If you forget your password and lose two sheets, this kit cannot help.");
  for(let n=0;n<8;n++){
    const x=46+266*(n%2),y=489-65*Math.floor(n/2);
    stream+="0.93 0.97 0.95 rg "+x+" "+y+" 251 52 re f\n";
    text(x+15,y+19,11,"0"+(n+1),true,"0.25 0.45 0.4");text(x+52,y+16,21,list[n],true);
  }
  text(46,247,14,"How to recover",true);
  text(46,222,12,"1. Open the original notebook, a synced copy or a matching encrypted backup.");
  text(46,201,12,legacy?"2. Choose Forgot my password? or Use recovery kit. Match the kit ID.":
    "2. Choose Forgot your password? or Use recovery kit. Match the kit ID.");
  text(46,180,12,"3. Select any three original PDFs or enter each sheet's words in order.");
  text(46,132,12,"Store separately. Anyone with three sheets and the data can read all entries.",true);
  text(46,110,12,"Never send these words to anyone or paste them into an AI chat.");
  text(46,89,12,"The sheets contain no notes. Keep an encrypted backup separately.");
  text(46,53,10,i===3?"PARITY   /   Replaces any one missing sheet.":"WORDS   /   Sheet "+(i+1)+" of the 24-word phrase.");
  const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /R 4 0 R /B 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    "<< /Length "+stream.length+" >>\nstream\n"+stream+"endstream"];
  let pdf="%PDF-1.4\n%AINB1 "+id+" "+(i+1)+" "+list.join(" ")+"\n";
  let table="xref\n0 7\n0000000000 65535 f \n";
  objects.forEach((obj,n)=>{
    table+=String(pdf.length).padStart(10,"0")+" 00000 n \n";
    pdf+=(n+1)+" 0 obj\n"+obj+"\nendobj\n";
  });
  return pdf+table+"trailer\n<< /Root 1 0 R /Size 7 >>\nstartxref\n"+pdf.length+"\n%%EOF\n";
}
