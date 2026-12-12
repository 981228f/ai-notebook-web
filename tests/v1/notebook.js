// Archived v1 UI hot path. Removed native bridge, example content, menus and persistence.
"use strict";
const $ = id => document.getElementById(id);
const shapes = {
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
function uid(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("")}
function item(kind,title="",body="",tags=[],favorite=false){
  return {id:uid(),kind,title,body,tags,favorite,trashed:false,updated:Date.now()};
}
let items=[],current=null,view="all",tag="",mode="recent",multi=false,selection=new Set();
let edit=0,saved=0,inflight,debounce,notice;
const nav=[["all","All notes","library"],["prompt","Prompts","prompt"],["note","Notes","note"],["favorite","Favorites","star"],["trash","Trash","trash"]];
const live=()=>items.filter(n=>!n.trashed);
const lower=s=>s.toLocaleLowerCase();
const activeTags=()=>[...new Set(live().flatMap(n=>n.tags))].sort((a,b)=>a.localeCompare(b));
const matches=(n,v)=>v==="trash"?n.trashed:!n.trashed&&(v==="all"||v===n.kind||(v==="favorite"&&n.favorite)||(v==="tag"&&n.tags.includes(tag)));
function list(){
  const words=lower($("search").value.trim()).split(/\s+/);
  return items.filter(n=>matches(n,view)&&words.every(w=>lower([n.title,n.body,...n.tags].join(" ")).includes(w)))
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
  $("status").replaceChildren(...(s==="Saved"?[icon("check"),"Saved"]:[s]));
  $("status").className=bad?"error":"";
}
function change(){}
function dot(t){
  let v=0;for(const c of t)v=(v*31+c.codePointAt(0))%997;
  return el("span","dot c"+(v%6));
}
function navigate(v,t=""){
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
  $("category").textContent=view==="tag"?tag:nav.find(n=>n[0]===view)[1];
}
function stamp(ms){
  const date=new Date(ms);
  return date.toDateString()===new Date().toDateString()?"Today":date.toLocaleDateString("en",{month:"short",day:"numeric"});
}
function rows(){
  const host=$("rows"),notes=list();
  const y=host.scrollTop;
  host.replaceChildren();
  $("bulk").hidden=!multi;
  $("select").hidden=view==="trash";
  $("select").classList.toggle("on",multi);
  $("context").textContent="Copy "+selection.size+" selected";
  $("context").disabled=!selection.size;
  for(const n of notes){
    const b=el("button","row"+((multi?selection.has(n.id):n===current)?" current":""));
    const top=el("div","row-top");
    top.append(multi?icon(selection.has(n.id)?"select":"box"):icon(n.kind,n.kind+"-icon"),el("strong","",n.title||"Untitled"));
    if(n.favorite) top.append(icon("star","star"));
    const meta=el("div","row-meta");
    if(n.tags.length)meta.append(dot(n.tags[0]),el("span","cut",n.tags[0]));
    if(n.tags.length>1)meta.append(el("span","", "+"+(n.tags.length-1)));
    meta.append(el("time","",stamp(n.updated)));
    b.append(top,el("div","preview",n.body.trim().slice(0,230)||"Empty "+n.kind),meta);
    b.onclick=()=>{
      current=n;
      if(multi)selection.has(n.id)?selection.delete(n.id):selection.add(n.id);
      rows();editor();
    };
    host.append(b);
  }
  if(!notes.length)host.append(el("p","noRows",$("search").value?"No matching notes":"Nothing here yet"));
  host.scrollTop=y;
}
function fitTitle(){
  $("title").style.height="auto";
  $("title").style.height=$("title").scrollHeight+"px";
}
function variables(body){return [...new Set([...body.matchAll(/\{\{([^{}\n]{1,60})\}\}/g)].map(m=>m[1].trim()).filter(Boolean))]}
function stats(){
  const size=current.body.trim()?current.body.trim().split(/\s+/).length:0;
  $("stats").textContent=size+(size===1?" word":" words");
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
        n.updated=Date.now();change();sidebar();rows();
      }
      if(current===n)tags();
    };
  },"plus","addTag");
  host.append(add);
}
function editor(){
  $("empty").hidden=!!current;$("editor").hidden=!current;
  if(!current){
    $("empty").querySelector("h2").textContent=$("search").value?"No results":view==="trash"?"Trash is empty":"No notes here";
    $("empty").querySelector("p").textContent=$("search").value?"Try a shorter search.":"Press Ctrl + N to start a note.";
    return;
  }
  const n=current;
  $("kind").replaceChildren(icon(n.kind,n.kind+"-icon"),n.kind==="prompt"?"Prompt":"Note",icon("down"));
  $("title").value=n.title;$("body").value=n.body;$("body").scrollTop=0;
  $("title").readOnly=$("body").readOnly=$("kind").disabled=n.trashed;
  $("favorite").classList.toggle("on",n.favorite);
  $("favorite").hidden=$("copy").hidden=n.trashed;$("restore").hidden=!n.trashed;
  $("body").placeholder=n.kind==="prompt"?"Write a prompt. Use {{topic}} to add a fill-in field.":"Start writing…";
  tags();stats();fitTitle();
}
function render(){sidebar();rows();editor()}
function touch(){
  current.updated=Date.now();change();rows();sidebar();stats();
  if(mode==="recent")$("rows").scrollTop=0;
}

$("search").oninput=()=>{current=list()[0]||null;rows();editor();$("rows").scrollTop=0};
$("title").oninput=()=>{current.title=$("title").value.replace(/[\r\n]/g," ");fitTitle();touch()};
$("title").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();$("body").focus()}};
$("body").oninput=()=>{current.body=$("body").value;touch()};
