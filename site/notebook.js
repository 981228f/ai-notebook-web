import {makeKit,combine,readSheets} from './kit.js';
import {ideaTemplate} from './template.js';
import {installApp} from './install.js';
import {Library} from './library.js';
import {uid} from './storage.js';
import {loadSDK,identify,remoteHeader,session,cloudMessage} from './sync.js';
"use strict";
const $ = id => document.getElementById(id);
const shapes = {
  cloud:"M6 18a5 5 0 1 1 1-9 6 6 0 0 1 11 1 4 4 0 0 1 0 8Z",
  login:"M14 10a5 5 0 1 0-2 3L5 20H2v-4l7-7M16 7h.2",
  eye:"M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  left:"m14 5-7 7 7 7",burger:"M3 5h18M3 12h18M3 19h18",
  plus:"M12 5v14M5 12h14",down:"m6 9 6 6 6-6",x:"m6 6 12 12M18 6 6 18",
  library:"M4 4v16M9 4v16M14 4v16M18 5l3 14",
  prompt:"M12 3c.6 5.8 3.2 8.4 9 9-5.8.6-8.4 3.2-9 9-.6-5.8-3.2-8.4-9-9 5.8-.6 8.4-3.2 9-9ZM19 2v5m-2.5-2.5h5",
  note:"M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM14 3v6h5M8 13h7M8 17h5",
  star:"m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1Z",
  trash:"M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  lock:"M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 10V7a5 5 0 0 1 10 0v3M12 14v3",
  gear:"m9 3 1-1h4l1 3 2 1 3-.5 2 4-2.5 2v2l2 2-2.5 4-3-.7-1.5.9L14 22h-4l-1-3-2-1-3 .5-2-4 2.5-2v-2l-2-2L5 5l2.5.5L9 4ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  arrow:"m9 6 6 6-6 6",search:"M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5",
  select:"M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11M9 11l3 3 9-10",
  box:"M4 4h16v16H4Z",sort:"M8 20V4L4 8m4-4 4 4M16 4v16l4-4m-4 4-4-4",
  dots:"M5 12h.1m6.9 0h.1m6.9 0h.1",check:"m4 12 5 5L20 6",
  braces:"M9 3H7v6l-3 3 3 3v6h2M15 3h2v6l3 3-3 3v6h-2",
  copy:"M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM15 5V3H3v12h2",
  upload:"M5 15v5h14v-5M12 15V3m-5 5 5-5 5 5",
  download:"M5 15v5h14v-5M12 3v12m-5-5 5 5 5-5",
  back:"M9 5 3 11l6 6M3 11h10a7 7 0 0 1 7 7",
};
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function icon(name, cls="") {
  const node=el("i",cls);
  // Only the predefined path table is used in SVG markup.
  node.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+shapes[name]+'" stroke-width="'+(name==="dots"?3.5:1.75)+'"/></svg>';
  return node;
}
document.querySelectorAll("[data-i]").forEach(i=>i.replaceWith(icon(i.dataset.i,i.className)));
function action(label, fn, glyph, cls="") {
  const b=el("button",cls);
  if(glyph) b.append(icon(glyph));
  b.append(el("span","cut",label));
  b.onclick=fn;
  return b;
}
function item(kind,title="",body="",tags=[],favorite=false){
  return {id:uid(),kind,title,body,tags,favorite,trashed:false,updated:Date.now()};
}
function starters(){
  const timestamp=Date.now();
  return [
    item("prompt","Sharpen my idea",ideaTemplate,["Strategy","Ideas"],true),
    item("note","My AI preferences",`Write in plain English. Lead with the answer and keep it short.

Check changing facts against primary sources. Separate what you verified from what you assumed.

When writing code, read the relevant files first. Test your changes and tell me what you couldn't verify.

Ask before spending money, deleting data, or sharing private information.`,["Context"],true),
    item("prompt","Review a code change",`Review the following change for correctness, lost data, and regressions. Prioritize findings by impact. Give a reproduction case and a minimal fix for each. If there are no findings, tell me what remains untested.

{{change}}`,["Coding"]),
    item("prompt","Turn notes into actions",`Turn my rough notes into decisions, next actions, and unanswered questions. Keep names and deadlines only when stated. Flag any conflicts. End with the one action I should take first.

{{notes}}`,["Writing"]),
    item("note","Notebook shortcuts",`Alt + N             New note
Alt + P   New prompt
Ctrl + K             Search everything except passwords
Alt + C   Copy the open note
Ctrl + S             Save now

Use {{topic}} in a prompt to create a fill-in field. Select Fill in to copy a completed prompt without changing your template.

Use the checkbox above the list to combine notes as Markdown for any AI. Export a file from the three-dot menu to attach it to a chat.

Use Accounts for emails and credentials. Keep them out of notes, prompts, and AI chats. An encrypted backup includes your accounts.`,["Tips"])
  ].map((n,i)=>({...n,sample:true,updated:timestamp-i}));
}
let items=[],current=null,view="all",tag="",mode="recent",multi=false,selection=new Set();
let lib,notice,debounce,inflight,syncing,autoTimer,idleTimer,locked=false;
const changes=new Map();
const nav=[["all","All notes","library"],["prompt","Prompts","prompt"],["note","Notes","note"],["login","Accounts","login"],["favorite","Favorites","star"],["trash","Trash","trash"]];
const live=()=>items.filter(n=>!n.trashed&&n.kind!=="login");
const lower=s=>s.toLocaleLowerCase();
const activeTags=()=>[...new Set(live().flatMap(n=>n.tags))].sort((a,b)=>a.localeCompare(b));
const matches=(n,v)=>v==="trash"?n.trashed:!n.trashed&&(v===n.kind||(n.kind!=="login"&&
  (v==="all"||(v==="favorite"&&n.favorite)||(v==="tag"&&n.tags.includes(tag)))));
