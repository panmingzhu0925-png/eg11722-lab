// Reference: EG1164 application schematic, page 6; schematic values take priority over BOM.
function syncTypical({compensation='recommended'}={}){
 const parts=[],wires=[],routes={},wireWidths={};
 const add=(id,type,value,x,y,vertical=false,extra={})=>{parts.push({id,type,value,x,y,vertical,...extra});return id};
 const w=(a,b,route=[],power=false)=>{if(wires.some(w=>w[0]===a&&w[1]===b||w[0]===b&&w[1]===a))return;wires.push([a,b]);routes[a+'|'+b]=route.map(([x,y])=>({x,y}));if(power)wireWidths[a+'|'+b]=4};
 const j=(id,x,y)=>add(id,'J',0,x,y),g=(key,x,y)=>{let id='G'+parts.filter(p=>p.type==='G').length;add(id,'G',0,x,y);w(key,id+'.a')};
 add('VIN','V',12,80,500,true);add('U1','U',0,400,1140);
 add('L1','L',47,590,420,false,{dcr:.008,isat:45});
 for(let [id,x,y]of [['Q1',1000,240],['Q2',1300,240],['Q3',1000,600],['Q4',1300,600]])add(id,'Q',0,x,y,false,{mosKind:'N',model:'AP90N04K',rds:.006,qg:35e-9});
 add('R7','R',.003,1300,800,true);
 for(let [id,v,x,y]of [['C7',1000,220,500],['C13',1000,360,500],['C8',1,490,500],['C1',470,1480,240],['C5',470,1630,240],['C2',1,1770,240]])add(id,'C',v,x,y,true,{capKind:v>10?'electrolytic':'ceramic'});
 add('LOAD','I',10,1910,240,true);
 j('JIN',80,420);j('JSW',1000,420);j('JSW2',1300,420);j('JOUT',1300,120);j('JSH',1300,720);
 w('VIN.a','JIN.a',[],true);w('JIN.a','L1.a',[],true);w('L1.b','JSW.a',[],true);w('JSW.a','JSW2.a',[],true);
 w('JSW.a','Q1.S',[],true);w('JSW.a','Q3.D',[],true);w('JSW2.a','Q2.S',[],true);w('JSW2.a','Q4.D',[],true);
 w('Q1.D','JOUT.a',[[1000,120]],true);w('Q2.D','JOUT.a',[],true);w('Q3.S','JSH.a',[[1000,720]],true);w('Q4.S','JSH.a',[],true);w('JSH.a','R7.a',[],true);
 for(let id of ['C7','C13','C8']){let p=parts.find(p=>p.id===id);w(id+'.a','JIN.a',[[p.x,420]],true);g(id+'.b',p.x,590)}
 for(let id of ['C1','C5','C2','LOAD']){let p=parts.find(p=>p.id===id);w(id+'.a','JOUT.a',[[p.x,120]],true);g(id+'.b',p.x,330)}
 g('VIN.b',80,590);g('R7.b',1300,870);
 // Four separate gate networks: 15 ohm turn-on, diode + 2 ohm turn-off.
 for(let [qid,rid,di,rf,x,y,drive]of [['Q1','R1','D1','R4',840,240,'HO'],['Q2','R16','D4','R8',1140,240,'HO'],['Q3','R11','D5','R12',840,600,'LO'],['Q4','R22','D6','R19',1140,600,'LO']]){
  add(rid,'R',15,x,y);add(di,'D',0,x+40,y-80,false,{model:'1N4148',angle:180});add(rf,'R',2,x-60,y-80);
  let bus='J'+drive; if(!parts.some(p=>p.id===bus))j(bus,drive==='HO'?690:730,drive==='HO'?170:520);
  w('U1.'+drive,bus+'.a',drive==='HO'?[[690,860]]:[[730,1340]]);
  w(bus+'.a',rid+'.a',[[x-115,drive==='HO'?170:520],[x-115,y]]);w(rid+'.b',qid+'.G');
  w(rid+'.a',rf+'.a',[[x-115,y-80]]);w(rf+'.b',di+'.b');w(di+'.a',qid+'.G',[[x+115,y-80],[x+115,y]]);
 }
 add('R2','R',10,80,760,true);add('C9','C',10,790,1140,true,{capKind:'electrolytic'});
 w('R2.a','JIN.a',[[80,680]]);w('R2.b','U1.VCC',[[80,1180]]);w('U1.VCC','C9.a',[[790,1180],[790,1105]]);g('C9.b',790,1230);
 add('D2','D',0,650,960,false,{model:'SS14'});add('C4','C',1,790,960,true,{capKind:'ceramic'});
 w('U1.VCC','D2.a',[[595,1180],[595,960]]);w('D2.b','U1.VB');w('U1.VB','C4.a',[[790,940]]);w('C4.b','U1.VS',[[790,1020]]);w('U1.VS','JSW.a',[[910,1020],[910,420]]);
 add('R3','R',51000,1430,1000,true);w('JOUT.a','R3.a',[[1400,120],[1400,900],[1430,900]]);w('R3.b','U1.SDHIN',[[1430,1100]]);
 add('R6','R',10000,1120,1420);w('U1.SDLIN','R6.a');w('R6.b','JSH.a',[[1360,1420],[1360,720]]);
 add('Q5','T',0,930,1540,false,{model:'S8050',vbe:.65});add('R24','R',200000,1120,1580);w('Q5.E','R24.a');w('R24.b','R6.a',[[1210,1580],[1210,1460],[1085,1460]]);
 w('Q5.C','U1.REF3V3',[[930,830],[160,830],[160,860]]);w('Q5.B','U1.CP',[[870,1540],[870,1620],[180,1620],[180,1260]]);
 for(let [id,v,x,y,pin]of [['C3',.1,140,860,'REF3V3'],['C6',.01,140,1100,'SS'],['C10',.00027,140,1260,'CP']]){add(id,'C',v,x,y,false,{capKind:'ceramic'});w(id+'.b','U1.'+pin);g(id+'.a',60,y+50)}
 add('R20','R',100000,80,950,true);add('R21','R',20000,80,1050,true);w('R20.a','U1.VCC',[[10,915],[10,1180]]);w('R20.b','U1.EN',[[80,940]]);w('R20.b','R21.a');g('R21.b',80,1140);
 for(let pin of ['SD','VSS','COM'])g('U1.'+pin,pin==='COM'?600:180,pins(parts.find(p=>p.id==='U1'))[pin][1]+1190);
 add('R15','R',200000,1740,1180,true);add('R18','R',10000,1740,1390,true);w('R15.a','JOUT.a',[[1740,1030],[1990,1030],[1990,120]]);w('R15.b','R18.a');w('R15.b','U1.FB',[[1740,1490],[200,1490],[200,1420]]);g('R18.b',1740,1480);
 add('R14','R',47000,350,1530);add('C11','C',.01,230,1530);add('C11B','C',.001,350,1610);
 w('U1.ERRO','C11.a',[[180,1340],[180,1530]]);w('C11.b','R14.a');w('R14.b','U1.FB',[[450,1530],[450,1490],[200,1490],[200,1420]]);w('C11B.a','C11.a',[[180,1610],[180,1530]]);w('C11B.b','R14.b',[[450,1610],[450,1530]]);
 add('R13','R',10000,1880,1180,true);add('C12','C',.001,1880,1300,true);w('R13.a','R15.a',[[1880,1080],[1740,1080]]);w('R13.b','C12.a');w('C12.b','R15.b',[[1880,1270],[1740,1270]]);
 let values=EG1164_COMPENSATION[compensation];if(!values)throw Error('未知补偿方案');for(let [id,key]of [['R14','seriesR'],['C11','seriesC'],['C11B','parallelC'],['R13','feedR'],['C12','feedC']])parts.find(p=>p.id===id).value=values[key];
 return {chip:'EG1164',schemaVersion:1,parts,wires,routes,wireWidths,compensationChoice:compensation,ssDefaultRevision:1};
}
function upgradeCircuitEN(c){return c}
function typicalControls(){return {vin:12,load:10,ind:47,cap:941,esr:15,rt:200,rb:10,rs:3,junctionTemp:25}}
loadPreset=function(){remember();circuit=syncTypical();selected=null;extraId=200;renderEditor();if(typeof fitCircuitView==='function')fitCircuitView()};

