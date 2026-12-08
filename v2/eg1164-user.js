// Customer adapter: fixed topology, same solver and scope, editable part values.
(()=>{
 const svg=document.getElementById('editor'),inspector=document.querySelector('.inspector');if(!svg)return;
 const css=document.createElement('style');css.textContent='.toolbar,.schematic-color-key,#restoreDraft{display:none!important}.customer1164-note{font-size:12px;color:#805c18;padding:10px 14px;background:#fff6df;border:1px solid #e8d3a0;border-radius:6px}';document.head.append(css);
 let note=document.createElement('p');note.className='customer1164-note';note.textContent='EG1164试验模型 · 双击器件修改参数，修改后点击运行。可切换原图／模型补偿对照，原图的功率器件和反馈分压保持；补偿定值尚未经实物确认。';document.querySelector('h1').after(note);
 const show=(id,event)=>{let p=circuit.parts.find(p=>p.id===id);if(!p||['J','G'].includes(p.type))return;selected=id;renderEditor();inspector.style.display='flex';inspector.style.left=Math.max(8,Math.min(event.clientX,innerWidth-660))+'px';inspector.style.top=Math.max(8,Math.min(event.clientY,innerHeight-260))+'px'};
 let pan=null,last=null;
 svg.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.stopImmediatePropagation();pan={x:e.clientX,y:e.clientY,view:{...view},id:e.target.closest('[data-part]')?.dataset.part||e.target.closest('[data-label-part]')?.dataset.labelPart,moved:false};svg.setPointerCapture(e.pointerId)},true);
 svg.addEventListener('pointermove',e=>{if(!pan)return;e.stopImmediatePropagation();let dx=e.clientX-pan.x,dy=e.clientY-pan.y;pan.moved||=Math.hypot(dx,dy)>4;if(pan.moved){let rect=svg.getBoundingClientRect();view.x=pan.view.x-dx*view.w/rect.width;view.y=pan.view.y-dy*view.h/rect.height;applyView()}},true);
 svg.addEventListener('pointerup',e=>{if(!pan)return;e.stopImmediatePropagation();let click=pan;pan=null;if(!click.moved&&click.id){if(last?.id===click.id&&Date.now()-last.time<500){show(click.id,e);last=null}else last={id:click.id,time:Date.now()}}},true);
 svg.addEventListener('dblclick',e=>{e.preventDefault();e.stopImmediatePropagation();let id=e.target.closest('[data-part]')?.dataset.part||e.target.closest('[data-label-part]')?.dataset.labelPart;if(id)show(id,e)},true);
 svg.addEventListener('contextmenu',e=>{e.preventDefault();e.stopImmediatePropagation()},true);
 svg.addEventListener('keydown',e=>{if(e.target===svg){e.preventDefault();e.stopImmediatePropagation()}},true);
})();
