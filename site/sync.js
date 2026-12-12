import {validId,header,mapLimit,uid,unpack} from './storage.js';
const root='ainb1.root',prefix='ainb1.r.';
const flags={disableSharing:true};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function category(err){
  const inner=err?.error;
  const code=String(err?.code||inner?.code||(typeof inner==='string'?inner:'')).toLowerCase();
  const status=err?.status??inner?.status;
  if(['popup_blocked','auth_window_closed','auth_timeout'].includes(code))return code;
  if(/verification|verify/.test(code))return 'verify';
  if(status===401||/unauthorized|auth_canceled|token_auth_failed/.test(code))return 'auth';
  if(status===402||/quota|insufficient|spending_limit/.test(code))return 'quota';
  if(status===403||/forbidden|denied/.test(code))return 'denied';
  if(status===429||/rate_limit|too_many_requests/.test(code))return 'rate';
  if([0,408,425,500,502,503,504].includes(status)||
     /request_timeout|network_error|internal_server_error|service_unavailable/.test(code)||
     /network error|failed to fetch|networkerror|timed out/i.test(err?.message||inner?.message||''))return 'temporary';
  return '';
}
export function cloudMessage(err){
  const messages={
    popup_blocked:'Allow pop-ups for this site, then select Sign in with Puter again.',
    auth_window_closed:'Sign-in closed before it finished. Complete sign-in in the Puter window.',
    auth_timeout:'Sign-in expired. Start sign-in again.',
    auth:'Your session expired. Sign out and sign in again with the same account.',
    verify:'Complete account verification in Puter, then reconnect.',
    quota:'Puter storage or usage limit reached. Check your account before retrying.',
    denied:'Puter denied access. Check your account permissions.',
    rate:'Puter is limiting requests. Wait a few minutes, then sync again.',
    temporary:'The connection is still unavailable. Your changes are saved locally. Try again later.'
  };
  return messages[category(err)]||(err instanceof Error?err.message:'Cloud connection failed. Your local notebook is available.');
}
// Never replay an interactive sign-in. Retry only reads and idempotent KV operations.
// The SDK cannot cancel writes. Do not race an outstanding write against a timeout.
async function request(run,progress,read=true){
  const delays=[500,1500,4000];
  for(let i=0;;i++){
    let timer;
    try{
      if(!read)return await run();
      const deadline=new Promise((_,reject)=>{
        timer=setTimeout(()=>reject({code:'request_timeout'}),12000);
      });
      return await Promise.race([run(),deadline]);
    }catch(e){
      const kind=category(e);
      const delay=Math.max(delays[i]||0,1000*Number(e?.retry_after??e?.error?.retry_after??0),kind==='rate'?2000:0);
      if(!navigator.onLine||!['temporary','rate'].includes(kind)||i>=delays.length||
         !Number.isFinite(delay)||delay>10000)throw e;
      progress('Retrying connection '+(i+1)+' of '+delays.length+'…');
      await wait(delay+Math.random()*200);
    }finally{clearTimeout(timer)}
  }
}
export function session(sdk,progress=()=>{}){
  const token=sdk.authToken;
  const call=(target,name,args,read)=>request(()=>{
    if(sdk.authToken!==token||!sdk.auth.isSignedIn())throw Error('Account changed. Reconnect to sync.');
    return target[name](...args);
  },progress,read);
  return {
    auth:{isSignedIn:()=>sdk.auth.isSignedIn(),getUser:()=>call(sdk.auth,'getUser',[],true)},
    kv:Object.fromEntries(['get','list','set','del'].map(name=>
      [name,(...args)=>call(sdk.kv,name,args,name==='get'||name==='list')]))
  };
}

let loading;
export function loadSDK(progress=()=>{}){
  if(window.puter)return Promise.resolve(window.puter);
  if(!loading)loading=request(()=>new Promise((ok,no)=>{
    const tag=document.createElement('script');
    tag.src='./puter-2.6.5.js';
    tag.onload=()=>window.puter?ok(window.puter):no(Error('Cloud client unavailable.'));
    tag.onerror=()=>{tag.remove();no({code:'network_error'})};
    document.head.append(tag);
  }),progress,false).catch(e=>{loading=null;throw e});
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
  const kit=h.kit||await kv.get('ainb1.kit');
  return header({...h,kit});
}
export async function register(kv,info){
  const ok=await kv.set(root,header(info),{...flags,onlyIfAbsent:true});
  // A lost response can mean our original conditional write actually succeeded.
  if(!ok){
    const saved=await remoteHeader(kv);
    if(!saved||['wrapped','iv','salt'].some(k=>saved[k]!==info[k]))
      throw Error('Cloud notebook already exists. Reconnect to unlock it.');
  }
}
export function checkAccount(info,user,remote){
  if(!info.cloud||info.cloud.uuid!==user.uuid||remote?.wrapped!==(info.cloudWrapped||info.wrapped))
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
