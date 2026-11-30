(()=>{
 'use strict';
 let connection;
 const open=()=>{
  if(!globalThis.indexedDB)return Promise.reject(Error('浏览器未提供本地结果存储'));
  if(!connection)connection=new Promise((resolve,reject)=>{
   const request=indexedDB.open('egmicro-last-successful-simulation-v1',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('results');
   request.onerror=()=>{connection=null;reject(request.error)};
   request.onblocked=()=>{connection=null;reject(Error('本地结果存储暂不可用'))};
   request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();connection=null};resolve(db)};
  });
  return connection;
 };
 const signature=(c,options)=>JSON.stringify({
  parts:c.parts.map(p=>Object.fromEntries(Object.entries(p).filter(([k])=>!['x','y','angle','vertical','mirrorX','mirrorY','labelPosition','labelLayout','labelOffsets','refdes'].includes(k)).sort(([a],[b])=>a.localeCompare(b)))).sort((a,b)=>a.id.localeCompare(b.id)),
  wires:c.wires.map(w=>[...w].sort()).sort((a,b)=>a.join('|').localeCompare(b.join('|'))),loadProgram:c.loadProgram,
  options:{duration:options.duration,stepsPerCycle:options.stepsPerCycle,lineHz:options.lineHz??50,optoOpen:!!options.optoOpen}
 });
 const solverVersion=source=>{let hash=2166136261;for(let i=0;i<source.length;i++)hash=Math.imul(hash^source.charCodeAt(i),16777619);return (hash>>>0).toString(16)};
 const valid=record=>record?.version===1&&Number.isFinite(record.savedAt)&&Array.isArray(record.circuit?.parts)&&Array.isArray(record.result?.rows)&&record.result.rows.length>0&&record.result.switchTrace?.t?.length>0&&Number.isFinite(record.options?.duration);
 async function load(key){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('results','readonly'),request=tx.objectStore('results').get(key);request.onsuccess=()=>resolve(valid(request.result)?request.result:null);request.onerror=()=>reject(request.error);tx.onabort=()=>reject(tx.error)})}
 async function save(key,{result,circuit,options,solver,elapsed}){
  const record={version:1,savedAt:Date.now(),result,circuit,options,solver,elapsed,signature:signature(circuit,options)};
  if(!valid(record))throw Error('仿真结果不完整，未保存');
  const db=await open();
  return new Promise((resolve,reject)=>{const tx=db.transaction('results','readwrite'),store=tx.objectStore('results'),request=store.get(key);request.onsuccess=()=>{if(!valid(request.result)||request.result.savedAt<=record.savedAt)store.put(record,key)};tx.oncomplete=()=>resolve(record);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});
 }
 globalThis.EG12523RunHistory={load,save,signature,solverVersion};
})();