function escapeTerm(s){return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}
function list(){
  const q=$("search").value.trim();
  // Scan original strings. Never keep a second lowercase copy of the library.
  const words=q?q.split(/\s+/).map(t=>new RegExp(escapeTerm(t),"i")):null;
  return items.filter(n=>matches(n,view)&&(!words||words.every(w=>
      w.test(n.title)||(n.kind==="login"?w.test(n.username)||w.test(n.url):
      n.tags.some(t=>w.test(t))||w.test(n.body)))))
    .sort((a,b)=>mode==="recent"?b.updated-a.updated:mode==="oldest"?a.updated-b.updated:a.title.localeCompare(b.title));
}
function toast(msg,error=false){
  clearTimeout(notice);
  $("toast").textContent=msg;
  $("toast").className=error?"error":"";
  $("toast").hidden=false;
  notice=setTimeout(()=>$("toast").hidden=true,error?7000:2200);
}
function status(s,bad=false){
  if($("status").textContent===s)return;
  $("status").replaceChildren(...(s==="Saved"?[icon("check"),"Saved"]:[s]));
  $("status").className=bad?"error":"";
}
async function flush(){
  clearTimeout(debounce);
  if(inflight)return inflight;
  if(!changes.size)return true;

  inflight=(async()=>{
    try{
      while(changes.size){
        const batch=new Map(changes);
        changes.clear();
        try{await lib.write(batch)}
        catch(e){for(const [id,n] of batch)if(!changes.has(id))changes.set(id,n);throw e}
      }
      status("Saved");scheduleSync();return true;
    } catch(e){status("Unsaved",true);toast("Save failed. Keep this tab open. "+e.message,true);return false}
    finally{inflight=null}
  })();
  return inflight;
}
function change(immediate=false,n=current,remove=false){
  if(!n)return;
  delete n.sample;

  changes.set(n.id,remove?null:n);
  status("Saving…");
  clearTimeout(debounce);
  if(immediate)flush();else debounce=setTimeout(flush,200);
}
function dot(t){
  let v=0;for(const c of t)v=(v*31+c.codePointAt(0))%997;
  return el("span","dot c"+(v%6));
}
function navigate(v,t=""){
  closeRail();document.body.classList.remove("reading");
  view=v;tag=t;$("search").value="";multi=false;selection.clear();
  current=list()[0]||null;
  render();$("rows").scrollTop=0;
}
function sidebar(){
  $("nav").replaceChildren();
  for(const [key,text,glyph] of nav){
    const btn=action(text,()=>navigate(key),glyph,view===key?"active":"");
    btn.append(el("small","",items.filter(n=>matches(n,key)).length));
    $("nav").append(btn);
  }
  $("tagList").replaceChildren();
  for(const t of activeTags()){
    const b=action(t,()=>navigate("tag",t),null,view==="tag"&&tag===t?"active":"");
    b.prepend(dot(t));b.title=t;
    $("tagList").append(b);
  }
  $("search").placeholder=view==="login"?"Search accounts":"Search notes";
  $("new").lastChild.textContent=view==="login"?"New account":view==="prompt"?"New prompt":"New note";
  $("category").textContent=view==="tag"?tag:nav.find(n=>n[0]===view)[1];
}
function stamp(ms){
  const date=new Date(ms);
  return date.toDateString()===new Date().toDateString()?"Today":date.toLocaleDateString("en",{month:"short",day:"numeric"});
}
const pitch=124;
let visible=[],rangeStart=-1,rangeEnd=-1;
const host=$("rows"),space=$("scrollSpace");
function rows(results){
  visible=results||list();
  $("bulk").hidden=!multi;$("select").hidden=view==="trash"||view==="login";
  $("select").classList.toggle("on",multi);
  $("context").textContent="Copy "+selection.size+" selected";$("context").disabled=!selection.size;
  $("quickNew").hidden=view==="trash";
  $("total").textContent=visible.length+" "+(view==="login"?"account":"item")+(visible.length===1?"":"s");
  space.style.height=(visible.length*pitch)+"px";
  drawWindow(true);
}
function drawWindow(force=false){
  const a=Math.max(0,Math.floor(host.scrollTop/pitch)-2),b=Math.min(visible.length,a+Math.ceil((host.clientHeight||800)/pitch)+5);
  if(!force&&rangeStart===a&&rangeEnd===b)return;
  rangeStart=a;rangeEnd=b;
  const fragment=document.createDocumentFragment();
  for(let i=a;i<b;i++){
    const n=visible[i];
    const btn=el("button","row"+((multi?selection.has(n.id):n===current)?" current":""));
    btn.style.top=i*pitch+"px";
    const top=el("div","row-top");
    top.append(multi?icon(selection.has(n.id)?"select":"box"):icon(n.kind,n.kind+"-icon"),el("strong","",n.title||"Untitled"));
    if(n.favorite)top.append(icon("star","star"));
    const meta=el("div","row-meta");
    if(n.tags.length)meta.append(dot(n.tags[0]),el("span","cut",n.tags[0]));
    if(n.tags.length>1)meta.append(el("span","", "+"+(n.tags.length-1)));
    if(n.kind==="login")meta.append(el("span","cut",n.url||"Account"));
    meta.append(el("time","",stamp(n.updated)));
    btn.append(top,el("div","preview",previewText(n)),meta);
    btn.onclick=()=>{
      current=n;
      if(multi){selection.has(n.id)?selection.delete(n.id):selection.add(n.id);rows()}
      else {document.body.classList.add("reading");drawWindow(true)}
      editor();
    };
    fragment.append(btn);
  }
  if(!visible.length)fragment.append(el("p","noRows",$("search").value?"No matching items":"Nothing here yet"));
  space.replaceChildren(fragment);
}
function previewText(n){return n.kind==="login"?n.username||"Add an email":n.body.slice(0,230).trim()||"Empty "+n.kind}
function refreshEdited(){
  if(mode==="recent"&&visible[0]!==current){
    const i=visible.indexOf(current);if(i>=0)visible.splice(i,1);
    visible.unshift(current);host.scrollTop=0;drawWindow(true);return;
  }
  const row=space.querySelector(".current");
  if(!row||multi){drawWindow(true);return}
  for(const [selector,value] of [["strong",current.title||"Untitled"],[".preview",previewText(current)],["time","Today"]]){
    const field=row.querySelector(selector);
    if(field.textContent!==value)field.textContent=value;
  }
}
host.addEventListener("scroll",()=>drawWindow());
new ResizeObserver(()=>drawWindow()).observe(host);
function fitTitle(){
  $("title").style.height="auto";
  $("title").style.height=$("title").scrollHeight+"px";
}
function variables(body){return [...new Set([...body.matchAll(/\{\{([^{}\n]{1,60})\}\}/g)].map(m=>m[1].trim()).filter(Boolean))]}
let countTimer;
function stats(typing=false){
  clearTimeout(countTimer);
  if(typing && current.body.length>4096){
    countTimer=setTimeout(()=>{if(current&&current.kind!=="login")stats()},150);
    return;
  }
  const size=current.body.trim()?current.body.trim().split(/\s+/).length:0;
  const label=size+(size===1?" word":" words");
  if($("stats").textContent!==label)$("stats").textContent=label;
  $("fill").hidden=current.trashed||!variables(current.body).length;
  $("copy").disabled=!current.body.trim();
}
function tags(){
  const n=current,host=$("tags");host.replaceChildren();
  n.tags.forEach(t=>{
    const b=action(t,()=>{n.tags=n.tags.filter(x=>x!==t);touch();tags()},null,"pill");
    b.prepend(dot(t));b.title="Remove "+t;b.disabled=n.trashed;
    host.append(b);
  });
  if(n.trashed)return;
  const add=action("Add tag",()=>{
    const field=el("input");field.id="tagEntry";field.maxLength=36;field.placeholder="Tag name";
    const opts=el("datalist");opts.id="choices";
    activeTags().forEach(t=>{const o=el("option");o.value=t;opts.append(o)});
    field.setAttribute("list","choices");add.replaceWith(field,opts);field.focus();
    field.onkeydown=e=>{
      if(e.key==="Escape"){e.stopPropagation();field.value="";field.blur()}
      else if(e.key==="Enter"||e.key===","){e.preventDefault();field.blur()}
    };
    field.onblur=()=>{
      const t=field.value.trim().replace(/^#+/,"");
      if(t&&!n.tags.some(k=>lower(k)===lower(t))){
        n.tags.push(activeTags().find(k=>lower(k)===lower(t))||t);
        n.updated=Date.now();change(false,n);sidebar();rows();
      }
      if(current===n)tags();
    };
  },"plus","addTag");
  host.append(add);
}
function editor(){
  for(const k of ["username","password","url"])$(k).value="";
  $("password").type="password";
  $("empty").hidden=!!current;$("editor").hidden=!current;
  if(!current){
    $("start").hidden=view==="trash";
    $("start").textContent=view==="login"?"New account":"New note";
    $("empty").querySelector("h2").textContent=$("search").value?"No results":view==="trash"?"Trash is empty":view==="login"?"Keep your logins together":"No notes here";
    $("empty").querySelector("p").textContent=$("search").value?"Try a shorter search.":view==="login"?"Search your accounts by service or email. Passwords are excluded from AI copies.":"Use New note to start writing.";
    return;
  }
  const n=current;
  const login=n.kind==="login";
  $("tags").hidden=$("body").hidden=login;$("loginPanel").hidden=!login;
  $("title").placeholder=login?"Service name":"Untitled";
  $("kind").replaceChildren(icon(n.kind,n.kind+"-icon"),n.kind==="prompt"?"Prompt":"Note",icon("down"));
  $("title").value=n.title;$("body").value=n.body;$("body").scrollTop=0;
  $("title").readOnly=$("body").readOnly=$("kind").disabled=n.trashed;
  $("favorite").classList.toggle("on",n.favorite);
  $("favorite").hidden=$("copy").hidden=n.trashed;$("restore").hidden=!n.trashed;
  $("body").placeholder=n.kind==="prompt"?"Write a prompt. Use {{topic}} to add a fill-in field.":"Start writing…";
  if(login){
    $("kind").replaceChildren(icon("login","login-icon"),"Account");
    $("kind").disabled=true;
    $("favorite").hidden=$("copy").hidden=$("fill").hidden=true;
    $("stats").textContent="Private account";
    for(const name of ["username","password","url"]){$(name).value=n[name];$(name).readOnly=n.trashed}
    $("generate").hidden=n.trashed;
  }else{tags();stats()}
  fitTitle();
}
function render(){sidebar();rows();editor()}
function touch(full=true){
  current.updated=Date.now();change();
  if(full){rows();sidebar()}else refreshEdited();
  if(current.kind!=="login")stats(!full);
}
function add(kind="note",data={}){
  if(kind==="login"&&lib.info.key)return setup(()=>add("login"),"Protect your accounts");
  if(kind==="login")view="login";
  const n=item(kind,data.title,data.body,view==="tag"?[tag]:[],view==="favorite");
  if(kind==="login")Object.assign(n,{url:"",username:"",password:"",tags:[]});
  if(data.tags)n.tags=[...data.tags];
  items.unshift(n);current=n;multi=false;selection.clear();
  if(!matches(n,view))view="all";
  $("search").value="";mode="recent";render();change(true);
  document.body.classList.add("reading");closeRail();fitTitle();$("rows").scrollTop=0;$("title").focus();$("title").select();
}
function trash(){
  const n=current;n.trashed=!n.trashed;n.updated=Date.now();selection.delete(n.id);
  change(true);current=list()[0]||null;render();
  if(!current)document.body.classList.remove("reading");
  toast(n.trashed?"Moved to Trash":"Note restored");
}
function popup(anchor,options){
  const menu=$("menu");
  if(!menu.hidden&&menu.anchor===anchor){menu.hidden=true;return}
  menu.anchor=anchor;
  menu.replaceChildren();
  for(const [label,glyph,fn,cls] of options){
    menu.append(action(label,()=>{menu.hidden=true;fn()},glyph,cls));
  }
  menu.hidden=false;
  const a=anchor.getBoundingClientRect();
  menu.style.top=Math.min(a.bottom+6,innerHeight-menu.offsetHeight-8)+"px";
  menu.style.left=Math.max(8,Math.min(a.left,innerWidth-menu.offsetWidth-8))+"px";
}
function dialog(title,...nodes){
  $("modal").querySelector("h2").textContent=title;
  $("modalBody").replaceChildren(...nodes);
  if(!$("modal").open)$("modal").showModal();
}
function closeModal(){$("modal").close();$("modalBody").replaceChildren()}
function hint(text){return el("p","hint",text)}
function actions(...buttons){const row=el("div","actions");row.append(...buttons);return row}
async function copy(text,message="Copied · paste into any AI"){
  try{await navigator.clipboard.writeText(text);closeModal();toast(message)}
  catch(e){toast(e.message,true)}
}
function fill(){
  const n=current,fields=new Map(),nodes=[hint("Fill these fields for this copy only. Your template stays unchanged.")];
  for(const key of variables(n.body)){
    const label=el("label","",key);
    const f=el("textarea");f.rows=2;f.placeholder="Enter "+key;f.spellcheck=false;
    fields.set(key,f);label.append(f);nodes.push(label);
  }
  function use(){
    for(const f of fields.values())if(!f.value.trim()){f.focus();return}
    const text=n.body.replace(/\{\{([^{}\n]{1,60})\}\}/g,(all,k)=>fields.get(k.trim())?.value??all);
    copy(text);
  }
  dialog("Fill in prompt",...nodes,actions(action("Cancel",closeModal,null,"plain"),action("Copy filled prompt",use,"copy","primary")));
  fields.values().next().value.focus();
}
function closeRail(){$("rail").classList.remove("open");$("shade").hidden=true}
$("burger").onclick=()=>{$("rail").classList.add("open");$("shade").hidden=false};
$("dismissRail").onclick=$("shade").onclick=closeRail;
$("back").onclick=()=>{document.body.classList.remove("reading");$("password").type="password";rows()};
for(const name of ["username","password","url"]){
  $(name).oninput=()=>{
    if(current?.kind!=="login"||current.trashed)return;
    current[name]=$(name).value;touch(false);
  };
}
$("generate").onclick=()=>{
  function generate(){
    const alphabet="abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!$%+-_=";
    let s="";
    while(s.length<24){
      const i=crypto.getRandomValues(new Uint8Array(1))[0];
      if(i<Math.floor(256/alphabet.length)*alphabet.length)s+=alphabet[i%alphabet.length];
    }
    $("password").value=s;$("password").oninput();closeModal();toast("Generated a 24-character password");
  }
  if($("password").value){
    dialog("Replace this password?",hint("This changes your saved copy only. It does not change your password on the service."),
      actions(action("Cancel",closeModal,null,"plain"),action("Replace",generate,null,"primary")));
  }else generate();
};
$("reveal").onclick=()=>{$("password").type=$("password").type==="password"?"text":"password"};
$("copyUser").onclick=()=>{if($("username").value)copy($("username").value,"Username copied")};
$("copySecret").onclick=()=>{if($("password").value)copy($("password").value,"Copied. Your clipboard may retain this password.")};
function download(name,text,format="text/markdown"){
  const url=URL.createObjectURL(new Blob([text],{type:format}));
  const a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function promptPassword(title,details,create,complete,label="Unlock",extra=null){
  const first=el("input");first.type="password";first.placeholder="Notebook passphrase";
  first.autocomplete=create?"new-password":"current-password";
  const second=first.cloneNode();second.placeholder="Repeat passphrase";
  const error=el("p","warning");
  const btn=action(label,async()=>{
    if(btn.disabled)return;
    if(!first.value){error.textContent="Enter your passphrase.";return}
    if(create&&first.value!==second.value){error.textContent="Passphrases do not match.";return}
    btn.disabled=true;if(extra)extra.disabled=true;error.textContent="Working…";
    const modal=$("modal"),cancel=e=>e.preventDefault();
    modal.addEventListener("cancel",cancel);
    $("closeModal").disabled=true;
    try{await complete(first.value);first.value=second.value=""}
    catch(e){error.textContent=cloudMessage(e)}
    finally{btn.disabled=false;if(extra)extra.disabled=false;modal.removeEventListener("cancel",cancel);$("closeModal").disabled=false}
  },"lock","primary");
  for(const f of [first,second])f.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();if(create&&f===first)second.focus();else btn.click()}};

  dialog(title,hint(details),first,...(create?[second]:[]),error,actions(...(extra?[extra]:[]),btn));
  first.focus();
}
function markCloud(text){$("cloudHint").textContent=text;$("sync").title=text}
function uiState(){
  $("lockLabel").textContent=lib.info.key?"Protect notebook":"Lock notebook";
  markCloud(lib.info.cloud?"Sync pending":"Connect account");
}
function setup(next=()=>{},title="Protect your notebook",connecting=false){
  closeRail();
  saveKit(kit=>promptPassword(title,"All four PDFs verified. Choose a unique passphrase of at least 12 characters to activate kit "+kit.id.slice(0,10).toUpperCase()+". Cancelling now discards this kit.",true,async pass=>{
    if(!await flush())throw Error("Save changes first.");
    await lib.secure(pass,kit);uiState();resetIdle();
    if(connecting){
      for(const field of $("modalBody").querySelectorAll("input")){field.value="";field.disabled=true}
      try{await next()}catch(e){closeModal();markCloud("Connect account");toast(cloudMessage(e),true)}
    }else{closeModal();await next()}
  },"Protect"));
}
async function lockNow(){
  if(locked||!lib?.info)return;
  if(lib.info.key){setup();return}
  if(!await flush())return;
  locked=true;document.body.inert=true;document.body.hidden=true;
  location.reload();
}
const idlePreference="ai-notebook.autoLock5m";
let autoLock=false;
try{autoLock=localStorage.getItem(idlePreference)==="on"}catch{}
function toggleAutoLock(){
  try{localStorage.setItem(idlePreference,autoLock?"off":"on")}
  catch{toast("Could not save the auto-lock setting.",true);return}
  autoLock=!autoLock;
  resetIdle();closeModal();
  toast(autoLock?"Auto-lock enabled after five idle minutes.":"Auto-lock off. Lock manually before stepping away.");
}
function resetIdle(){
  clearTimeout(idleTimer);
  if(!autoLock)return;
  if(!locked&&lib?.info&&!lib.info.key)idleTimer=setTimeout(lockNow,300000);
}
for(const evt of ["keydown","pointerdown","wheel","input"])document.addEventListener(evt,resetIdle,{passive:true});
$("lock").onclick=lockNow;
function native(op,ids){
  closeModal();
  if(op==="export"){
    const entries=ids.map(id=>items.find(n=>n.id===id&&n.kind!=="login"&&!n.trashed)).filter(Boolean);
    if(!entries.length)return;
    const name=entries.length>1?"AI context":entries[0].title;
    download((name.replace(/[^\p{L}\p{N} _-]/gu,"").slice(0,90)||"Note")+".md",entries.map(markdown).join("\n\n---\n\n"));
  }else if(op==="import"||op==="restore"){
    const f=$("file");f.value="";f.accept=op==="restore"?".ainbweb,.txt":".md,.markdown,.txt";
    f.onchange=async()=>{
      const file=f.files[0];if(!file)return;
      try{
        if(op==="import"&&!/\.ainbweb\.txt$/i.test(file.name)){
          if(file.size>220000||!/[.](md|markdown|txt)$/i.test(file.name))throw Error("Select a text or Markdown file under 220 KB.");
          add("note",{title:file.name.replace(/\.[^.]+$/,""),body:await file.text()});
        }else{
          if(file.size>128*1024*1024)throw Error("Backup exceeds 128 MiB.");
          const bundle=JSON.parse(await file.text());
          if(bundle.info?.kit&&typeof bundle.info.kit.id!=="string")throw Error("Invalid backup kit.");
          const merge=async(pass,fromKit=false)=>{
            if(!await flush())throw Error("Save changes first.");
            const added=await lib.restore(bundle,pass,items,fromKit);
            items.push(...added);closeModal();navigate("all");scheduleSync();
            toast(added.length+" entries restored");
          };
          const restore=()=>promptPassword("Restore backup","Enter the backup passphrase. Entries will be merged, keeping both versions of conflicts.",false,merge,"Restore",
            bundle.info?.kit?action("Use recovery kit",()=>useKit(bundle.info.kit,restore,phrase=>merge(phrase,true)),null,"plain"):null);
          if(lib.info.key)setup(restore);else restore();
        }
      }catch(e){toast(e instanceof SyntaxError?"Choose an encrypted .ainbweb backup.":e.message,true)}
    };f.click();
  }
}
async function backup(){
  if(lib.info.key)return setup(backup);
  if(!await flush())return;
  try{
    const bundle=await lib.backup();
    download("ai-notebook-"+new Date().toISOString().slice(0,10)+".ainbweb",JSON.stringify(bundle),"application/octet-stream");
    closeModal();toast("Backup created · keep your passphrase safe");
  }catch{toast("Backup failed. Check device storage.",true)}
}
// Offer the OS a sealed, portable snapshot. No provider sign-in, account token or
// unencrypted entry is involved. Prepare first so each picker has a fresh gesture.
async function driveBackup(){
  if(lib.info.key)return setup(driveBackup);
  if(!await flush())return;
  try{
    const data=JSON.stringify(await lib.backup());
    const name="ai-notebook-"+new Date().toISOString().slice(0,19).replaceAll(":","-")+".ainbweb";
    const file=new File([data],name,{type:"application/octet-stream"});
    if(file.size>128*1024*1024)throw Error("This backup exceeds the 128 MiB restore limit.");
    // Some share sheets reject unknown file extensions. The text still contains only
    // the wrapped key and encrypted records and is parsed identically on restore.
    const portable=new File([file],name+".txt",{type:"text/plain"});
    const status=hint("Choose Google Drive or Proton Drive in your device’s share sheet or file picker. If neither appears, download the file and upload it in the Drive app.");
    status.setAttribute("role","status");
    const options=[];
    function choice(label,iconName,run,success){
      const button=action(label,async()=>{
        if(button.disabled)return;
        button.disabled=true;
        try{await run();status.textContent=success}
        catch(e){status.textContent=e.name==="AbortError"?"Canceled. Choose another destination.":"Could not save there. Try Download file instead."}
        finally{button.disabled=false}
      },iconName,"command");
      options.push(button);
    }
    if(navigator.share&&navigator.canShare?.({files:[portable]})){
      choice("Share encrypted file","upload",()=>navigator.share({files:[portable]}),
        "Check your chosen app for the encrypted .ainbweb.txt file.");
    }
    if(window.showSaveFilePicker){
      choice("Save to a folder","download",async()=>{
        const handle=await window.showSaveFilePicker({suggestedName:name});
        const writer=await handle.createWritable();
        await writer.write(file);
        await writer.close();
      },"File saved. Check your Drive app for upload status.");
    }
    choice("Download file","download",()=>download(name,data,"application/octet-stream"),
      "Check Downloads, then upload the file to your preferred Drive.");
    dialog("Encrypted Drive backup",hint("One-time copy including Accounts and Trash. Keep the notebook passphrase separately. This does not change automatic sync."),
      status,...options,hint("To open it elsewhere, choose Settings & backup → Restore encrypted backup on that device."),
      action("Done",closeModal,null,"plain"));
  }catch(e){toast(e.message||"Could not prepare the encrypted backup.",true)}
}
function createRecovery(){
  closeRail();
  promptPassword("Create a recovery code","Confirm your current notebook passphrase. This code works only in this browser profile on this site. It replaces any previous code here.",false,async pass=>{
    const code=await lib.createRecovery(pass);
    const display=el("pre","recovery-code",code);
    dialog("Store your recovery code",hint("Save this code separately in your password manager. Anyone with the code and this browser profile can unlock the notebook. This is the only time it will be shown."),
      display,actions(action("Download code",()=>download("ai-notebook-recovery.txt",code+"\n","text/plain"),"download","plain"),
      action("Done",closeModal,null,"primary")));
  },"Create code");
}
function selectPDFs(label,all,process,error){
  const button=action(label,()=>{
    const input=el("input");input.type="file";input.multiple=true;input.accept=".pdf,application/pdf";
    input.onchange=async()=>{
      if(!button.isConnected||!input.files.length)return;
      button.disabled=true;error.textContent="Checking files locally…";
      try{await process([...input.files]);error.textContent=""}
      catch(e){error.textContent=e.message}
      finally{button.disabled=false}
    };
    input.click();
  },all?"back":"lock","primary");
  return button;
}
function saveKit(next){
  const kit=makeKit(),id=kit.id.slice(0,10).toUpperCase();
  const status=el("p","warning");status.setAttribute("role","status");
  const grid=el("div","kit-grid");
  kit.sheets.forEach((sheet,i)=>{
    const button=action("Save PDF "+(i+1),()=>{
      download("AI-Notebook-"+id+"-"+(i+1)+".pdf",sheet,"application/pdf");
      button.classList.add("requested");
    },"download","command");
    grid.append(button);
  });
  const verify=selectPDFs("Verify all 4 PDFs",true,async files=>{
    const phrase=await readSheets(files,kit.id,true);
    if(phrase!==kit.phrase)throw Error("Choose the four original files.");
    if(verify.isConnected)next({id:kit.id,phrase});
  },status);
  dialog("Save your recovery kit",
    el("p","kit-warning","IF YOU FORGET YOUR PASSWORD, YOU CANNOT RECOVER YOUR NOTEBOOK WITHOUT THESE CODES."),
    hint("Save all four PDFs. The first three hold 24 random words. The fourth replaces any one missing sheet. Anyone with three and your notebook data can read everything."),
    el("strong","kit-id","KIT "+id),grid,
    hint("Select all four saved files together to verify them locally. Nothing is uploaded. Finish setting your passphrase, then store the PDFs separately and back up your data."),
    status,actions(action("Cancel",closeModal,null,"plain"),verify));
}
function addKit(){
  saveKit(kit=>promptPassword("Activate recovery kit","Confirm your current notebook passphrase. Keep these sheets only after activation succeeds. Older backups will still need their original password.",false,async pass=>{
    const p=lib.info.cloud?session(await loadSDK()):null;
    await lib.enableKit(pass,kit,p);settings();toast("Kit active. Make a new encrypted backup.");
  },"Activate kit"));
}
function useKit(kit,back,complete){
  const status=el("p","warning");status.setAttribute("role","status");
  const fields=Array.from({length:4},(_,i)=>{
    const f=el("input");f.type="password";f.autocomplete="off";f.spellcheck=false;
    f.placeholder="Sheet "+(i+1)+" · 8 words";f.setAttribute("aria-label",f.placeholder);return f;
  });
  const check=async phrase=>{
    if(!status.isConnected||submit.disabled)return;
    submit.disabled=files.disabled=cancel.disabled=true;
    const modal=$("modal"),prevent=e=>e.preventDefault();
    modal.addEventListener("cancel",prevent);$("closeModal").disabled=true;
    try{await complete(phrase)}
    finally{
      modal.removeEventListener("cancel",prevent);$("closeModal").disabled=false;
      submit.disabled=files.disabled=cancel.disabled=false;
    }
  };
  const files=selectPDFs("Select PDFs",false,async selected=>check(await readSheets(selected,kit.id)),status);
  const cancel=action("Back",back,null,"plain");
  const submit=action("Use words",async()=>{
    try{status.textContent="Checking…";await check(combine(fields.map(f=>f.value)))}
    catch(e){status.textContent=e.message}
  },null,"plain");
  const manual=el("details","kit-manual");manual.append(el("summary",null,"Enter printed words instead"),...fields,submit);
  dialog("Use recovery kit",el("strong","kit-id","KIT "+kit.id.slice(0,10).toUpperCase()),
    hint("Choose any three original PDFs together. Or enter eight words in order for each of three numbered sheets. Leave the missing one blank. Files stay on this device."),
    manual,status,actions(cancel,files));
}
function recoveryHelp(back,finish){
  const status=hint("Your notebook is still locked. Keep your local data. Don’t clear site storage or close another unlocked copy.");
  const save=action("Download locked backup",async()=>{
    try{
      const bundle=await lib.backup();
      download("ai-notebook-locked-"+Date.now()+".ainbweb",JSON.stringify(bundle),"application/octet-stream");
      status.textContent="Check Downloads. This copy requires its original passphrase or a matching kit.";
    }catch{status.textContent="Could not save a backup. Keep this browser profile intact."}
  },"download","command");
  const controls=[action("Back to unlock",back,null,"plain")];
  if(lib.info.recovery){
    const use=action("Use recovery code",()=>{
      promptPassword("Use recovery code","Enter the code created for this notebook in this browser profile.",false,async code=>{
        const reset=await lib.recover(code);
        promptPassword("Choose a new passphrase","Use at least 12 characters. This resets this browser and future backups only. Other devices, Puter pairing and old backups keep their original passphrase. The recovery code will be consumed.",true,async pass=>{
          items=await reset(pass);finish();toast("Passphrase changed. Check recovery options in Settings.");
        },"Reset and unlock",action("Cancel",back,null,"plain"));
      },"Continue",action("Cancel",back,null,"plain"));
      const input=$("modalBody").querySelector("input");
      input.placeholder="Recovery code";input.autocomplete="off";
    },"lock","primary");
    controls.push(use);
  }
  dialog("Recover access",
    ...(lib.info.kit?[action("Use recovery kit",()=>useKit(lib.info.kit,()=>recoveryHelp(back,finish),async phrase=>{
      const reset=await lib.recoverKit(phrase);
      promptPassword("Choose a new passphrase","Choose at least 12 characters within two minutes. This resets this browser only. Your kit remains valid. Older backups and other devices keep their existing passwords. Any single-use code will expire.",true,async pass=>{
        items=await reset(pass);finish();toast("Passphrase changed. Save a fresh backup.");
      },"Reset and unlock",action("Cancel",back,null,"plain"));
    }),"lock","primary")]:[]),status,
    hint(lib.info.recovery?"You can reset this browser’s passphrase with your one-time recovery code.":lib.info.kit?"Use any three PDFs from kit "+lib.info.kit.id.slice(0,10).toUpperCase()+".":"No recovery code was set up here. A new kit cannot unlock an already locked notebook."),
    hint("Check your password manager for this site and any former address. Check Caps Lock, keyboard layout and extra spaces."),
    hint("If another device is still unlocked, use Settings & backup → Save with a different passphrase if available. Otherwise keep it open and save accessible content securely."),
    hint("Without a valid key or accessible copy, encrypted entries cannot be recovered. To start separately, use a different browser profile."),save,actions(...controls));
}
function rescueBackup(){
  promptPassword("Save with a different passphrase","Create an independent encrypted backup of all entries, including Accounts and Trash. Choose at least 12 characters. This does not change the notebook or sync passphrase.",true,async pass=>{
    if(!await flush())throw Error("Save changes first.");
    const bundle=await lib.rescue(pass);
    download("ai-notebook-rescue-"+Date.now()+".ainbweb",JSON.stringify(bundle),"application/octet-stream");
    closeModal();toast("Check Downloads. Test the backup in a separate browser profile.");
  },"Save backup");
}
function settings(){
  closeRail();
  dialog("Settings & backup",
    hint(lib.info.key?"Local mode. Anyone with access to this browser profile can read these notes. Protect your notebook before adding credentials.":autoLock?"Auto-lock is on for this browser. The notebook locks after five idle minutes.":"Auto-lock is off. This tab stays unlocked while idle. Lock it before stepping away."),
    action(lib.info.key?"Set notebook passphrase":"Lock notebook",()=>{closeModal();lockNow()},"lock","command"),
    ...(!lib.info.key?[action(autoLock?"Disable auto-lock":"Enable 5-minute auto-lock",toggleAutoLock,"lock","command")]:[]),
    action("Back up to Google Drive or Proton Drive",driveBackup,"cloud","command"),
    ...(!lib.info.key?[
      lib.info.kit?hint("Recovery kit "+lib.info.kit.id.slice(0,10).toUpperCase()+" active. Keep at least three sheets and a separate encrypted backup."):action("Create 24-word recovery kit",addKit,"lock","command"),
      ...(!lib.info.kit||lib.info.recovery?[action(lib.info.recovery?"Replace recovery code":"Create recovery code",createRecovery,"lock","command")]:[]),
      action("Save with a different passphrase",rescueBackup,"download","command")
    ]:[]),
    action("Download encrypted backup",backup,"download","command"),
    action("Restore encrypted backup",()=>native("restore"),"back","command"),
    action("Import text or Markdown",()=>native("import"),"upload","command"),
    hint("Alt + N new note  ·  Alt + P new prompt  ·  Alt + C copy  ·  Alt + L lock  ·  Ctrl + K search"),
    hint("The checkbox above the list combines selected notes. AI copies and Markdown exports are plain text. Never paste secrets into notes. This app has not been independently audited."),
    action("Install AI Notebook",async()=>{
      const info=await installApp();
      dialog("Install AI Notebook",hint(info),action("Done",closeModal,null,"plain"));
    },"download","command"),
    action("Privacy, source & benchmarks",()=>window.open("https://github.com/981228f/ai-notebook-web","_blank","noopener,noreferrer"),"arrow","command"));
}
function scheduleSync(){
  clearTimeout(autoTimer);
  if(lib.info.cloud&&!locked){
    markCloud("Changes pending");
    autoTimer=setTimeout(()=>sync(false),6000);
  }
}
// Pause editing only during an explicit download. Background saves never replace the editor.
async function sync(download=true,manual=false){
  if(!lib.info.cloud||locked)return;
  if(syncing){
    if(!download){scheduleSync();return}
    if(manual){
      markCloud("Sync queued…");
      await syncing.catch(()=>{});
      if(!locked)return sync(true,true);
    }
    return;
  }
  if(!navigator.onLine){markCloud("Offline · saved locally");if(manual)toast("Offline. Your notebook will sync when you reconnect.");return}
  if(download&&($("modal").open||changes.size||inflight)&&!manual)return;
  if(download&&!(await flush()))return;
  clearTimeout(autoTimer);autoTimer=null;
  const start=Date.now();
  if(download){for(const id of ["rail","library","editor","empty"])$(id).inert=true}
  markCloud("Syncing…");
  const work=(async()=>{
    const p=session(await loadSDK(markCloud),markCloud);
    const delta=await lib.sync(p,download);
    if(delta){
      const id=current?.id;
      items=items.filter(n=>!delta.removed.has(n.id)).concat(delta.received);
      current=list().find(n=>n.id===id)||list()[0]||null;
      selection.clear();multi=false;render();
    }
    markCloud(download?"Synced just now":(autoTimer?"Changes pending":"Changes uploaded"));
    if(manual)toast("Sync complete");
  })();
  syncing=work;
  try{await work}
  catch(e){
    markCloud("Retry sync");
    if(manual)toast(cloudMessage(e),true);
  }finally{
    syncing=null;
    if(download)for(const id of ["rail","library","editor","empty"])$(id).inert=false;
    if(changes.size)flush();
    if(Date.now()-start>15000)resetIdle();
  }
}
async function connect(){
  closeRail();
  if(!await flush())return;
  const message=hint(lib.info.cloud?
    "Connected as "+lib.info.cloud.username+". Changes upload after editing. Sync now to fetch other devices.":
    "Sign in once with your Puter account. Then use a separate notebook passphrase to encrypt your entries.");
  const warning=hint("Puter stores encrypted entries and sees account and transfer metadata. Usage limits and verification may apply. Sync includes accounts and Trash.");
  const progress=el("p","hint");
  progress.setAttribute("role","status");
  const active=()=>progress.isConnected&&$("modal").open;
  const report=text=>{
    if(active())progress.textContent=text;
    else if($("modal").open&&$("modalBody").querySelector(".warning"))
      $("modalBody").querySelector(".warning").textContent=text;
    else markCloud(text);
  };
  let sdk;
  function ready(){
    const signed=sdk?.auth.isSignedIn();
    signout.hidden=!signed;
    go.lastChild.textContent=!sdk?"Retry connection":!signed?"Sign in with Puter":lib.info.cloud?"Sync now":"Connect notebook";
    go.disabled=false;signout.disabled=false;
  }
  async function prepare(){
    go.disabled=true;
    report("Loading the sign-in window…");
    try{sdk=await loadSDK(report);report("")}
    catch(e){report(cloudMessage(e))}
    finally{ready()}
  }
  const go=action("Loading…",async()=>{
    if(go.disabled)return;
    if(!sdk)return prepare();
    go.disabled=signout.disabled=true;
    try{
      if(!sdk.auth.isSignedIn()){
        report("Finish signing in using the Puter window. This page will continue automatically.");
        go.lastChild.textContent="Signing in…";
        await sdk.auth.signIn({attempt_temp_user_creation:false});
      }
      if(!active())return;
      if(lib.info.cloud){closeModal();return await sync(true,true)}
      go.lastChild.textContent="Connecting…";
      report("Checking your notebook…");
      const p=session(sdk,report);
      const user=await identify(p);
      const h=await remoteHeader(p.kv);
      if(!active())return;
      if(h&&lib.info.wrapped!==h.wrapped){
        const join=async(pass,phrase)=>{

          items=await lib.join(p,user,h,pass,items,phrase);
          closeModal();uiState();navigate("all");resetIdle();await sync(true,true);
        };
        const openCloud=()=>promptPassword("Open cloud notebook","Signed in as "+user.username+". Enter your existing notebook passphrase. Your non-sample entries here will also be added to this account.",false,join,"Unlock & merge",
          h.kit?action("Use recovery kit",()=>useKit(h.kit,openCloud,async phrase=>{
            promptPassword("Choose a new passphrase","Set a passphrase for this device. Other devices keep their passwords. Your local entries will be merged with this Puter notebook.",true,pass=>join(pass,phrase),"Unlock & merge",action("Back",openCloud,null,"plain"));
          }),null,"plain"):null);
        openCloud();
        return;
      }
      const link=async()=>{
        report("Connecting…");
        await lib.linkNew(p,user);
        closeModal();uiState();await sync(true,true);
      };
      if(lib.info.key)setup(link,"Encrypt & sync with "+user.username,true);
      else{
        const cancel=action("Cancel",closeModal,null,"plain");
        const confirm=action("Enable sync",async()=>{
          const modal=$("modal"),prevent=e=>e.preventDefault();
          modal.addEventListener("cancel",prevent);
          confirm.disabled=cancel.disabled=$("closeModal").disabled=true;
          try{await link()}catch(e){report(cloudMessage(e))}
          finally{
            confirm.disabled=cancel.disabled=$("closeModal").disabled=false;
            modal.removeEventListener("cancel",prevent);
          }
        },"cloud","primary");
        progress.textContent="";
        dialog("Sync with "+user.username+"?",hint("Upload the encrypted notebook, including saved accounts and Trash, to this Puter account."),
          progress,actions(cancel,confirm));
      }
    }catch(e){
      if(active())report(cloudMessage(e));
    }finally{ready()}
  },"cloud","primary");
  go.disabled=true;
  const signout=action("Sign out",async()=>{
    await sdk.auth.signOut();closeModal();markCloud("Sign in to sync");if(!lib.info.key)lockNow();
  },null,"plain");
  signout.hidden=true;
  dialog("Cloud sync",message,warning,progress,actions(signout,go),
    hint("Prefer a one-time copy instead of connecting an account?"),
    action("Back up to Google Drive or Proton Drive",driveBackup,"download","command"));
  await prepare();
}
$("sync").onclick=connect;
function options(){
  const n=current;
  if(!n)return;
  if(n.trashed){
    popup($("more"),[["Restore", "back", trash],["Delete forever","trash",()=>{
      dialog("Delete forever?",hint("This permanently deletes “"+(n.title||"Untitled")+"” from this notebook."),
        actions(action("Cancel",closeModal,null,"plain"),action("Delete",()=>{
          items=items.filter(x=>x!==n);closeModal();change(true,n,true);current=list()[0]||null;render();
        },"trash","danger plain")));
    },"danger"]]);
    return;
  }
  if(n.kind==="login")return popup($("more"),[["Move to Trash","trash",trash,"danger"]]);
  popup($("more"),[
    ["Copy with title","copy",()=>copy(markdown(n))],
    ["Export Markdown","download",()=>native("export",[n.id])],
    ["Duplicate","note",()=>add(n.kind,{title:(n.title||"Untitled")+" (copy)",body:n.body,tags:n.tags})],
    ["Move to Trash","trash",trash,"danger"]]);
}
function markdown(n){if(n.kind==="login")throw Error("Private entry");return "# "+(n.title||"Untitled")+"\n\n"+n.body}
function toggleSelection(){multi=!multi;selection.clear();rows()}
function contextDialog(){
  const entries=[...selection].map(id=>items.find(n=>n.id===id&&n.kind!=="login"&&!n.trashed)).filter(Boolean);
  if(!entries.length)return;
  const text=entries.map(markdown).join("\n\n---\n\n");
  const preview=el("textarea");preview.rows=10;preview.value=text;preview.readOnly=true;
  dialog("Copy for AI",hint(entries.length+" selected · Review this text before you share it."),preview,
    actions(action("Export .md",()=>native("export",entries.map(n=>n.id)),"download","plain"),
      action("Copy all",async()=>{await copy(text);toggleSelection()},"copy","primary")));
}
$("start").onclick=$("quickNew").onclick=$("new").onclick=()=>add(view==="login"?"login":view==="prompt"?"prompt":"note");
$("newMenu").onclick=()=>popup($("newMenu"),[
  ["New prompt","prompt",()=>add("prompt")],["New note","note",()=>add()],
  ["New account","login",()=>add("login")],
  ["Import .md or .txt","upload",()=>native("import")]]);
