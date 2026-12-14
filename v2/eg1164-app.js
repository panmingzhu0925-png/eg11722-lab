let syncFrequency=18e6/270,result1164=null,parameterKey1164='',runToken1164=0,running1164=false,scopeMode1164='steady';
const EG1164_FIELDS=['vin','i','vout','sw','rect','load','lo','ho','vcc','boot','cp','ss','erro','fb','reference','en','lcs','hcs'];
const boostDefs={
 N:{label:'输入电压 VIN',unit:'V',color:'#7dd5d5',value:q=>q.vin},S:{label:'开关节点 VS',unit:'V',color:'#74bafa',value:q=>q.sw},O:{label:'输出电压 VOUT',unit:'V',color:'#b7b8ff',value:q=>q.vout},
 B:{label:'VCC',unit:'V·控制',color:'#f8c66c',value:q=>q.vcc},CP:{label:'CP',unit:'V·控制',color:'#cd9ae9',value:q=>q.cp},SS:{label:'SS',unit:'V·控制',color:'#ef96c7',value:q=>q.ss},ERRO:{label:'ERRO',unit:'V·控制',color:'#65dce8',value:q=>q.erro},FB:{label:'FB',unit:'V·控制',color:'#9ae6c4',value:q=>q.fb},REF:{label:'REF3.3V',unit:'V·控制',color:'#b898f8',value:q=>q.reference},EN:{label:'EN',unit:'V·控制',color:'#c8b05e',value:q=>q.en},
 H:{label:'HO−VS（同步整流）',unit:'V·驱动',color:'#f1a77b',value:q=>q.ho},K:{label:'LO−COM（升压主控）',unit:'V·驱动',color:'#a8d8aa',value:q=>q.lo},BOOT:{label:'VB−VS',unit:'V·驱动',color:'#e7cf92',value:q=>q.boot},
 I:{label:'电感电流 IL',unit:'A',color:'#61a7e0',value:q=>q.i},T:{label:'负载电流 IOUT',unit:'A',color:'#f284d8',value:q=>q.load},RECT:{label:'上管支路电流（含体二极管）',unit:'A',color:'#94d480',value:q=>q.rect},
 LCS:{label:'9−11低端检测',unit:'V·检测',color:'#eac467',value:q=>q.lcs},HCS:{label:'上管VDS／高端检测支路',unit:'V·检测',color:'#d9a4ef',value:q=>q.hcs},
 V:{label:'输出纹波 AC',unit:'mV',color:'#f8c66c',value:q=>(q.vout-(result1164?.meanV??0))*1000}
};
window.liveScopeChannels=boostDefs;window.liveScopeSelected=activeChannels;
// Compatibility with the common scope adapter's existing dynamic-channel API.
window.eg1163ProtectionView=true;
window.eg1164ProtectionView=true;
activeChannels.clear();['O','I','H','K'].forEach(k=>activeChannels.add(k));
const field1164={N:'vin',S:'sw',O:'vout',B:'vcc',CP:'cp',SS:'ss',ERRO:'erro',FB:'fb',REF:'reference',EN:'en',H:'ho',K:'lo',BOOT:'boot',I:'i',T:'load',RECT:'rect',LCS:'lcs',HCS:'hcs',V:'vout'};
function boostCurve1164(d,start,span,g,bottom,height){
 const r=result1164,points=[],values=r.fields[field1164[d.id]],range=g.max-g.min;let begin=0,end=r.count-1;
 while(begin<end){let mid=(begin+end)>>1;if(r.t[mid]<start)begin=mid+1;else end=mid}let index=begin;
 const emit=i=>{let v=values[i];if(d.id==='V')v=(v-r.meanV)*1000;points.push(`${75+(r.t[i]-start)/span*895},${bottom-(v-g.min)/range*height}`)};
 // Preserve each horizontal pixel's min/max in time order. Wide startup views
 // therefore retain PWM pulses instead of aliasing a 67 kHz signal to 1 kHz.
 for(let bin=0;bin<1800&&index<r.count;bin++){
  let edge=start+(bin+1)*span/1800,first=index,min=index,max=index;
  while(index<r.count&&r.t[index]<=edge){if(values&&values[index]<values[min])min=index;if(values&&values[index]>values[max])max=index;index++}
  if(index===first)continue;let last=index-1;for(let i of [...new Set([first,min,max,last])].sort((a,b)=>a-b))emit(i);
 }
 return points;
}
function sample1164(t){let r=result1164;if(!r?.count)return Object.fromEntries(EG1164_FIELDS.map(k=>[k,0]));let lo=0,hi=r.count-1;while(lo<hi){let mid=(lo+hi)>>1;if(r.t[mid]<t)lo=mid+1;else hi=mid}let q={t:r.t[lo]};for(let k of EG1164_FIELDS)q[k]=r.fields[k][lo];return q}
function scopeGroups(s,a){
 return ['V','V·控制','V·驱动','A','V·检测','mV'].map(unit=>{let all=Object.entries(boostDefs).filter(([,d])=>d.unit===unit),channels=all.filter(([id])=>activeChannels.has(id)).map(([id,d])=>({id,...d})),min=Infinity,max=-Infinity;
  for(let d of channels)for(let j=0;j<=250;j++){let v=d.value(sample1164((buckScopeWindow?.start??a.start)+(buckScopeWindow?.span??a.span)*j/250));min=Math.min(min,v);max=Math.max(max,v)}
  if(!Number.isFinite(min)){min=0;max=unit==='A'?35:unit==='V'?35:unit==='V·驱动'?20:unit==='mV'?100:4}let pad=Math.max((max-min)*.1,unit==='mV'?1:.02);return {unit,min:min-pad,max:max+pad,channels,...buckYLimits[unit]};
 });
}
function resultKey1164(state,settings){
 return JSON.stringify({state,settings,duration:Number($('duration1164').value),steps:Number($('accuracy1164').value)});
}
function startupSummary1164(r,stale){
 const ms=t=>t==null?'未出现':(t*1000).toFixed(3)+' ms';
 const overshoot=Math.max(0,(r.maxOutput/r.parameters.target-1)*100);
 const status=!r.last.ready?'PWM 未使能':!r.state.lowSideEstablished?'自举未建立':!r.measuredFrequency?'末段未检测到连续 LO 脉冲':r.unsettled?'末段未收敛':'末段稳定';
 $('startupSummary1164').textContent=(stale?'上次记录 · ':'')+status+'　首次 LO '+ms(r.firstLo)+'　首次 HO '+ms(r.firstHo)+'　ERRO 峰值 '+r.maxErro.toFixed(2)+' V　输出峰值 '+r.maxOutput.toFixed(2)+' V　过冲 '+overshoot.toFixed(1)+'%';
}
function update(){
 if(!editorReady)return;refreshEG1164Compensation();try{state=extractCircuit();syncFrequency=state.fs;$('netStatus').className='notice';$('netStatus').textContent='已识别同步升压回路、四只并联MOS、斜坡补偿及FB/ERRO实际RC网络';
  for(let [k,u]of [['vin','V'],['load','A'],['ind','µH'],['cap','µF'],['esr','mΩ']])$(k+'Val').textContent=Number(state[k].toPrecision(5))+' '+u;
  for(const k of ['vin','load','ind','cap','rt','rb','rs'])if(document.activeElement!==$(k))$(k).value=Number(state[k].toPrecision(10));
  let key=resultKey1164(state,EG1164_MODEL),stale=result1164&&key!==parameterKey1164;
  $('notice').textContent=stale?'参数已修改，点击运行重新求解；当前保留上一次结果。':result1164&&!result1164.state.lowSideEstablished?'尚未由下管建立自举供电，HO保持关闭；当前输出可能为被动预充电结果。':result1164?.unsettled?'末段仍有低频变化，闭环尚未收敛；请结合启动全记录检查。运放频响等尚待实测校准。':'升压开关回路逐步求解；CP、SS及驱动模型尚未经实测标定。详细假设见模型说明。';
  if(!result1164){setRunIndicator(running1164?'计算中':'等待运行');return}
  let r=result1164;startupSummary1164(r,stale);$('out').textContent=r.meanV.toFixed(3)+' V';$('loadCurrentOut').textContent=r.meanLoad.toFixed(3)+' A';$('loadPowerOut').textContent=r.meanPower.toFixed(2)+' W';$('duty').textContent=r.measuredFrequency?(r.measuredFrequency/1000).toFixed(2)+' kHz':'无开关沿';$('ripple').textContent=(r.peakI-r.lowI).toFixed(3)+' App';$('vripple').textContent=((r.peakV-r.lowV)*1000).toFixed(1)+' mVpp';
  $('mode').textContent=scopeMode1164==='steady'?(r.unsettled?'末段开关记录 · 未收敛':'末段实际开关记录'):'启动完整记录';
  let span=scopeMode1164==='steady'?10/r.parameters.fs:r.t[r.count-1],start=scopeMode1164==='steady'?Math.max(0,r.t[r.count-1]-span):0;
  renderScope(state,{start,span,sampleAt:sample1164});$('waveLabel').textContent=(stale?'上次结果 · ':'')+(r.last.lowTrip?'低端限流 · ':'')+(r.last.highTrip?'高端限流 · ':'')+'电流与驱动均来自同一次开关回路求解';
  if(!running1164)setRunIndicator(stale?'参数已修改，等待运行':!r.state.lowSideEstablished?'计算完成 · 等待LO建立自举':r.last.ready?'计算完成':'计算完成 · PWM未使能',!r.last.ready||!r.state.lowSideEstablished);
 }catch(e){$('netStatus').className='notice warn';$('netStatus').textContent=e.message;setRunIndicator('电路检查失败：'+e.message,true)}
}
function runningUI1164(active,text){running1164=active;$('reset').disabled=active;refreshEG1164Compensation();$('run1164').disabled=active;$('stop1164').disabled=!active;$('progress1164').textContent=text;setRunIndicator(text)}
async function run1164(){
 if(running1164)return;let token=++runToken1164;
 try{
  let s=extractCircuit(),seconds=Number($('duration1164').value),steps=Number($('accuracy1164').value);
  if(EG1164_MODEL.ampMode==='legacy'&&EG1164_MODEL.ampGbw>0&&!(EG1164_MODEL.ampPole2>0))throw Error('启用运放频响时高频极点需大于0');
  if(!Number.isFinite(EG1164_MODEL.inputRiseMs)||EG1164_MODEL.inputRiseMs<0)throw Error('输入上升时间需为非负有限值');
  if(!(EG1164_MODEL.cpHigh>EG1164_MODEL.cpLow&&EG1164_MODEL.bootResistance>0))throw Error('CP上限需大于下限，自举充电阻抗需为正');
  if(!(seconds>0&&seconds<=1))throw Error('仿真时长支持0～1秒');if(s.vin>20)throw Error('典型电路VCC直接来自VIN，VIN超过20V将超出VCC额定范围');if(s.fs>300000)throw Error('CP设置频率超过300kHz网页范围');
  let cycles=Math.ceil(seconds*s.fs),capacity=cycles*(steps+10);if(capacity>2500000)throw Error('记录过大，请缩短时长、降低精度或降低开关频率');
  let r={parameters:s,cycleMeanV:new Float64Array(cycles),t:new Float64Array(capacity),fields:Object.fromEntries(EG1164_FIELDS.map(k=>[k,new Float32Array(capacity)])),count:0,firstLo:null,firstHo:null,maxErro:0,maxOutput:0,last:null,state:eg1164Initial()},settings={...EG1164_MODEL},key=resultKey1164(s,settings),began=performance.now();
  runningUI1164(true,'运行中 · 从上电开始求解');await new Promise(resolve=>setTimeout(resolve,0));
  for(let k=0;k<cycles;k++){
   r.last=eg1164Cycle(s,r.state,{steps,record:true,settings});r.cycleMeanV[k]=r.last.v;for(let q of r.last.samples){if(q.lo>0)r.firstLo??=q.t;if(q.ho>0)r.firstHo??=q.t;r.maxErro=Math.max(r.maxErro,q.erro);r.maxOutput=Math.max(r.maxOutput,q.vout);let i=r.count++;r.t[i]=q.t;for(let f of EG1164_FIELDS)r.fields[f][i]=q[f]}
   if(k%160===0){$('progress1164').textContent=`运行中 · ${(r.state.t*1000).toFixed(2)} / ${(seconds*1000).toFixed(2)} ms`;await new Promise(resolve=>setTimeout(resolve,0));if(token!==runToken1164)return}
  }
  let t0=r.state.t-10/s.fs,sumV=0,sumPower=0,sumLoad=0,count=0,edges=[],old=0;r.peakI=-Infinity;r.lowI=Infinity;r.peakV=-Infinity;r.lowV=Infinity;
  for(let i=0;i<r.count;i++){if(r.t[i]<t0)continue;let v=r.fields.vout[i],il=r.fields.i[i];let dt=r.t[i]-Math.max(t0,r.t[Math.max(0,i-1)]);sumV+=v*dt;sumPower+=v*r.fields.load[i]*dt;sumLoad+=r.fields.load[i]*dt;count+=dt;r.peakI=Math.max(r.peakI,il);r.lowI=Math.min(r.lowI,il);r.peakV=Math.max(r.peakV,v);r.lowV=Math.min(r.lowV,v);let now=r.fields.lo[i];if(now>1&&old<=1)edges.push(r.t[i]);old=now}
  let slowMin=Infinity,slowMax=-Infinity;for(let k=Math.floor(cycles*.8);k<cycles;k++){slowMin=Math.min(slowMin,r.cycleMeanV[k]);slowMax=Math.max(slowMax,r.cycleMeanV[k])}r.unsettled=slowMax-slowMin>.005*s.target;
  r.meanPower=sumPower/count;r.meanV=sumV/count;r.meanLoad=sumLoad/count;r.measuredFrequency=edges.length>1?(edges.length-1)/(edges.at(-1)-edges[0]):0;result1164=r;parameterKey1164=key;buckScopeWindow=null;buckYLimits={};runningUI1164(false,`计算完成 · 仿真${(r.state.t*1000).toFixed(2)} ms · 耗时${((performance.now()-began)/1000).toFixed(1)} s`);update();window.refreshScopeComparison?.();
 }catch(e){if(token===runToken1164){runningUI1164(false,'计算失败：'+e.message);setRunIndicator('计算失败：'+e.message,true)}}
}
function bootEG1164(){
 bootBuckAxes();$('run1164').onclick=run1164;$('stop1164').onclick=()=>{runToken1164++;runningUI1164(false,'已停止；保留上次完成的结果')};
 $('boostStartup').onclick=()=>{scopeMode1164='startup';buckScopeWindow=null;buckYLimits={};update()};$('boostSteady').onclick=()=>{scopeMode1164='steady';buckScopeWindow=null;buckYLimits={};update()};
 const defaults={...EG1164_MODEL};
 $('reset').onclick=()=>{
  if(running1164)return;
  Object.assign(EG1164_MODEL,defaults);
  for(const [key,value] of Object.entries(typicalControls()))if($(key))$(key).value=value;
  $('sd1164').value=0;$('duration1164').value=.1;$('accuracy1164').value=96;
  for(const input of document.querySelectorAll('[id^="assumption1164_"]'))input.value=input.defaultValue;
  loadPreset();scopeMode1164='steady';activeChannels.clear();['O','I','H','K'].forEach(k=>activeChannels.add(k));update();run1164();
 };$('scopeTimeScale').onchange=()=>{buckScopeWindow=null;update()};$('rippleScale').onchange=()=>{delete buckYLimits.mV;update()};
 ids.forEach(k=>$(k).addEventListener('input',()=>{syncSliders(k);update()}));for(const k of ['sd1164','duration1164','accuracy1164'])$(k).onchange=update;
 let toolbar=$('wI').parentElement;toolbar.innerHTML=Object.entries(boostDefs).map(([id,d])=>`<button id="w${id}" data-live-channel="${id}" style="color:${d.color}" class="${activeChannels.has(id)?'active':''}">${d.label}</button>`).join('');
 toolbar.querySelectorAll('button').forEach(b=>b.onclick=()=>{let id=b.dataset.liveChannel;if(activeChannels.has(id))activeChannels.delete(id);else activeChannels.add(id);b.classList.toggle('active',activeChannels.has(id));update()});
 window.getChipAutoTimeWindow=()=>{let end=result1164?.state.t??.1,span=scopeMode1164==='startup'?end:10/syncFrequency;return {start:scopeMode1164==='startup'?0:Math.max(0,end-span),span}};
 window.selectEG1163Channel=id=>{if(boostDefs[id]){activeChannels.add(id);$('w'+id)?.classList.add('active');update()}};
 // The shared schematic probe adapter calls this generic callback name.
 window.eg1163Probe=(key,p)=>{let id=eg1164Probe(key,p);return {VIN:'N',SW:'S',VOUT:'O',VCC:'B',IL:'I',IOUT:'T',HO:'H',LO:'K'}[id]??id};
 const summary=document.createElement('div');summary.id='startupSummary1164';summary.style.cssText='padding:10px 14px;background:#eaf3fb;color:#214e72;font-size:13px;line-height:1.8;font-variant-numeric:tabular-nums;border-radius:7px;margin:10px 0';$('wave').closest('.scope').before(summary);
 $('export').onclick=()=>{let a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({chip:'EG1164',circuit,parameters:state},null,2)],{type:'application/json'}));a.href=url;a.download='EG1164-parameters.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 const apply=$('applyValue').onclick;$('applyValue').onclick=()=>{let p=circuit.parts.find(p=>p.id===selected),v=Number($('componentValue').value)*Number($('componentValue').dataset.factor||1);if(['I','V'].includes(p?.type)&&v===0){remember();p.value=0;editorChanged()}else apply()};
 const trial=circuit.startupTrial1164;if(trial&&['limited','legacy'].includes(trial.ampMode)&&Number.isFinite(trial.inputRiseMs)&&trial.inputRiseMs>=0){EG1164_MODEL.ampMode=trial.ampMode;EG1164_MODEL.inputRiseMs=trial.inputRiseMs}
 installEG1164Properties(defaults);installEG1164Compensation();update();setTimeout(run1164,150);
}

