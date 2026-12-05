const {smartTableAttrs:p2SmartTableAttrs,smartTableHead:p2SmartTableHead} = window.basmahTableLayout;
// One report layout shared by on-screen preview, individual print, and full export.
function p2IsEmptyPrintValue(value){return ['—','-','غير محدد','اختر'].includes(String(value||'').trim())}
function p2TabularReport(html){
 const root=document.createElement('template');root.innerHTML=html;
 function table(){const t=document.createElement('table');t.className='report-content-table';const body=document.createElement('tbody');t.append(body);return [t,body]}
 for(const dl of root.content.querySelectorAll('dl')){
  const [t,body]=table(),fields=[...dl.children].map(field=>({field,dt:field.querySelector('dt'),dd:field.querySelector('dd')})).filter(x=>x.dt&&x.dd&&(window.p2PrintShowEmpty||!p2IsEmptyPrintValue(x.dd.textContent)));
  let compact=[];
  const flushCompact=()=>{if(!compact.length)return;const row=document.createElement('tr');for(const item of compact){const heading=document.createElement('th'),cell=document.createElement('td');heading.scope='row';heading.innerHTML=item.dt.innerHTML;cell.innerHTML=item.dd.innerHTML;row.append(heading,cell)}body.append(row);compact=[]};
  for(const item of fields){const text=(item.dd.textContent||'').trim(),long=item.field.classList.contains('field-indicator')||text.length>105||item.dd.querySelector('table,ul,ol,figure,img,textarea');if(long){flushCompact();const row=document.createElement('tr'),heading=document.createElement('th'),cell=document.createElement('td');heading.scope='row';heading.innerHTML=item.dt.innerHTML;cell.colSpan=3;cell.innerHTML=item.dd.innerHTML;row.append(heading,cell);body.append(row)}else{compact.push(item);if(compact.length===2)flushCompact()}}
  flushCompact();
  if(body.children.length)dl.replaceWith(t);else dl.remove();
 }
 for(const grid of root.content.querySelectorAll('.basic-print-grid')){
  const [t,body]=table();let pair=[];const flush=()=>{if(!pair.length)return;const row=document.createElement('tr');for(const item of pair){const heading=document.createElement('th'),cell=document.createElement('td');heading.scope='row';heading.innerHTML=item.label.innerHTML;cell.innerHTML=item.value.innerHTML;row.append(heading,cell)}body.append(row);pair=[]};for(const item of grid.children){const label=item.querySelector('b'),value=item.querySelector('p');if(!label||!value||p2IsEmptyPrintValue(value.textContent))continue;pair.push({label,value});if(pair.length===2)flush()}flush();if(body.children.length)grid.replaceWith(t);else grid.remove();
 }
 for(const parent of root.content.querySelectorAll('section,article,div')){
  for(const p of [...parent.children].filter(node=>node.matches('p')&&!node.closest('table,header,footer,figcaption,.p2-strategic-print'))){
   const [t,body]=table(),row=document.createElement('tr'),cell=document.createElement('td');cell.colSpan=4;cell.innerHTML=p.innerHTML;row.append(cell);body.append(row);p.replaceWith(t);
  }
 }
 // School identity reports are wide, but their original two-cell rows leave
 // one field per line and can push the last row onto a nearly empty page.
 // Pair adjacent label/value rows while retaining every value and badge.
 for(const section of root.content.querySelectorAll('.school-data-document')){
  section.dataset.reportOrientation='landscape';
  const source=section.querySelector('.school-data-table tbody');
  if(!source)continue;
  const entries=[...source.rows].map(row=>({label:row.querySelector('th'),value:row.querySelector('td')})).filter(item=>item.label&&item.value);
  source.replaceChildren();
  for(let i=0;i<entries.length;i+=2){
   const row=document.createElement('tr');
   for(const item of entries.slice(i,i+2)){
    const label=document.createElement('th'),value=document.createElement('td');
    label.scope='row';label.innerHTML=item.label.innerHTML;value.innerHTML=item.value.innerHTML;
    row.append(label,value);
   }
   source.append(row);
  }
 }
 for(const section of root.content.querySelectorAll('.domain-print-section,.plan-print-page,.p2-print-section')){
  const wide=section.classList.contains('school-data-document')||!!section.querySelector('.p2-followup-print-table')||[...section.querySelectorAll('table:not(.report-content-table)')].some(t=>[...t.rows].some(row=>row.cells.length>4));
  section.dataset.reportOrientation=wide?'landscape':'portrait';
 }
 return root.innerHTML;
}
const tableBaseWrap=p2PrintWrap,tableBaseTemplate=templateDocument,tableBaseSchool=schoolDataDocument;
p2PrintWrap=function(...args){return p2TabularReport(tableBaseWrap(...args))};
templateDocument=function(...args){return p2TabularReport(tableBaseTemplate(...args))};
schoolDataDocument=function(...args){return p2TabularReport(tableBaseSchool(...args))};
// Keep short textarea values vertically centered without changing the value itself.
function p2CenterTextareas(root=document){
 for(const field of root.querySelectorAll('textarea')){
  if(field.matches('[data-strategic-text]')||!field.getClientRects().length)continue;
  const css=getComputedStyle(field),mirror=document.createElement('div');mirror.style.cssText='position:fixed;visibility:hidden;pointer-events:none;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:content-box;';
  mirror.style.width=Math.max(1,field.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight))+'px';mirror.style.font=css.font;mirror.style.lineHeight=css.lineHeight;mirror.style.letterSpacing=css.letterSpacing;mirror.textContent=(field.value||field.placeholder||' ')+'\n';document.body.append(mirror);
  const textHeight=Math.max(parseFloat(css.lineHeight)||24,mirror.getBoundingClientRect().height-(parseFloat(css.lineHeight)||24));mirror.remove();
  const padding=Math.max(12,(field.clientHeight-textHeight)/2);field.style.paddingTop=padding+'px';field.style.paddingBottom=padding+'px';
 }
}
document.addEventListener('input',e=>{if(e.target.matches('textarea'))p2CenterTextareas(e.target.parentElement)});
let tableLayoutFrame;
const tableLayoutObserver=new MutationObserver(()=>{cancelAnimationFrame(tableLayoutFrame);tableLayoutFrame=requestAnimationFrame(()=>p2CenterTextareas(document.querySelector('#app')||document))});
tableLayoutObserver.observe(document.querySelector('#app'),{childList:true,subtree:true});
window.addEventListener('resize',()=>p2CenterTextareas());