$("sort").onclick=()=>popup($("sort"),[["Recently edited","recent"],["Oldest first","oldest"],["Title A–Z","title"]]
  .map(([k,v])=>[k,v===mode?"check":null,()=>{mode=v;rows();$("rows").scrollTop=0}]));
$("kind").onclick=()=>popup($("kind"),[["Note","note"],["Prompt","prompt"]].map(([text,k])=>[text,k,()=>{
  current.kind=k;if(!matches(current,view))view="all";touch();editor();
}]));
$("search").oninput=()=>{host.scrollTop=0;const results=list();current=results[0]||null;rows(results);editor()};
$("title").oninput=()=>{current.title=$("title").value.replace(/[\r\n]/g," ");fitTitle();touch(false)};
$("title").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();$("body").focus()}};
$("body").oninput=()=>{current.body=$("body").value;touch(false)};
$("favorite").onclick=()=>{
  current.favorite=!current.favorite;
  if(view==="favorite"&&!current.favorite)view="all";
  $("favorite").classList.toggle("on",current.favorite);touch();
};
$("select").onclick=$("cancelSelect").onclick=toggleSelection;
$("copy").onclick=()=>copy(current.body);
$("context").onclick=contextDialog;
$("fill").onclick=fill;
$("restore").onclick=trash;
$("more").onclick=options;