let eg1164Roles={},eg1164Netlist;
function eg1164RoleParts(role){return circuit.parts.filter(p=>(eg1164Roles[role]??[role]).includes(p.id))}
function eg1164Part(role){return eg1164RoleParts(role)[0]}
extractCircuit=function(){
 const parent=new Map,find=k=>{if(!parent.has(k))parent.set(k,k);if(parent.get(k)!==k)parent.set(k,find(parent.get(k)));return parent.get(k)},join=(a,b)=>parent.set(find(a),find(b));
 const ids=new Set;for(let p of circuit.parts){if(ids.has(p.id))throw Error('位号重复：'+p.id);ids.add(p.id);for(let pin of Object.keys(pins(p)))find(p.id+'.'+pin);if(['R','L','C','V','I'].includes(p.type)&&(!Number.isFinite(p.value)||(['V','I'].includes(p.type)?p.value<0:p.value<=0)))throw Error(p.id+'参数无效')}
 for(let w of circuit.wires){if(w.length!==2||w.some(k=>!parent.has(k)))throw Error('导线端点不存在');join(...w)}let grounds=circuit.parts.filter(p=>p.type==='G');grounds.slice(1).forEach(p=>join(grounds[0].id+'.a',p.id+'.a'));
 const all=t=>circuit.parts.filter(p=>p.type===t),one=(p,msg)=>{if(p.length!==1)throw Error(msg);return p[0]},u=one(all('U'),'需要一个EG1164'),node=(p,k)=>find(p.id+'.'+k),n=k=>node(u,k),g=n('COM');
 if(n('VSS')!==g)throw Error('VSS需接COM');if(n('SD')!==g)throw Error('本版本SD需接COM；可在运行区单独测试SD关断');
 const roles={},used=new Set([u.id,...grounds.map(p=>p.id),...all('J').map(p=>p.id)]),take=(r,p)=>{roles[r]=p.map(q=>q.id);p.forEach(q=>used.add(q.id));return p},between=(p,a,b)=>node(p,'a')===a&&node(p,'b')===b||node(p,'a')===b&&node(p,'b')===a;
 // Reduce resistor series/parallel chains without crossing semiconductor/control terminals.
 const keep=new Set([g,...Object.keys(pins(u)).map(n)]);for(let p of circuit.parts.filter(p=>['Q','T','V','I','L','D','C'].includes(p.type)))Object.keys(pins(p)).forEach(k=>keep.add(node(p,k)));
 let edges=all('R').map(p=>({a:node(p,'a'),b:node(p,'b'),value:p.value,parts:[p]}));if(edges.some(e=>e.a===e.b))throw Error('电阻被短接');
 for(let changed=true;changed;){changed=false;outer:for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){let a=edges[i],b=edges[j];if(a.a===b.a&&a.b===b.b||a.a===b.b&&a.b===b.a){edges[i]={...a,value:1/(1/a.value+1/b.value),parts:[...a.parts,...b.parts]};edges.splice(j,1);changed=true;break outer}}if(changed)continue;for(let k of new Set(edges.flatMap(e=>[e.a,e.b]))){let es=edges.filter(e=>e.a===k||e.b===k);if(keep.has(k)||es.length!==2)continue;let [a,b]=es;edges=edges.filter(e=>e!==a&&e!==b);edges.push({a:a.a===k?a.b:a.a,b:b.a===k?b.b:b.a,value:a.value+b.value,parts:[...a.parts,...b.parts]});changed=true;break}}
 const edge=(a,b)=>edges.find(e=>e.a===a&&e.b===b||e.a===b&&e.b===a),res=(r,a,b,required=true)=>{let e=edge(a,b);if(!e&&required)throw Error('缺少电阻支路 '+r);take(r,e?.parts??[]);return e?.value??0},cap=(r,a,b,required=true)=>{let ps=all('C').filter(p=>between(p,a,b));if(!ps.length&&required)throw Error('缺少电容 '+r);if(ps.some(p=>capacitorKind(p)==='electrolytic'&&node(p,'a')!==a))throw Error(r+'电解电容极性反接');take(r,ps);return ps.reduce((s,p)=>s+p.value*1e-6,0)};
 const gates=name=>all('Q').filter(p=>node(p,'G')===n(name)||edge(node(p,'G'),n(name))),high=gates('HO'),low=gates('LO');if(!high.length||!low.length||high.some(p=>low.includes(p)))throw Error('HO/LO栅极支路不完整');if([...high,...low].some(p=>(p.mosKind??'N')!=='N'))throw Error('升压功率级需NMOS');take('QH',high);take('QL',low);
 let sw=n('VS'),out=node(high[0],'D'),shunt=node(low[0],'S');if(high.some(p=>node(p,'S')!==sw||node(p,'D')!==out)||low.some(p=>node(p,'D')!==sw||node(p,'S')!==shunt))throw Error('并联MOS漏源或VS接线错误');
 let source=one(all('V').filter(p=>node(p,'b')===g),'输入电源负端需接COM'),vinNode=node(source,'a');take('VIN',[source]);let ind=one(all('L').filter(p=>between(p,vinNode,sw)),'电感需接VIN与开关节点');take('L1',[ind]);if(new Set([vinNode,out,sw,shunt,g]).size!==5)throw Error('功率节点短接');
 let rs=res('R7',shunt,g),rt=res('R15',out,n('FB')),rb=res('R18',n('FB'),g),r6=res('R6',shunt,n('SDLIN')),r3=res('R3',out,n('SDHIN')),startR=res('R2',vinNode,n('VCC')),enUpper=res('R20',n('VCC'),n('EN')),enBottom=res('R21',n('EN'),g);
 let cin=cap('CIN',vinNode,g),cout=cap('COUT',out,g),cvcc=cap('C9',n('VCC'),g),cboot=cap('C4',n('VB'),sw),cp=cap('C10',n('CP'),g)*1e12,ssCap=cap('C6',n('SS'),g);cap('C3',n('REF3V3'),g);
 let boot=one(all('D').filter(p=>node(p,'a')===n('VCC')&&node(p,'b')===n('VB')),'自举二极管方向需VCC→VB');take('D2',[boot]);
 let bjt=one(all('T').filter(p=>node(p,'C')===n('REF3V3')&&node(p,'B')===n('CP')),'斜坡补偿Q5需集电极接REF、基极接CP');take('Q5',[bjt]);let r24=res('R24',node(bjt,'E'),n('SDLIN'));
 for(let [name,qs]of [['HO',high],['LO',low]])for(let p of qs){let gate=node(p,'G'),rg=res('GATE_'+p.id,n(name),gate,gate!==n(name));let ds=all('D').filter(d=>node(d,'a')===gate&&edge(node(d,'b'),n(name)));if(ds.length!==1)throw Error(p.id+'需并联快速关断二极管＋电阻');take('D_'+p.id,ds);p._offR=res('FAST_'+p.id,node(ds[0],'b'),n(name));p._gateR=rg;}
 let loads=all('I').filter(p=>node(p,'a')===out&&node(p,'b')===g);take('LOAD',loads);let rload=res('RLOAD',out,g,false);
 const ampNodes=new Set([n('FB'),n('ERRO')]),ampParts=new Set;for(let changed=true;changed;){changed=false;for(let p of circuit.parts.filter(p=>['R','C'].includes(p.type))){let a=node(p,'a'),b=node(p,'b');if(!ampNodes.has(a)&&!ampNodes.has(b))continue;ampParts.add(p);for(let k of [a,b])if(k!==out&&k!==g&&!ampNodes.has(k)){ampNodes.add(k);changed=true}}}if(ampNodes.size>12)throw Error('补偿网络节点过多');take('COMP',[...ampParts]);let list=[...ampNodes],idx=k=>k===out?-1:k===g?-2:list.indexOf(k),ampNetwork={size:list.length,fb:idx(n('FB')),erro:idx(n('ERRO')),parts:[...ampParts].map(p=>({id:p.id,type:p.type,value:p.type==='C'?p.value*1e-6:p.value,a:idx(node(p,'a')),b:idx(node(p,'b'))}))};
 let unsupported=circuit.parts.filter(p=>!used.has(p.id));if(unsupported.length)throw Error('未支持的独立支路：'+unsupported.map(p=>p.id).join('、'));
 let parallel=qs=>1/qs.reduce((s,p)=>s+1/(p.rds??.006),0);eg1164Roles=roles;eg1164Netlist={find,node,chip:u,sw,out,ground:g,roles};return {vin:source.value,constantLoad:loads.reduce((s,p)=>s+p.value,0),loadConductance:rload?1/rload:0,load:loads.reduce((s,p)=>s+p.value,0)+(rload?1.2*(1+rt/rb)/rload:0),ind:ind.value,L:ind.value*1e-6,rL:ind.dcr??.008,isat:ind.isat??Infinity,cap:cout*1e6,C:cout,cin,esr:Number(el('esr').value),rt:rt/1000,rb:rb/1000,target:1.2*(1+rt/rb),rs:rs*1000,rsh:rs,r6,r3,r24,vbe:bjt.vbe??.65,rHigh:parallel(high),rLow:parallel(low),qHigh:high.reduce((s,p)=>s+(p.qg??35e-9),0),highMos:high.map(p=>({id:p.id,rds:p.rds??.006,qg:p.qg??35e-9,onR:p._gateR,offR:p._offR})),lowMos:low.map(p=>({id:p.id,rds:p.rds??.006,qg:p.qg??35e-9,onR:p._gateR,offR:p._offR})),qLow:low.reduce((s,p)=>s+(p.qg??35e-9),0),cp,fs:18e6/cp,ssCap,cvcc,cboot,startR,enUpper,enBottom,ampNetwork,sd:Number(el('sd1164')?.value??0)};
};
syncSliders=function(k){try{let before=extractCircuit(),v=Number(el(k).value),map={vin:['VIN',1],load:['LOAD',1],ind:['L1',1],cap:['COUT',1],rt:['R15',1000],rb:['R18',1000],rs:['R7',.001]};if(map[k]){let ps=eg1164RoleParts(map[k][0]);if(ps.length===1)ps[0].value=v*map[k][1];else if(before[k]>0)ps.forEach(p=>p.value*=v/before[k])}renderEditor()}catch(err){el('netStatus').textContent=err.message}};
