import {openDB,pack,unpack,guest,mapLimit,protect,header,unlock,uid} from './storage.js';
import {identify,remoteHeader,register,checkAccount,push,pull} from './sync.js';

// Only ciphertext crosses the IndexedDB and cloud boundaries.
export class Library {
  constructor(db) { this.db=db; this.revisions=new Map(); this.queue=Promise.resolve(); }
  // Serialize only IndexedDB mutations. A stalled network must never block a local edit.
  exclusive(job){
    const result=this.queue.then(job);
    this.queue=result.catch(()=>{});
    return result; }
  static async open(name) {
    const lib=new Library(await openDB(name));
    lib.info=await lib.db.info();
    return lib;
  }
  async start(items){
    const info=await guest();
    const put=await this.encodeAll(info.key,items);
    await this.db.commit({info,put});
    this.info=info;
    this.key=info.key;
    this.track(put);
  }
  track(rows){
    for(const {id,rev,base,dirty,removed,attempted,retire} of rows)this.revisions.set(id,{id,rev,base,dirty,removed,attempted,retire});
  }
  async encodeAll(key,items){
    return mapLimit(items,async n=>({...await pack(key,n),id:n.id,dirty:true}));
  }
  async decodeAll(rows,key){
    return mapLimit(rows.filter(r=>!r.removed),async r=>({...await unpack(key,r),id:r.id}));
  }
  async read(pass){
    const key=this.info.key||await unlock(this.info,pass);
    const rows=await this.db.all();
    const entries=await this.decodeAll(rows,key);
    this.key=key;
    this.revisions.clear();
    this.track(rows);
    return entries;
  }
  async secure(pass,kit){
    if(!this.info.key)throw Error('Already protected.');
    const entries=await this.decodeAll(await this.db.all(),this.key);
    const fresh=(await guest()).key;
    const info=await protect(fresh,pass);
    if(kit)info.kit={id:kit.id,...await protect(fresh,kit.phrase)};
    const key=await unlock(info,pass);
    const put=await this.encodeAll(key,entries);
    await this.db.commit({info,put,clear:true});
    this.track(put);
    this.info=info;this.key=key;
  }
  write(changed){return this.exclusive(()=>this.save(changed))}
  async save(changed){
    const put=[],remove=[];
    for(const [id,n] of changed){
      const before=this.revisions.get(id);
      const base=before?.base;
      const retire=before?.attempted?[...(before.retire||[]),before.rev]:before?.retire;
      if(n)put.push({id,base,retire,dirty:true,...await pack(this.key,n)});
      else if(base||retire?.length)put.push({id,base,retire,dirty:true,removed:true,rev:uid()});
      else remove.push(id);
    }
    await this.db.commit({put,remove});
    this.track(put);
    for(const id of remove)this.revisions.delete(id);
    return put.reduce((sum,r)=>sum+(r.box?.length||0),0);
  }
  async enableKit(pass,kit,p){
    const previous=this.info;
    const key=await unlock(previous,pass,true);
    const wrapped={id:kit.id,...await protect(key,kit.phrase)};
    if(previous.cloud){
      const remote=await remoteHeader(p.kv);
      checkAccount(previous,await identify(p),remote);
      if(remote.kit)throw Error("This cloud notebook already has a kit. Use the original PDFs.");
      const saved=await p.kv.set("ainb1.kit",wrapped,{disableSharing:true,onlyIfAbsent:true});
      if(!saved)throw Error("Cloud kit already exists. Reconnect before continuing.");
    }
    await this.exclusive(async()=>{
      if(this.info!==previous)throw Error("Notebook changed. Try again.");
      const info={...previous,kit:wrapped};
      await this.db.commit({info});this.info=info;
    });
  }
  async createRecovery(pass){
    const key=await unlock(this.info,pass,true);
    const code=uid();
    const recovery=await protect(key,code);
    const info={...this.info,recovery};
    await this.db.commit({info});
    this.info=info;
    return code.match(/.{4}/g).join("-");
  }
  async recover(input){
    const previous=this.info;
    const code=input.toLowerCase().replace(/[-\s]/g,"");
    let key;
    try{key=await unlock(previous.recovery,code,true)}
    catch{throw Error("Invalid recovery code for this notebook.")}
    return this.resetWith(previous,key);
  }
  async recoverKit(phrase){
    const previous=this.info;
    return this.resetWith(previous,await unlock(previous.kit,phrase,true));
  }
  resetWith(previous,key){
    const until=Date.now()+120000;
    return async pass=>{
      if(Date.now()>until)throw Error("Recovery expired. Start again.");
      if(previous!==this.info)throw Error("Recovery session expired.");
      const info=await protect(key,pass);
      if(previous.kit)info.kit=previous.kit;
      // Keep the original cloud key identifier. No remote credential is rewritten.
      if(previous.cloud){
        info.cloud=previous.cloud;
        info.cloudWrapped=previous.cloudWrapped||previous.wrapped;
      }
      const next=await unlock(info,pass);
      const rows=await this.db.all();
      const entries=await this.decodeAll(rows,next);
      await this.db.commit({info});
      this.info=info;this.key=next;this.track(rows);
      return entries;
    };
  }
  async rescue(pass){
    if(!this.key||this.info.key)throw Error("Unlock a protected notebook first.");
    const key=(await guest()).key;
    const info=await protect(key,pass);
    const entries=await this.decodeAll(await this.db.all(),this.key);
    const records=await mapLimit(entries,n=>pack(key,n));
    const bundle={format:'ai-notebook-1',info,records};
    if(new Blob([JSON.stringify(bundle)]).size>128*1024*1024)throw Error("Backup exceeds the restore size limit.");
    return bundle;
  }
  async backup(){
    const records=(await this.db.all()).filter(r=>!r.removed).map(({rev,box})=>({rev,box}));
    return {format:'ai-notebook-1',info:header(this.info),records};
  }
  async restore(bundle,pass,existing,fromKit=false){
    if(bundle.format!=='ai-notebook-1'||!Array.isArray(bundle.records))throw Error('Choose a web notebook backup.');
    const other=await unlock(fromKit?bundle.info.kit:bundle.info,pass);
    const incoming=await mapLimit(bundle.records,r=>unpack(other,r));
    const byId=new Map(existing.map(n=>[n.id,n]));
    const additions=[];
    for(const n of incoming){
      if(JSON.stringify(byId.get(n.id))===JSON.stringify(n))continue;
      if(byId.has(n.id))n.id=uid();
      additions.push(n);
      byId.set(n.id,n);
    }
    const put=await this.encodeAll(this.key,additions);
    await this.db.commit({put});
    this.track(put);
    return additions;
  }
  async linkNew(p,user){
    if((await identify(p)).uuid!==user.uuid)throw Error('Account changed. Reconnect.');
    const check=await remoteHeader(p.kv);
    if(!check)await register(p.kv,this.info);
    else if(check.wrapped!==this.info.wrapped)throw Error('An existing cloud notebook was found. Reconnect.');
    const info={...this.info,cloud:user};
    await this.db.commit({info});
    this.info=info;
  }
  async join(p,user,cloud,pass,local,phrase){
    const info={...header(cloud),cloud:user};
    if(phrase){
      const raw=await unlock(cloud.kit,phrase,true);
      Object.assign(info,await protect(raw,pass),{cloudWrapped:cloud.wrapped});
    }
    const key=await unlock(info,pass);
    checkAccount(info,await identify(p),await remoteHeader(p.kv));
    const {put}=await pull(p.kv,key,[]);
    const remote=await this.decodeAll(put,key);
    const extras=local.filter(n=>!n.sample).map(n=>({...n,id:uid()}));
    const all=put.concat(await this.encodeAll(key,extras));
    await this.db.commit({info,put:all,clear:true});
    this.info=info;this.key=key;
    this.revisions.clear();this.track(all);
    return remote.concat(extras);
  }
  async sync(p,download=true){
    const remote=await remoteHeader(p.kv);
    checkAccount(this.info,await identify(p),remote);
    if(remote.kit&&!this.info.kit)await this.exclusive(async()=>{
      const info={...this.info,kit:remote.kit};
      await this.db.commit({info});this.info=info;
    });
    const pending=await this.exclusive(async()=>{
      const dirty=[...this.revisions.values()].filter(r=>r.dirty);
      if(!dirty.length)return [];
      const rows=await mapLimit(dirty,r=>this.db.one(r.id));
      // Journal all potential remote predecessors before leaving the device.
      const first=rows.filter(r=>!r.attempted&&!r.removed);
      for(const r of first)r.attempted=true;
      if(first.length){await this.db.commit({put:first});this.track(first)}
      return rows;
    });
    if(pending.length){
      const uploaded=await push(p.kv,pending);
      await this.exclusive(async()=>{
        const updated=uploaded.filter(r=>this.revisions.get(r.id)?.rev===r.rev);
        const put=updated.filter(r=>!r.removed),remove=updated.filter(r=>r.removed).map(r=>r.id);
        await this.db.commit({put,remove});
        this.track(put);
        for(const id of remove)this.revisions.delete(id);
      });
    }
    if(!download)return;
    const delta=await pull(p.kv,this.key,[...this.revisions.values()]);
    if(!delta.put.length&&!delta.remove.length)return;
    const received=await this.decodeAll(delta.put,this.key);
    await this.db.commit(delta);
    for(const id of delta.remove)this.revisions.delete(id);
    this.track(delta.put);
    return {received,removed:new Set(delta.remove)};
  }
}