$("settings").onclick=settings;
$("closeModal").onclick=closeModal;
$("modal").addEventListener("close",()=>{if(!$("modal").open)$("modalBody").replaceChildren()});
document.addEventListener("pointerdown",e=>{
  const m=$("menu");if(!m.contains(e.target)&&!m.anchor?.contains(e.target))m.hidden=true;
});
document.addEventListener("keydown",e=>{
  if($("modal").open||locked||!lib?.info||$("editor").inert)return;
  const k=e.key.toLowerCase();
  if(k==="escape"){
    if(!$("menu").hidden)$("menu").hidden=true;
    else if(multi)toggleSelection();
    else if($("search").value){$("search").value="";$("search").oninput()}
    return;
  }
  if(e.altKey&&!e.ctrlKey&&!e.metaKey&&["n","p","c","l"].includes(k)){
    e.preventDefault();
    if(k==="l")lockNow();
    if(k==="c"&&current&&current.kind!=="login"&&!current.trashed)copy(current.body);
    if(k==="n"||k==="p")add(k==="p"?"prompt":"note");return;
  }
  if(!e.ctrlKey&&!e.metaKey)return;
  if(k==="k"){$("search").focus();$("search").select()}
  else if(k==="s")flush();
  else return;
  e.preventDefault();
});
window.addEventListener("resize",()=>{if(current)fitTitle();$("menu").hidden=true});
async function init(){
  try{
    $("rail").inert=$("library").inert=true;
    if(self!==top)throw Error("Open this notebook in its own tab.");
    if(!window.isSecureContext||!crypto.subtle)throw Error("Use HTTPS or localhost.");
    if(navigator.locks){
      let resolve;
      const ready=new Promise(ok=>resolve=ok);
      navigator.locks.request("ainb-writer-v1",{ifAvailable:true},lock=>{
        resolve(!!lock);if(lock)return new Promise(()=>{});
      }).catch(()=>resolve(false));
      if(!await ready)throw Error("This notebook is open in another tab. Close it, then reload.");
    }
    lib=await Library.open();
    const show=()=>{
      locked=false;$("rail").inert=$("library").inert=false;status("Saved");navigate("all");uiState();resetIdle();
      if(lib.info.cloud)sync();
    };
    if(!lib.info){
      items=starters();await lib.start(items);show();
    }else if(lib.info.key){
      items=await lib.read();show();
    }else{
      locked=true;
      $("empty").querySelector("h2").textContent="Notebook locked";
      $("closeModal").hidden=true;
      $("modal").oncancel=e=>e.preventDefault();
      const finish=()=>{
        $("closeModal").hidden=false;$("modal").oncancel=null;closeModal();show();
      };
      const ask=()=>promptPassword("Unlock AI Notebook","Enter your notebook passphrase. This is separate from your Puter login. "+(autoLock?"Locks after five idle minutes.":"Auto-lock is off. Lock manually before stepping away."),false,async pass=>{
        items=await lib.read(pass);finish();
      },"Unlock",action("Forgot your password?",()=>recoveryHelp(ask,finish),null,"plain"));
      ask();
    }
  }catch(e){
    $("rail").inert=$("library").inert=true;locked=true;
    $("empty").querySelector("h2").textContent="Unable to open notebook";
    $("empty").querySelector("p").textContent=e.message;
    document.body.classList.add("reading");
  }
}
window.addEventListener("beforeunload",e=>{
  if(changes.size||inflight){flush();e.preventDefault();e.returnValue=""}
});
document.addEventListener("visibilitychange",()=>{
  if(!lib||locked)return;
  if(document.hidden){$("password").type="password";flush()}
});
window.addEventListener("online",()=>{if(lib?.info&&!locked)sync()});
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
init();
