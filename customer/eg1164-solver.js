// SI units internally. Gate traces use the actual integration switch states.
const EG1164_MODEL={cpLow:1.35,cpHigh:3.75,ssUa:3,reference:3.2,controlRail:4.3,ampUa:20,ampGainDb:75,ampMode:'legacy',inputRiseMs:0,ampGbw:3370.5265611263876,ampZero:100,ampPole2:4607.101011871625,dead:200e-9,runCurrent:.008,bodyDrop:.7,bootDrop:.35,bootResistance:2,gateThreshold:3,gateChargeVoltage:10};
function eg1164Initial(){return {t:0,i:0,vc:0,vcc:0,boot:0,ss:0,en:false,run:false,amp:null,erro:0,fb:0,lowSideEstablished:false,cycles:0}}
function eg1164CP(phase,m=EG1164_MODEL){let k=1/21;return phase<k?m.cpHigh-(m.cpHigh-m.cpLow)*phase/k:m.cpLow+(m.cpHigh-m.cpLow)*(phase-k)/(1-k)}
// SS and ERRO enter the same PWM comparator: the lower voltage wins.
// The complementary drive pair then receives duty limiting and dead time.
function eg1164PWMTiming(erro,ss,fs,m=EG1164_MODEL){
 const T=1/fs,dead=m.dead,control=Math.min(ss,erro),ratio=Math.max(0,Math.min(.9,(control-m.cpLow)/(m.cpHigh-m.cpLow)));
 let lowStart=(1-ratio)/21*T+dead,lowEnd=(1+20*ratio)/21*T,highStart=lowEnd+dead,highEnd=lowStart-dead;
 if(ratio===0){lowStart=T;lowEnd=0;highStart=0;highEnd=T}
 return {control,ratio,lowStart,lowEnd,highStart,highEnd};
}
function eg1164Step(s,state,dt,lo,ho,load,m=EG1164_MODEL){
 const esr=s.esr*.001,oldI=state.i,oldV=state.vc,L=s.L*(Number.isFinite(s.isat)?Math.max(.2,1/(1+(Math.abs(oldI)/s.isat)**8)):1);
 // Backward-Euler L/C companion models; rectifying intervals solve a coupled
 // 2x2 MNA system. The output receives inductor current only in that path.
 let solvePath=(high,drop=0)=>{let r=s.rL+(high?s.rHigh:s.rLow+s.rsh),a=1+dt/L*(r+(high?esr:0)),b=high?dt/L:0,c=high?-dt/s.C:0;
  let x=oldI+dt/L*(s.vin+(high?esr*load-drop:drop)),y=oldV-dt/s.C*load,det=a-b*c;return {i:(x-b*y)/det,vc:(a*y-c*x)/det};};
 let path,diode=false,high=false;
 if(lo)path=solvePath(false);else if(ho){path=solvePath(true);high=true}
 else if(oldI>0||s.vin>oldV+m.bodyDrop){path=solvePath(true,m.bodyDrop);high=true;diode=true;if(path.i<0){path={i:0,vc:Math.max(0,oldV-dt/s.C*load)};high=false}}
 else if(oldI<0){path=solvePath(false,m.bodyDrop);diode=true;if(path.i>0)path={i:0,vc:Math.max(0,oldV-dt/s.C*load)}}
 else path={i:0,vc:Math.max(0,oldV-dt/s.C*load)};
 // A current sink cannot extract energy from an empty output capacitor.
 if(path.vc<0){path.vc=0;load=high?Math.max(0,path.i):0}
 state.i=path.i;state.vc=path.vc;let io=high?path.i:0,vout=Math.max(0,path.vc+esr*(io-load));
 let sw=lo?path.i*(s.rLow+s.rsh):ho?vout+path.i*s.rHigh:high?vout+m.bodyDrop:oldI<0?-m.bodyDrop:s.vin;
 return {i:state.i,vout,sw,rect:io,load,diode,capCurrent:io-load};
}
function eg1164Cycle(s,state,{steps=96,record=false,settings=EG1164_MODEL}={}){
 const m=settings,T=1/s.fs,dead=m.dead;
 if(m.ampMode!==undefined&&!['limited','legacy'].includes(m.ampMode))throw Error('未知运放响应模型');
 // A specified source ramp acts on the actual circuit and VCC supply. It is
 // not an ERRO waveform correction. Zero retains the ideal-step comparison.
 const vin=s.vin*Math.min(1,(state.t+T*.5)/Math.max((m.inputRiseMs??0)*.001,1e-30));
 s={...s,vin};
 let wasReady=state.run&&state.en&&s.sd<3;let supplyLoad=(wasReady?m.runCurrent:50e-6)+(wasReady?(state.gateCharge??0)*s.fs:0),asymptote=s.vin-s.startR*supplyLoad;
 state.vcc=Math.max(0,asymptote+(state.vcc-asymptote)*Math.exp(-T/(s.startR*s.cvcc)));
 if(state.vcc<3.6||state.vcc>20)state.run=false;else if(state.vcc>=3.65)state.run=true;
 let enLoad=state.en?0:18e-6,en=(state.vcc/s.enUpper-enLoad)/(1/s.enUpper+1/s.enBottom);state.en=en>=1.2;
 let ready=state.run&&state.en&&s.sd<3;if(!ready)state.lowSideEstablished=false;
 if(ready){state.ss=Math.min(m.controlRail,state.ss+T*m.ssUa*1e-6/s.ssCap);let a=eg1164ErrorAmp(s.ampNetwork,state.amp,state.averageVout??state.vc,T,{supply:m.controlRail,sourceUa:m.ampUa,sinkUa:m.ampUa,gainDb:m.ampGainDb,gbw:m.ampMode==='limited'?0:m.ampGbw,zero:m.ampZero,pole2:m.ampPole2});state.feedbackLoad=a.portCurrent;state.amp=a.state;state.erro=a.voltage;state.fb=a.fb}else{state.ss=0;state.erro=0;state.fb=state.vc/(1+s.rt/s.rb);state.amp=null;state.feedbackLoad=state.vc/((s.rt+s.rb)*1000)}
 const {ratio,lowStart,lowEnd,highStart,highEnd}=eg1164PWMTiming(state.erro,state.ss,s.fs,m);
 // Insert gate events explicitly so even the 200 ns dead times are solved.
 let times=new Set([0,T,Math.min(lowStart,T),Math.max(0,lowEnd),Math.min(T,highStart),Math.max(0,highEnd)]);for(let i=1;i<steps;i++)times.add(T*i/steps);times=[...times].sort((a,b)=>a-b);
 let samples=[],lowTrip=false,highTrip=ratio===0?false:(state.highTrip??false),peak=-Infinity,valley=Infinity,sumI=0,sumV=0,sumOut=0,loTime=0,hoTime=0,gateCharge=0;
 for(let k=0;k<times.length-1;k++){
  let t=times[k],dt=times[k+1]-t,phase=(t+dt*.5)/T,cp=ready?eg1164CP(phase,m):0,emitter=ready?Math.max(0,Math.min(cp-s.vbe,m.reference-.2)):0,sense=(state.i*s.rsh*s.r24+emitter*s.r6)/(s.r6+s.r24);
  if(t>=highStart&&times[k-1]<highStart){highTrip=false}
  let lo=ready&&t>=lowStart&&t<lowEnd&&!lowTrip,ho=ready&&state.lowSideEstablished&&(t>=highStart||t<highEnd)&&!highTrip&&state.boot>3;
  if(lo&&sense>=.18){lowTrip=true;lo=false}
  // The block diagram comparator trips when SDHIN exceeds VS+180mV.
  // With this boost connection positive VDS detects reverse current.
  if(ho&&-state.i*s.rHigh>=.18){highTrip=true;ho=false}
  if(lo&&!state.previousLo)gateCharge+=s.qLow;
  if(ho&&!state.previousHo){state.boot=Math.max(0,state.boot-s.qHigh/s.cboot);gateCharge+=s.qHigh}
  state.previousLo=lo;state.previousHo=ho;
  state.boot=Math.max(0,state.boot-50e-6*dt/s.cboot);
  state.gates??={};
  const gatePath=(mos,on,voltage)=>{let conductance=0;for(let p of mos){let old=state.gates[p.id]??0,tau=Math.max(1e-12,(on?p.onR:p.offR)*p.qg/m.gateChargeVoltage),v=(on?voltage:0)+(old-(on?voltage:0))*Math.exp(-dt/tau);state.gates[p.id]=v;if(v>m.gateThreshold)conductance+=1/p.rds}return conductance};
  let gl=gatePath(s.lowMos??[{id:'QL',rds:s.rLow,qg:s.qLow,onR:15,offR:2}],lo,state.vcc),gh=gatePath(s.highMos??[{id:'QH',rds:s.rHigh,qg:s.qHigh,onR:15,offR:2}],ho,state.boot);
  if(gl&&gh)throw Error('驱动参数导致上下MOS交叠导通，请检查栅极电阻/电荷及死区');
  let plant=gl||gh?{...s,rLow:gl?1/gl:s.rLow,rHigh:gh?1/gh:s.rHigh}:s;
  let externalLoad=Math.max(0,s.constantLoad+s.loadConductance*state.vc),feedbackLoad=state.feedbackLoad??state.vc/((s.rt+s.rb)*1000),q=eg1164Step(plant,state,dt,gl>0,gh>0,externalLoad+feedbackLoad,m),lcs=((gl>0||(!gh&&q.sw<0)?q.i:0)*s.rsh*s.r24+emitter*s.r6)/(s.r6+s.r24);
  q.load=Math.min(externalLoad,Math.max(0,q.load-feedbackLoad));
  const bootTarget=Math.max(0,state.vcc-m.bootDrop-q.sw);if(gl>0&&bootTarget>state.boot)state.boot+=(bootTarget-state.boot)*(1-Math.exp(-dt/(m.bootResistance*s.cboot)));
  if(gl>0&&state.boot>3)state.lowSideEstablished=true;
  if(record)samples.push({t:state.t+t+dt,...q,vin,lo:lo?state.vcc:0,ho:ho?state.boot:0,vcc:state.vcc,boot:state.boot,cp,ss:state.ss,erro:state.erro,fb:state.fb,reference:ready?m.reference:0,en,lcs,hcs:q.vout-q.sw,lowTrip,highTrip,run:ready});
  peak=Math.max(peak,q.i);valley=Math.min(valley,q.i);sumI+=q.i*dt;sumV+=q.vout*dt;sumOut+=q.rect*dt;if(lo)loTime+=dt;if(ho)hoTime+=dt;
 }
 state.averageVout=sumV/T;state.gateCharge=gateCharge;state.highTrip=highTrip;state.t+=T;state.cycles++;if(![state.i,state.vc,state.vcc,state.boot].every(Number.isFinite))throw Error('升压求解未收敛');
 return {samples,peak,valley,i:sumI/T,v:sumV/T,rect:sumOut/T,lowDuty:loTime/T,highDuty:hoTime/T,lowTrip,highTrip,ready,erro:state.erro,ss:state.ss,vcc:state.vcc,en,run:ready};
}
function eg1164Simulate(s,{seconds=.1,steps=96,settings=EG1164_MODEL,initial=null,keepCycles=16,envelopePoints=2000}={}){
 let state=initial?structuredClone(initial):eg1164Initial(),cycles=Math.ceil(seconds*s.fs),stride=Math.max(1,Math.floor(cycles/envelopePoints)),envelope=[],samples=[],last;
 for(let k=0;k<cycles;k++){last=eg1164Cycle(s,state,{steps,record:k>=cycles-keepCycles,settings});if(k%stride===0||k===cycles-1)envelope.push({t:state.t,...last,samples:undefined,vc:state.vc,boot:state.boot,fb:state.fb});if(last.samples.length)samples.push(...last.samples)}
 return {state,last,envelope,samples,settings:{...settings},seconds:state.t};
}
