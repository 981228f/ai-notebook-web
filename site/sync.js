import {validId,header,mapLimit,uid,unpack} from './storage.js';
const root='ainb1.root',prefix='ainb1.r.';
const flags={disableSharing:true};
let loading;
export function loadSDK(){
  if(window.puter)return Promise.resolve(window.puter);
  if(!loading)loading=new Promise((ok,no)=>{
    const tag=document.createElement('script');
    tag.src='./puter-2.6.5.js';
    tag.onload=()=>window.puter?ok(window.puter):no(Error('Cloud client unavailable.'));
    tag.onerror=()=>{loading=null;no(Error('Cloud client unavailable. Check your connection.'))};
    document.head.append(tag);
  });
  return loading;
}
export async function identify(p){
  if(!p.auth.isSignedIn())throw Error('Sign in to Puter to sync.');
  const user=await p.auth.getUser();
  if(!user.uuid||user.is_temp)throw Error('Use a permanent Puter account to sync.');
  return {uuid:user.uuid,username:user.username};
}
export async function remoteHeader(kv){
  const h=await kv.get(root);
  if(h===null)return null;
  return header(h);
}
export async function register(kv,info){
  const ok=await kv.set(root,header(info),{...flags,onlyIfAbsent:true});
  if(!ok)throw Error('Cloud notebook already exists. Reconnect to unlock it.');
}
export function checkAccount(info,user,remote){
  if(!info.cloud||info.cloud.uuid!==user.uuid||remote?.wrapped!==info.wrapped)
    throw Error('This account does not match this notebook. No sync was performed.');
}
// A random revision is the remote address. Never overwrite another device's edit.
// Upload a replacement before removing its exact predecessor. Racing edits both survive.
export async function push(kv,records){
  const dirty=records.filter(r=>r.dirty);
  const updates=[];
  for(let i=0;i<dirty.length;i+=32){
    const batch=dirty.slice(i,i+32);
    const writes=batch.filter(r=>!r.removed).map(r=>({key:prefix+r.rev,value:r.box}));
    if(writes.length&&await kv.set(writes,flags)!==true)throw Error('Cloud write not confirmed.');
    await mapLimit(batch,async r=>{
      for(const rev of new Set([r.base,...(r.retire||[])])){
        if(!rev||rev===r.rev)continue;
        if(!validId(rev)||await kv.del(prefix+rev)!==true)throw Error('Cloud update incomplete.');
      }
    },3);
    for(const r of batch)updates.push({...r,dirty:false,base:r.rev,attempted:false,retire:undefined});
  }
  return updates;
}
export async function pull(kv,key,records){
  const known=new Set(),local=new Map(records.map(r=>[r.rev,r]));
  let cursor;
  do{
    const page=await kv.list({pattern:prefix,limit:500,...(cursor?{cursor}:{})});
    if(!Array.isArray(page?.items))throw Error('Invalid cloud index.');
    for(const k of page.items){
      if(!k.startsWith(prefix)||!validId(k.slice(prefix.length)))throw Error('Invalid cloud key.');
      known.add(k.slice(prefix.length));
    }
    cursor=page.cursor;
  }while(cursor);
  const missing=records.filter(r=>!r.dirty&&!known.has(r.rev));
  const newRevs=[...known].filter(rev=>!local.has(rev));
  const incoming=[];
  for(let i=0;i<newRevs.length;i+=32){
    const ids=newRevs.slice(i,i+32);
    const boxes=await kv.get(ids.map(r=>prefix+r));
    if(!Array.isArray(boxes)||boxes.length!==ids.length||boxes.some(b=>typeof b!=='string'))
      throw Error('Cloud changed during sync. Sync again.');
    incoming.push(...await mapLimit(ids,async(rev,j)=>{
      const row={rev,box:boxes[j],dirty:false,base:rev};
      const value=await unpack(key,row);
      return {...row,id:value.id};
    }));
  }
  // Check absences independently in case the paginated list changed under us.
  const remove=[];
  for(let i=0;i<missing.length;i+=32){
    const part=missing.slice(i,i+32);
    const boxes=await kv.get(part.map(r=>prefix+r.rev));
    if(!Array.isArray(boxes)||boxes.length!==part.length)throw Error('Could not confirm remote state.');
    part.forEach((r,j)=>{if(boxes[j]===null)remove.push(r.id)});
  }
  const seen=new Set(records.map(r=>r.id));
  remove.forEach(id=>seen.delete(id));
  for(const r of incoming){
    if(seen.has(r.id))r.id=uid();
    seen.add(r.id);
  }
  return {put:incoming,remove};
}
