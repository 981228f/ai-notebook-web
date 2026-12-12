/* Format 1. Encrypt compressed records independently so editing one does not rewrite others. */
const enc = new TextEncoder(), dec = new TextDecoder('utf-8',{fatal:true});
const bytes = n => crypto.getRandomValues(new Uint8Array(n));
export const uid = () => Array.from(bytes(16),x=>x.toString(16).padStart(2,'0')).join('');
export function b64(buf) {
  const a = new Uint8Array(buf);
  let str = '';
  for(let i=0;i<a.length;i+=16384)str+=String.fromCharCode(...a.subarray(i,i+16384));
  return btoa(str);
}
export const un64 = str => Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
const newKey = () => crypto.subtle.generateKey({name:'AES-GCM',length:256}, true, ['encrypt','decrypt']);
export const guest = async () => ({version:1, key:await newKey()});
export const validId = s => typeof s==='string' && /^[a-f0-9]{32}$/.test(s);
const aes = (iv, context) => ({name:'AES-GCM',iv,additionalData:enc.encode('ainb1/'+context)});
async function kek(pass,salt) {
  const material=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},
    material,{name:'AES-GCM',length:256},false,['wrapKey','unwrapKey']);
}
export async function protect(key,pass) {
  if(pass.trim().length<12)throw Error('Use a passphrase of at least 12 characters.');
  const salt=bytes(16),iv=bytes(12);
  const wrapped=await crypto.subtle.wrapKey('raw',key,await kek(pass,salt),aes(iv,'master'));
  return {version:1,salt:b64(salt),iv:b64(iv),wrapped:b64(wrapped)};
}
export function header(m) {
  if(m?.version!==1 || ![m.salt,m.iv,m.wrapped].every(x=>typeof x==='string') ||
     un64(m.salt).length!==16 || un64(m.iv).length!==12 || un64(m.wrapped).length!==48)
    throw Error('Unrecognized notebook format.');
  const h={version:1,salt:m.salt,iv:m.iv,wrapped:m.wrapped};
  if(m.kit&&validId(m.kit.id)){
    const {version,salt,iv,wrapped}=m.kit;
    h.kit={id:m.kit.id,...header({version,salt,iv,wrapped})};
  }
  return h;
}
export async function unlock(m,pass,extractable=false) {
  const h=header(m);
  try {
    return await crypto.subtle.unwrapKey('raw',un64(h.wrapped),await kek(pass,un64(h.salt)),
      aes(un64(h.iv),'master'),{name:'AES-GCM'},extractable,['encrypt','decrypt']);
  }catch{throw Error('Wrong notebook passphrase or damaged key.')}
}
async function transform(data,stream) {
  const reader=new Blob([data]).stream().pipeThrough(stream).getReader();
  const parts=[];let len=0;
  while(true){
    const {done,value}=await reader.read();if(done)break;
    len+=value.length;
    if(len>250000){await reader.cancel();throw Error('Entry exceeds 250 KB.')}
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
export function validate(n) {
  if(!n||!['note','prompt','login'].includes(n.kind) ||
    !['title','body'].every(k=>typeof n[k]==='string') ||
    !Array.isArray(n.tags)||n.tags.length>64||n.tags.some(t=>typeof t!=='string'||t.length>64) ||
    typeof n.trashed!=='boolean'||typeof n.favorite!=='boolean'||!Number.isSafeInteger(n.updated)||
    !validId(n.id)||Math.abs(n.updated)>8640000000000000)
    throw Error('Invalid notebook entry.');
  if(n.kind==='login' && !['username','password','url'].every(k=>typeof n[k]==='string'))
    throw Error('Invalid login entry.');
  return n;
}
export async function pack(key,n) {
  validate(n);
  const rev=uid(),iv=bytes(12);
  let msg=enc.encode(JSON.stringify(n));
  if(msg.length>250000)throw Error('Split this entry into smaller notes (250 KB limit).');
  let format='p';
  if(msg.length>=1024 && typeof CompressionStream!=='undefined' && n.kind!=='login'){
    const zipped=await transform(msg,new CompressionStream('gzip'));
    if(zipped.length+24<msg.length){msg=zipped;format='z'}
  }
  const data=await crypto.subtle.encrypt(aes(iv,format+rev),key,msg);
  return {rev,box:format+b64(iv)+b64(data)};
}
export async function unpack(key,{rev,box}) {
  if(!validId(rev)||typeof box!=='string'||!/[pz]/.test(box[0])||box.length>350000)
    throw Error('Invalid encrypted record.');
  let msg=new Uint8Array(await crypto.subtle.decrypt(aes(un64(box.slice(1,17)),box[0]+rev),key,un64(box.slice(17))));
  if(box[0]==='z')msg=await transform(msg,new DecompressionStream('gzip'));
  return validate(JSON.parse(dec.decode(msg)));
}

export async function mapLimit(array,run,limit=8) {
  const results=[];let next=0;
  await Promise.all(Array.from({length:Math.min(limit,array.length)},async()=>{
    while(next<array.length){const i=next++;results[i]=await run(array[i],i)}
  }));
  return results;
}

export async function openDB(name='ai-notebook-2026-v1') {
  const db=await new Promise((ok,no)=>{
    const req=indexedDB.open(name,1);
    req.onupgradeneeded=()=>{
      for (const store of ['rows','meta'])req.result.createObjectStore(store);
    };
    req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
  });
  const tx=(write,run)=>new Promise((ok,no)=>{
    const t=db.transaction(['rows','meta'],write?'readwrite':'readonly');
    let result;
    t.oncomplete=()=>ok(result?.result);
    t.onabort=()=>no(t.error||Error('Storage unavailable.'));
    try{result=run(t.objectStore('rows'),t.objectStore('meta'))}catch(e){t.abort();no(e)}
  });
  return {
    info:()=>tx(false,(_,m)=>m.get('info')),
    all:()=>tx(false,r=>r.getAll()),
    one:id=>tx(false,r=>r.get(id)),
    async commit({info,put=[],remove=[],clear=false}){
      await tx(true,(r,m)=>{
        if(clear){r.clear();m.clear()}
        if(info)m.put(info,'info');
        for(const id of remove)r.delete(id);
        for(const row of put)r.put(row,row.id);
      });
    }
  };
}