function installEG1164ScopeLayout(){
 const layout=globalThis.layoutCommonScope;if(!layout)return;
 globalThis.layoutCommonScope=groups=>{layout(groups);let y=44;for(let g of groups){if(!g.channels.length)g.height=0;g.top=y;y+=g.height+59}return y-35};
 const axis=scopeYAxis;scopeYAxis=function(g,...args){let svg=axis(g,...args);return g.channels.length?svg:svg.replace(/<text[\s\S]*?<\/text>/g,'').replace(/<g data-common-resize[\s\S]*?<\/g>/g,'')};update();
}

function installEG1164Properties(defaults1164){
 const inspector=document.querySelector('.inspector'),fields=[
  ['mosR1164','Q','导通内阻 / mΩ','rds',1000,.006],['mosQg1164','Q','栅极电荷 / nC','qg',1e9,35e-9],
  ['indDcr1164','L','直流电阻 / mΩ','dcr',1000,.008],['indSat1164','L','饱和拐点 / A','isat',1,45],['vbe1164','T','VBE假设 / V','vbe',1,.65]
 ];
 for(let [id,type,text,key,scale,fallback]of fields){let label=document.createElement('label');label.innerHTML=text+` <input id="${id}" type="number" min="0" step="any" style="width:85px">`;inspector.append(label);let input=label.querySelector('input');input.onchange=()=>{let p=circuit.parts.find(p=>p.id===selected),v=Number(input.value)/scale;if(p?.type===type&&Number.isFinite(v)&&v>0){remember();p[key]=v;editorChanged()}}}
 const before=renderEditor;renderEditor=function(){before();let p=circuit.parts.find(p=>p.id===selected);for(let [id,type,text,key,scale,fallback]of fields){let input=$(id);input.parentElement.hidden=p?.type!==type;if(p?.type===type)input.value=(p[key]??fallback)*scale}};
 const box=document.createElement('details');box.className='sub';box.innerHTML='<summary>芯片模型假设（未实测标定）</summary>';let controls=[['inputRiseMs','VIN上升 / ms（假设）',1],['ssUa','SS充电 / µA',1],['runCurrent','运行耗电 / mA',1000],['bootDrop','自举压降 / V',1],['bootResistance','自举充电阻抗 / Ω',1],['controlRail','ERRO/SS上限 / V',1],['cpLow','CP下限 / V',1],['cpHigh','CP上限 / V',1],['ampGbw','运放GBW / Hz',1],['ampZero','运放零点 / Hz',1],['ampPole2','运放高频极点 / Hz',1]];
 for(let [key,text,scale]of controls){let row=document.createElement('label');row.className='row';row.textContent=text;let input=document.createElement('input');input.type='number';input.step='any';input.min='0';input.defaultValue=defaults1164[key]*scale;input.value=EG1164_MODEL[key]*scale;input.style.width='85px';input.id='assumption1164_'+key;input.onchange=()=>{let v=Number(input.value)/scale;if(v>=0&&Number.isFinite(v)){EG1164_MODEL[key]=v;if(key==='inputRiseMs'){circuit.startupTrial1164={ampMode:EG1164_MODEL.ampMode,inputRiseMs:v};editorChanged()}else update()}};row.append(input);box.append(row)}$('export').after(box);renderEditor();
}
