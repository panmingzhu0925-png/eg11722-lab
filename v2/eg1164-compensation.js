// Original application network is retained as an explicit comparison preset.
// Capacitances use the schematic editor's microfarad unit.
const EG1164_COMPENSATION={
 original:{seriesR:47000,seriesC:.01,parallelC:.001,feedR:10000,feedC:.001},
 recommended:{seriesR:6800,seriesC:.22,parallelC:.001,feedR:1000,feedC:.0033}
};
function eg1164CompensationParts(){
 const net=extractCircuit().ampNetwork,fb=net.fb,erro=net.erro,between=(p,a,b)=>p.a===a&&p.b===b||p.a===b&&p.b===a,opposite=(p,a)=>p.a===a?p.b:p.a;
 if(net.parts.length!==7)return null;
 const shunt=net.parts.filter(p=>p.type==='C'&&between(p,erro,fb));
 const seriesR=net.parts.filter(p=>p.type==='R'&&(p.a===fb||p.b===fb)&&opposite(p,fb)>=0&&opposite(p,fb)!==erro);
 const feedR=net.parts.filter(p=>p.type==='R'&&(p.a===-1||p.b===-1)&&opposite(p,-1)>=0&&opposite(p,-1)!==fb);
 if(shunt.length!==1||seriesR.length!==1||feedR.length!==1)return null;
 const seriesC=net.parts.filter(p=>p.type==='C'&&between(p,erro,opposite(seriesR[0],fb))),feedC=net.parts.filter(p=>p.type==='C'&&between(p,fb,opposite(feedR[0],-1)));
 if(seriesC.length!==1||feedC.length!==1)return null;
 return Object.fromEntries(Object.entries({seriesR:seriesR[0],seriesC:seriesC[0],parallelC:shunt[0],feedR:feedR[0],feedC:feedC[0]}).map(([key,p])=>[key,circuit.parts.find(q=>q.id===p.id)]));
}
function eg1164CompensationChoice(parts=eg1164CompensationParts()){
 if(!parts)return 'custom';
 return Object.entries(EG1164_COMPENSATION).find(([,values])=>Object.entries(values).every(([key,value])=>Math.abs(parts[key].value-value)<Math.max(1e-12,value*1e-8)))?.[0]??'custom';
}
function eg1164SetCompensation(choice){
 const parts=eg1164CompensationParts(),values=EG1164_COMPENSATION[choice];
 if(!parts||!values)throw Error('当前为自定义补偿拓扑，请在原理图修改参数');
 remember();for(let [key,value]of Object.entries(values))parts[key].value=value;
 circuit.compensationChoice=choice;
}
function refreshEG1164Compensation(){
 const select=document.getElementById('compensation1164'),info=document.getElementById('compensationInfo1164');if(!select)return;
 try{let parts=eg1164CompensationParts(),choice=eg1164CompensationChoice(parts);select.value=choice;select.disabled=running1164||!parts;info.textContent=choice==='recommended'?'模型补偿：6.8kΩ＋220nF；前馈1kΩ＋3.3nF。1nF并联补偿电容保持。':choice==='original'?'实板原图补偿：47kΩ＋10nF，并联1nF；前馈10kΩ＋1nF。当前模型尚未完成实测校准。':'保留自定义补偿参数；不自动覆盖。'}catch{select.disabled=true;info.textContent='先修复电路连接，再选择补偿方案。'}
 const measured=document.getElementById('measuredStart1164');if(measured)measured.disabled=running1164;
 const response=document.getElementById('ampResponse1164');if(response){response.value=EG1164_MODEL.ampMode;response.disabled=running1164}
 for(const key of ['ampGbw','ampZero','ampPole2']){const input=document.getElementById('assumption1164_'+key);if(input)input.disabled=running1164||EG1164_MODEL.ampMode==='limited'}
}
function upgradeEG1164SS(){
 if(circuit.ssDefaultRevision===1)return;
 // Only the former default (100 pF) is migrated. Identify by connectivity,
 // retain all geometry/other values, and keep a full backup before editing.
 extractCircuit();const caps=eg1164RoleParts('C6');
 if(caps.length===1&&Math.abs(caps[0].value-.0001)<1e-12){
  const key=CHIP_STORAGE_PREFIX+'-before-ss10n-20261201';
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(circuit));
  caps[0].value=.01;
 }
 circuit.ssDefaultRevision=1;editorChanged();
}
function eg1164MeasuredStart(){
 const s=extractCircuit(),parts=eg1164CompensationParts(),ss=eg1164RoleParts('C6'),cp=eg1164RoleParts('C10'),vin=eg1164RoleParts('VIN'),load=eg1164RoleParts('LOAD');
 if(!parts||ss.length!==1||cp.length!==1||vin.length!==1||load.length!==1||s.loadConductance)throw Error('实测工况入口需要单个VIN、电流负载、SS及CP电容；自定义支路请在原理图修改');
 const key=CHIP_STORAGE_PREFIX+'-before-measured-start-20261201';
 localStorage.setItem(key,JSON.stringify(circuit));
 eg1164SetCompensation('original');vin[0].value=15;load[0].value=0;ss[0].value=.01;cp[0].value=.00022;
 document.getElementById('sd1164').value=0;circuit.ssDefaultRevision=1;document.getElementById('duration1164').value=.03;
 EG1164_MODEL.ampMode='limited';EG1164_MODEL.inputRiseMs=1;
 circuit.startupTrial1164={ampMode:'limited',inputRiseMs:1};
 document.getElementById('assumption1164_inputRiseMs').value=1;
 scopeMode1164='startup';activeChannels.clear();['SS','ERRO','CP','K'].forEach(k=>activeChannels.add(k));
 editorChanged();run1164();
}
function installEG1164Compensation(){
 const box=document.createElement('section');box.className='sub';box.innerHTML='<label class="row">补偿对照<select id="compensation1164" style="max-width:145px"><option value="recommended">模型补偿</option><option value="original">方案原图</option><option value="custom" disabled>自定义</option></select></label><p id="compensationInfo1164" style="font-size:12px;color:#627a8e;line-height:1.7"></p><label class="row">运放响应<select id="ampResponse1164" style="max-width:145px"><option value="legacy">旧环路拟合</option><option value="limited">限流运放试验</option></select></label><button id="measuredStart1164">载入实测启动工况</button><p style="font-size:12px;color:#627a8e;line-height:1.7">15V／空载，SS 10nF，原图补偿，限流运放试验；CP暂取220pF。VIN上升时间暂设1ms（估算，填0可对照理想阶跃）。20µA保持，尚未实测标定。</p>';
 const sd=document.getElementById('sd1164').closest('.row');
 const rise=document.getElementById('assumption1164_inputRiseMs').closest('label');
 sd.before(rise,box);
 rise.title='从零线性升至设定电压，默认 1 ms 为估算值，0 表示理想阶跃';
 // Migrate only the untouched original compensation. Custom circuits/values,
 // and an explicit choice to compare the original, remain exactly as saved.
 try{const reference=syncTypical({compensation:'original'}),keys=['type','value','capKind','mosKind','model','rds','qg','dcr','isat','vbe'];
 const unchanged=circuit.parts.length===reference.parts.length&&reference.parts.every(p=>{let q=circuit.parts.find(q=>q.id===p.id);return q&&keys.every(k=>q[k]===p[k])});
 if(!circuit.compensationChoice&&unchanged&&eg1164CompensationChoice()==='original'){
  const key=CHIP_STORAGE_PREFIX+'-before-loop-fix-20261201';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(circuit));
  eg1164SetCompensation('recommended');editorChanged();
 }}catch(e){document.getElementById('compensationInfo1164').textContent=e.message}
 try{upgradeEG1164SS()}catch(e){document.getElementById('compensationInfo1164').textContent=e.message}
 document.getElementById('measuredStart1164').onclick=()=>{try{eg1164MeasuredStart()}catch(e){document.getElementById('compensationInfo1164').textContent=e.message}};
 document.getElementById('ampResponse1164').onchange=e=>{EG1164_MODEL.ampMode=e.target.value;circuit.startupTrial1164={ampMode:EG1164_MODEL.ampMode,inputRiseMs:EG1164_MODEL.inputRiseMs};editorChanged();run1164()};
 document.getElementById('compensation1164').onchange=e=>{try{eg1164SetCompensation(e.target.value);editorChanged();run1164()}catch(err){document.getElementById('compensationInfo1164').textContent=err.message}};
 refreshEG1164Compensation();
}
