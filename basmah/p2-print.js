const p2TransparentLogoCache=new Map();
async function p2RemoveConnectedBlackBackground(img){const source=img.currentSrc||img.src;if(p2TransparentLogoCache.has(source)){img.src=p2TransparentLogoCache.get(source);return}const sourceImage=new Image();sourceImage.crossOrigin='anonymous';sourceImage.src=source;await sourceImage.decode();const canvas=document.createElement('canvas');canvas.width=sourceImage.naturalWidth;canvas.height=sourceImage.naturalHeight;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx||!canvas.width||!canvas.height)return;try{ctx.drawImage(sourceImage,0,0);const image=ctx.getImageData(0,0,canvas.width,canvas.height),data=image.data,count=canvas.width*canvas.height,seen=new Uint8Array(count),queue=new Uint32Array(count);let head=0,tail=0;const add=i=>{if(i<0||i>=count||seen[i])return;seen[i]=1;const o=i*4,r=data[o],g=data[o+1],b=data[o+2];if(data[o+3]&&Math.max(r,g,b)<=48&&Math.max(r,g,b)-Math.min(r,g,b)<=24)queue[tail++]=i};const band=Math.max(1,Math.round(Math.min(canvas.width,canvas.height)*.05));for(let y=0;y<band;y++)for(let x=0;x<canvas.width;x++){add(y*canvas.width+x);add((canvas.height-1-y)*canvas.width+x)}for(let x=0;x<band;x++)for(let y=0;y<canvas.height;y++){add(y*canvas.width+x);add(y*canvas.width+canvas.width-1-x)}if(tail<8)return;while(head<tail){const i=queue[head++],x=i%canvas.width;data[i*4+3]=0;if(x)add(i-1);if(x<canvas.width-1)add(i+1);if(i>=canvas.width)add(i-canvas.width);if(i<count-canvas.width)add(i+canvas.width)}ctx.putImageData(image,0,0);const cleaned=canvas.toDataURL('image/png');p2TransparentLogoCache.set(source,cleaned);img.src=cleaned}catch{}}
function p2StageForPrint(){const name=String(school.name||'');if(/ابتدائي/.test(name))return 'ابتدائي';if(/متوسط/.test(name))return 'متوسط';if(/ثانوي/.test(name))return 'ثانوي';return school.basic?.stage||'—'}
function p2PrintHeader(title,metadata='',fallbackOffice=''){const rawOffice=String(school.basic?.educationOffice||'').trim(),officeName=rawOffice.replace(/^(?:الإدارة العامة للتعليم|إدارة التعليم|إدارة تعليم|إدار تعليم)\s*(?:بـ|ب)?\s*/,'').trim()||rawOffice,office=officeName||fallbackOffice;return '<header class="official-letterhead"><div class="letterhead-ministry"><img class="printed-ministry-logo" src="/basmah/ministry-logo.png" alt="شعار وزارة التعليم السعودية"></div><div class="letterhead-school-logo">'+(school.basic?.logoUrl?'<img class="printed-school-logo" src="'+esc(school.basic.logoUrl)+'" alt="شعار المدرسة">':'')+'</div><div class="letterhead-details"><p>المملكة العربية السعودية</p><p>وزارة التعليم</p>'+(office?'<p>الإدارة العامة للتعليم بـ'+esc(office)+'</p>':'')+(school.name?'<p>'+esc(school.name)+'</p>':'')+'</div></header><div class="official-title"><h1>'+esc(title)+'</h1>'+(metadata?'<p>'+metadata+'</p>':'')+'</div>'}
function p2PrintWrap(title,content,domain='management',newPage=false){const theme=domainThemes[domain]||domainThemes.management;return '<section class="domain-print-section p2-print-section"'+(newPage?' data-print-new-page':'')+' style="--domain-color:'+theme.color+';--domain-tint:'+theme.tint+'">'+p2PrintHeader(title)+content+'</section>'}
function p2PrintScores(items){return '<div class="p2-print-scores">'+items.map(({label,value})=>'<div><b>'+esc(label)+'</b><strong>'+(p2Score(value)===null?'—':esc(value)+'٪')+'</strong>'+performanceBadge(value)+'</div>').join('')+'</div>'}
function p2DatePrint(value,label){return String(value??'').trim()?'<p><b>'+esc(label)+':</b> '+esc(value).replace(/\n/g,'<br>')+'</p>':''}
function p2PrintPerformance(type){
 const state=p2State(),v=state.performance[type],style=state.chartSettings.overall||'bars';
 const known=items=>items.filter(item=>p2Score(item.value)!==null);
 const domains=known(Object.entries(p2DomainNames).map(([key,label])=>({label,value:v.domains[key]})));
 const criteria=Object.entries(p2Criteria).map(([domain,items])=>{
  const entries=known(items.map(([key,label])=>({label,value:v.criteria[key]})));
  return entries.length?'<article class="p2-print-block"><h3>'+p2DomainNames[domain]+'</h3>'+p2Chart(entries,style)+'</article>':'';
 }).join('');
 const content=p2DatePrint(v.date,'تاريخ التقويم')+(p2Score(v.overall)!==null?p2Gauge(v.overall):'')+
  (domains.length?'<h2>أداء المدرسة وفق المجالات</h2>'+p2PrintScores(domains)+p2Chart(domains,style):'')+
  (criteria?'<h2>أداء المدرسة وفق المعايير</h2><div class="p2-print-criteria">'+criteria+'</div>':'')+
  p2DatePrint(v.notes,'ملاحظات قراءة النتائج');
 return content?p2PrintWrap('٤. الأداء العام — '+(type==='self'?'التقويم الذاتي':'التقويم الخارجي'),content):'';
}
function p2PrintStakeholders(){
 const state=p2State(),style=state.chartSettings.stakeholders||'horizontal';
 const content=[['learner','استبانة المتعلم'],['parent','استبانة ولي الأمر'],['teacher','استبانة المعلم']].map(([group,title])=>{
  const entries=Object.entries(p2DomainNames).map(([key,label])=>({label,value:state.stakeholders[group][key]})).filter(item=>p2Score(item.value)!==null);
  return entries.length?'<article class="p2-print-block"><h2>'+title+'</h2>'+p2Chart(entries,style)+'</article>':'';
 }).join('');
 return content?p2PrintWrap('٥. آراء أصحاب المصلحة',content):'';
}
function p2PrintSwot(){
  const groups=p2SwotReportGroups();
  const title='تحليل SWOT — '+(school.name||'المدرسة');
  return '<section class="domain-print-section p2-print-section swot-print-report">'+p2PrintHeader(title)+
    '<div class="swot-print-layout" dir="rtl"><div class="swot-landscape">'+p2SwotPrintTable(groups.slice(0,2))+
    p2SwotPrintTable(groups.slice(2))+'</div><div class="swot-portrait">'+groups.map(group=>p2SwotPrintTable([group])).join('')+
    '</div></div></section>';
}
function p2PrintDiagnosis(){
  const domains = Object.keys(p2DomainNames);
  const swot = p2SwotReportGroups();
  const record = p2StrategicRecord();
  const paragraphs = record?.text ? record.text.split(/\n\s*\n/).filter(text => text.trim()) : [];
  const reading = paragraphs.length ? paragraphs.map(text =>
    '<p data-print-split-text>'+esc(text.trim())+'</p>').join('') : '';
  const swotTable = '<article class="swot-print-report p2-diagnosis-swot">'+
    '<div data-print-orientation="landscape">'+p2SwotPrintTable(swot.slice(0,2))+p2SwotPrintTable(swot.slice(2))+'</div>'+
    '<div data-print-orientation="portrait">'+swot.map(group=>p2SwotPrintTable([group])).join('')+'</div></article>';
  return p2PrintWrap('٧. تحليل واقع المدرسة وأولويات التطوير',domains.map(domain=>p2DiagnosisTable(domain,false)).join(''))+
    p2PrintWrap('تحليل واقع المدرسة (SWOT)',swotTable,'management',true)+
    (reading?p2PrintWrap(p2StrategicTitle,'<article class="p2-strategic-print">'+reading+'</article>','management',true):'')+
    (p2Priorities().length?p2PrintWrap('أولويات التطوير العشر',p2PrioritiesPrintHTML(),'management',true):'');
}
function p2GenericPrint(kind,options={}){
  const previous=improvementTemplateKind;
  improvementTemplateKind=kind;
  try{
    const value=templateValue();
    const tpl=document.createElement('template');
    tpl.innerHTML=templateDocument(value,options);
    tpl.content.querySelectorAll('.auto-print-card').forEach((card,index)=>{
      const row=value.rows?.[index];
      if(row?.id)card.insertAdjacentHTML('beforeend','<div data-print-evidence-owner="domain:'+kind+':'+row.id+'"></div>');
    });
    return tpl.innerHTML;
  }finally{improvementTemplateKind=previous}
}
function p2PrintPro(record,kind){return p2PrintWrap('١٢. '+p2Professional[kind].title,'<p>الموعد: '+esc(p2ScheduleText(record.schedule)||'—')+' · حالة السجل: '+esc(p2StatusLabel(record.status)||'مسودة')+'</p><article class="auto-print-card"><dl>'+p2ProFields[kind].map(([key,title])=>'<div class="pair-field '+(['goals','agenda','procedures','decisions','responsibilities','impact','observations','strengths','improvements','recommendations','followup','notes'].includes(key)?'field-indicator':'')+'"><dt>'+title+'</dt><dd>'+esc(record[key]||'—').replace(/\n/g,'<br>')+'</dd></div>').join('')+'</dl></article>'+(kind==='plc'?'<article class="p2-print-block"><h2>المشاركون</h2><table class="p2-priority-table"><thead><tr><th>م</th><th>الاسم</th><th>الصفة</th></tr></thead><tbody>'+(record.participants||[]).map((p,i)=>'<tr><td>'+p2Ar(i+1)+'</td><td>'+esc(p.name)+'</td><td>'+esc(p.role)+'</td></tr>').join('')+'</tbody></table></article>':'')+(kind==='exchange'?'<p><b>مجالات الملاحظة:</b> '+esc((record.observationFocus||[]).join(' · '))+'</p>':'')+'<div data-print-evidence-owner="professional:'+kind+':'+record.id+'"></div>')}
function p2PrintDevelopmentOverview(){const rows=Object.keys(p2Professional).flatMap(kind=>p2State().professional[kind].filter(p2ProPublished).map(record=>({kind,record}))),body=rows.map(({kind,record},i)=>'<tr><td>'+p2Ar(i+1)+'</td><td>'+esc(p2Professional[kind].title)+'</td><td>'+esc(record.title||'—')+'</td><td>'+esc(record.subject||'—')+'</td><td>'+esc(p2ScheduleText(record.schedule)||'—')+'</td><td>'+esc(p2StatusLabel(record.status)||'—')+'</td></tr>').join('');return p2PrintWrap('١٢. التطوير المهني المستمر',rows.length?'<table class="report-content-table"><thead><tr><th>م</th><th>المجال</th><th>العنوان</th><th>التخصص</th><th>الموعد</th><th>الحالة</th></tr></thead><tbody>'+body+'</tbody></table>':'<p>لا توجد سجلات محفوظة للتطوير المهني المستمر.</p>')}function p2PrintProfessionalList(kind){const records=p2State().professional[kind].filter(p2ProPublished),title=p2Professional[kind].title,rows=records.map((record,i)=>'<tr><td>'+p2Ar(i+1)+'</td><td>'+esc(record.title||'—')+'</td><td>'+esc(record.subject||'—')+'</td><td>'+esc(p2ScheduleText(record.schedule)||'—')+'</td><td>'+esc(p2StatusLabel(record.status)||'—')+'</td></tr>').join('');return p2PrintWrap('سجلات '+title,records.length?'<table class="report-content-table"><thead><tr><th>م</th><th>العنوان</th><th>التخصص</th><th>الموعد</th><th>الحالة</th></tr></thead><tbody>'+rows+'</tbody></table>':'<p>لا توجد سجلات محفوظة في هذا القسم.</p>')}function p2PrintFollowup(domain,filtered=false){
 const items=p2Programs(domain).filter(item=>!filtered||p2FollowFilter==='all'||p2FollowFilter==='completed'&&p2Done(item.status)||p2FollowFilter==='unfinished'&&!p2Done(item.status)||item.status===p2FollowFilter);
 const body=items.map((item,i)=>'<tr data-plan-tone="'+p2PlanRowTone({...item.row,status:item.status},['followup:'+item.key,...(item.row.id?['domain:'+domain+':'+item.row.id]:[])])+'">'+
  '<td>'+p2Ar(i+1)+'</td><td><bdi class="p2-table-token">'+esc(item.row.code||'')+'</bdi></td>'+  '<td>'+esc(item.indicator||'')+'</td><td>'+esc(item.targetSkill||'')+'</td><td>'+esc(item.title||'')+'</td>'+  '<td><div>'+esc(item.owner||'')+'</div><div class="plan-execution-date">'+p2PlanDateCell({...item.row,date:item.action?item.action.legacyDate:item.row.date,schedule:item.schedule})+'</div></td>'+  '<td>'+esc(p2StatusLabel(p2Status(item.status)))+'</td><td>'+esc(item.processingMethod||'')+'</td>'+  '<td>'+esc(item.notes||'').replace(/\n/g,'<br>')+'</td></tr>').join('');
 const evidence=items.map(item=>'<div data-print-evidence-owner="'+(item.action?'plan-action:':'followup:')+esc(item.key)+'"></div>').join('');
 const table=items.length?'<table class="report-content-table p2-followup-print-table"'+p2SmartTableAttrs(p2FollowupPrintColumns)+'>'+p2SmartTableHead(p2FollowupPrintColumns)+'<tbody>'+body+'</tbody></table>'+evidence:'<p>لم تُسجل برامج لهذا المجال بعد.</p>';
 return p2PrintWrap('١٣. متابعة تنفيذ البرامج — '+p2DomainNames[domain],table,domain);
}
async function p2PrintEvidence(target){p2FormatLists(target);for(const box of target.querySelectorAll('[data-print-evidence-owner]')){const owner=box.dataset.printEvidenceOwner,refs=p2FileOwnerRefs(owner),links=p2EvidenceLinkRefs(owner);if(!refs.length&&!links.length)continue;box.innerHTML='<h3>شواهد التنفيذ</h3><div class="p2-print-evidence-list"></div>';const list=box.querySelector('div');for(const link of links)list.insertAdjacentHTML('beforeend','<p><a href="'+esc(link.url)+'" target="_blank" rel="noopener noreferrer">🔗 '+esc(link.title||'اضغط هنا')+'</a></p>');for(const ref of refs){const file=await p2FileDB('readonly',store=>store.get(ref.id));if(file&&file.schoolId===school.id&&file.type.startsWith('image/')){const url=URL.createObjectURL(file.blob);if(typeof reportPreviewURLs!=='undefined')reportPreviewURLs.push(url);else p2ObjectURLs.add(url);list.insertAdjacentHTML('beforeend','<figure><img src="'+url+'" alt="'+esc(file.name)+'"><figcaption>'+esc(file.name)+'</figcaption></figure>')}else if(ref.id&&typeof window.basmahCloud!=='undefined')list.insertAdjacentHTML('beforeend','<p><a href="'+location.origin+'/api/school/attachments/'+encodeURIComponent(ref.id)+'" target="_blank" rel="noopener noreferrer">🔗 '+esc(ref.name||'شاهد سابق')+'</a></p>');else list.insertAdjacentHTML('beforeend','<p>'+esc(ref.name)+(ref.type==='application/pdf'?' — ملف PDF محفوظ سابقًا':'')+'</p>')}}}
function p2PreviewPageMetrics(settings){
  const paper=['A4','A3','Letter'].includes(settings.paper)?settings.paper:'A4';
  const landscape=settings.orientation!=='portrait';
  const [short,long]={A4:[210,297],A3:[297,420],Letter:[215.9,279.4]}[paper];
  const margins=p2FrameSafeMargins(settings,p2PageMarginValues(settings));
  return {paper,width:landscape?long:short,height:landscape?short:long,verticalMargin:margins.top,sideMargin:margins.left,marginTop:margins.top,marginRight:margins.right,marginBottom:margins.bottom,marginLeft:margins.left,gutter:margins.gutter};
}
function p2PreviewSectionLabel(element,index){const heading=element.matches('h1,h2,h3')?element:element.querySelector('h1,h2,h3,thead th,th');const text=String(heading?.textContent||'').trim().replace(/\s+/g,' ');return text||'قسم '+p2Ar(index+1)}
function p2TagPreviewSections(root,settings){const sections=[];let rootIndex=0;root.querySelectorAll('.domain-print-section,.p2-print-section,.plan-print-page').forEach(container=>{const children=[...container.children],fixed=[],groups=[];const sectionTitle=container.hasAttribute('data-print-new-page')?container.querySelector('.official-title h1')?.textContent:null;let active=null;for(const child of children){if(child.matches('.official-letterhead,.official-title')){fixed.push(child);active=null;continue}if(child.matches('h2,h3')){active={label:sectionTitle||p2PreviewSectionLabel(child,groups.length),nodes:[child]};groups.push(active);continue}if(active&&active.nodes.length===1&&active.nodes[0].matches('h2,h3')){active.nodes.push(child);active=null;continue}active={label:sectionTitle||p2PreviewSectionLabel(child,groups.length),nodes:[child]};groups.push(active)}const wrapped=groups.map((group,index)=>{const wrapper=document.createElement('section'),key='section-'+rootIndex+'-'+index+'-'+encodeURIComponent(group.label);wrapper.className='p2-preview-section';wrapper.dataset.previewSection=key;wrapper.dataset.previewSectionLabel=group.label;group.nodes.forEach(node=>wrapper.append(node));sections.push({key,label:group.label});return wrapper});container.replaceChildren(...fixed,...wrapped);rootIndex++});if(!sections.length){const nodes=[...root.children];nodes.forEach((node,index)=>{if(node.matches('.official-letterhead,.official-title'))return;const wrapper=document.createElement('section'),label=p2PreviewSectionLabel(node,index),key='section-'+index+'-'+encodeURIComponent(label);wrapper.className='p2-preview-section';wrapper.dataset.previewSection=key;wrapper.dataset.previewSectionLabel=label;node.before(wrapper);wrapper.append(node);sections.push({key,label})})}settings.hiddenSections=Array.isArray(settings.hiddenSections)?settings.hiddenSections:[];return sections}
function p2PreviewToolbarHTML(settings,sections){const p=settings,selected=p.hiddenSections||[],custom=p.contentMode==='custom';return '<section class="p2-preview-settings" aria-label="إعدادات المعاينة والطباعة"><div class="p2-preview-controls">'+(p.economicEligible?'<label><input type="checkbox" data-preview-economic '+(p.economic?'checked':'')+'> طباعة اقتصادية</label>':'')+'<label>نطاق الإعدادات<select data-preview-scope><option value="school">افتراضي لجميع نماذج المدرسة</option><option value="model">لهذا النموذج فقط</option></select></label><label>اتجاه الورقة<select data-preview-setting="orientation"><option value="portrait" '+(p.orientation==='portrait'?'selected':'')+'>عمودي</option><option value="landscape" '+(p.orientation!=='portrait'?'selected':'')+'>أفقي</option></select></label><label>مقاس الورق<select data-preview-setting="paper"><option '+(p.paper!=='A3'?'selected':'')+'>A4</option><option '+(p.paper==='A3'?'selected':'')+'>A3</option></select></label><label>الخط<select data-preview-setting="font">'+p2FontOptions(p.font)+'</select></label><label>حجم الخط<select data-preview-setting="fontSize">'+Array.from({length:11},(_,i)=>i+10).map(x=>'<option value="'+x+'" '+(Number(p.fontSize)===x?'selected':'')+'>'+p2Ar(x)+' نقطة</option>').join('')+'</select></label><label>أعلى (سم)<input data-preview-setting="marginTopCm" type="number" min="0" max="10" step="0.01" value="'+p.marginTopCm+'"></label><label>أسفل (سم)<input data-preview-setting="marginBottomCm" type="number" min="0" max="10" step="0.01" value="'+p.marginBottomCm+'"></label><label>يمين (سم)<input data-preview-setting="marginRightCm" type="number" min="0" max="10" step="0.01" value="'+p.marginRightCm+'"></label><label>يسار (سم)<input data-preview-setting="marginLeftCm" type="number" min="0" max="10" step="0.01" value="'+p.marginLeftCm+'"></label><label>التجليد (سم)<input data-preview-setting="gutterCm" type="number" min="0" max="5" step="0.01" value="'+p.gutterCm+'"></label><label>موضع التجليد<select data-preview-setting="gutterPosition"><option value="right" '+(p.gutterPosition==='right'?'selected':'')+'>يمين</option><option value="left" '+(p.gutterPosition==='left'?'selected':'')+'>يسار</option></select></label>'+reportFrameControls(p,'data-preview-setting')+'<label>مقياس العرض<select data-preview-setting="scale"><option value="fit" '+(p.scale!=='100'?'selected':'')+'>ملاءمة عرض الصفحة</option><option value="100" '+(p.scale==='100'?'selected':'')+'>الحجم الطبيعي 100٪</option></select></label><label>محتوى الطباعة<select data-preview-content-mode><option value="all" '+(!custom?'selected':'')+'>طباعة جميع الأقسام</option><option value="custom" '+(custom?'selected':'')+'>اختيار الأقسام</option></select></label><label class="p2-preview-empty-choice"><input type="checkbox" data-preview-hide-empty '+(!p.showEmpty?'checked':'')+'> إخفاء الحقول الفارغة</label></div><div class="p2-preview-section-options" '+(custom?'':'hidden')+'>'+sections.map(({key,label})=>'<label><input type="checkbox" data-preview-section-option="'+esc(key)+'" '+(selected.includes(key)?'':'checked')+'> '+esc(label)+'</label>').join('')+'</div><div class="p2-preview-footer"><span data-preview-page-count>جارٍ حساب الصفحات…</span><span class="small">عدد الصفحات تقديري؛ قد يختلف قليلًا باختلاف المتصفح والطابعة.</span><div class="actions"><button type="button" data-preview-print>طباعة</button><button type="button" class="primary" data-preview-save>حفظ PDF</button><button type="button" data-preview-close>إغلاق</button></div></div></section>'}
function p2MeasureAnalysisCards(doc,metrics,scale){
  const available=(metrics.height-metrics.marginTop-metrics.marginBottom)*96/25.4;
  for(const card of doc.querySelectorAll('.school-analysis-report .school-analysis-block')){
    const height=card.getBoundingClientRect().height/scale;
    card.classList.toggle('school-analysis-keep',height>0&&height<=available-12);
  }
}
function p2PreparePlanHeaders(root){
  for(const table of root.querySelectorAll('.p2-plan-operations-matrix')){
    const section=table.closest('.domain-print-section');
    const title=section?.querySelector(':scope > .official-title > h1');
    if(!title||!table.tHead?.rows.length)continue;
    const labels=table.tHead.rows[0];
    const heading=table.tHead.insertRow(0);
    heading.className='p2-plan-repeat-title';
    const cell=table.ownerDocument.createElement('td');
    cell.colSpan=labels.cells.length;
    const caption=table.ownerDocument.createElement('h1');
    caption.textContent=title.textContent;
    cell.append(caption);
    if(section.classList.contains('p2-plan-followup-print')){
      const metadata=title.parentElement.querySelector('p');
      if(metadata)cell.append(metadata.cloneNode(true));
    }
    heading.append(cell);
    if(!section.querySelector('.p2-review-print'))title.parentElement.classList.add('p2-plan-title-in-table');
  }
}
function p2IsPlanPrint(root){
  const sections=[...root.children];
  return sections.length>0&&sections.every(section=>section.querySelector('.p2-plan-operations-matrix'));
}
function p2PlanContinuationTop(main,settings,metrics,scale){
  if(!main||settings.header===false)return metrics.marginTop;
  const letterhead=main.querySelector('.official-letterhead,.pair-header');
  if(!letterhead)return metrics.marginTop;
  const view=letterhead.ownerDocument.defaultView;
  const letterheadHeight=letterhead.getBoundingClientRect().height/scale;
  const spacing=parseFloat(view.getComputedStyle(letterhead).marginBottom)||0;
  return Math.min(metrics.height*.45,metrics.marginTop+Math.round((letterheadHeight+spacing)*25.4/96*100)/100);
}
// Retry only a short urgent-interventions plan using the physical-paper layout.
function p2FitShortTreatmentPlan(main,metrics,settings,header,paginate=p2IdentityPaginate){
 const table=main.querySelector('.di-urgent-treatment-print');
 const rows=table?.querySelectorAll('tbody tr:not([data-treatment-period])').length||0;
 const short=rows>0&&rows<=10&&settings.paper==='A4';
 const normal=paginate(main,metrics,settings,header);
 if(!short||!normal||(!normal.failed&&normal.pages===1))return normal;
 const restore=level=>{
  main.replaceChildren(...main.p2ReportSource.map(node=>node.cloneNode(true)));
  if(level)main.dataset.treatmentFit=level;else delete main.dataset.treatmentFit;
  return paginate(main,metrics,settings,header);
 };
 for(const level of ['compact','tight']){
  const result=restore(level);
  if(result?.pages===1&&!result.failed)return result;
 }
 return restore('');
}
function p2TreatmentFitCSS(settings){
 const size=reportFontSize(settings.fontSize);
 return ['compact','tight'].map((level,index)=>{
  const scope='.p2-print-document[data-treatment-fit="'+level+'"] .p2-flow-sheet';
  const small=Math.max(10,Math.min(size,index?10:11));
  return scope+'>.official-letterhead{margin-bottom:'+(index?2:3)+'mm!important}'+
   scope+' .official-title{margin-block:0 1.5mm!important}'+
   scope+' .official-title :is(h1,p){margin-block:0 .5mm!important;line-height:1.16!important}'+
   scope+' .p2-paper-content h2{margin-block:.7mm!important;line-height:1.15!important}'+
   scope+' .di-urgent-treatment-print{margin-block:0!important}'+
   scope+' .di-urgent-treatment-print :is(th,td){font-size:'+small+'pt!important;padding:'+(index?.55:.8)+'mm 1.4mm!important;line-height:1.16!important;height:auto!important}'+
   scope+' .di-urgent-treatment-print td[data-treatment-executor] span{font-size:'+small+'pt!important}'+
   scope+' .di-treatment-print-link{margin-block:1mm 0!important}';
 }).join('');
}
function p2LayoutReportPages(doc,main,metrics,settings,orientation){
 const header=main?.querySelector('.official-letterhead,.pair-header');
 if(!main||typeof p2IdentityPaginate!=='function')return null;
 const css=doc.getElementById('p2-user-print-css');
 p2UsePrintLayout(doc);
 css.textContent+=p2FlowPageCSS(metrics)+p2PhysicalPageCSS(metrics)+p2TreatmentFitCSS(settings)+
 '.p2-flow-sheet .school-data-document{margin:0!important;padding:0!important;min-height:0!important;gap:0!important}.p2-flow-sheet .school-data-document .official-title{margin-bottom:1.5mm!important}.p2-flow-sheet .school-data-table{font-size:10pt!important;margin:0!important}.p2-flow-sheet .school-data-table :is(th,td){padding:.6mm 1.1mm!important;line-height:1.17!important;overflow-wrap:anywhere!important}.p2-flow-sheet .school-data-table :is(p,div){margin-block:0!important}.p2-flow-sheet .school-data-table .performance-badge{padding:.2mm 1mm!important}';
 if(!main.p2ReportSource)main.p2ReportSource=[...main.children].map(node=>node.cloneNode(true));
 return p2FitShortTreatmentPlan(main,metrics,settings,header);
}
function p2HideEmptyPrintColumns(root){
 for(const table of root.querySelectorAll('table')){
  if(table.matches('[data-smart-table]')&&!table.classList.contains('p2-plan-operations-matrix'))continue;
  const rows=Array.from(table.tBodies).flatMap(body=>Array.from(body.rows));
  const header=table.tHead?.rows;
  if(!rows.length||header?.length!==1||[header[0],...rows].some(row=>Array.from(row.cells).some(cell=>cell.colSpan!==1||cell.rowSpan!==1)||row.cells.length!==header[0].cells.length))continue;
  const empty=cell=>!cell.querySelector('a[href],img,svg,iframe')&&/^[\s—–-]*$/.test(cell.textContent||'');
  const removed=[];
  for(const [index,heading] of Array.from(header[0].cells).entries()){
   if(rows.some(row=>!empty(row.cells[index])))continue;
   for(const cell of [heading,...rows.map(row=>row.cells[index])])cell.hidden=true;
   removed.push(index);
  }
  // The plan's fixed colgroup otherwise keeps the width of hidden empty columns,
  // leaving an unused white strip at the left edge of the printed table.
  if(removed.length&&table.classList.contains('p2-plan-operations-matrix')){
   const cols=[...table.querySelectorAll(':scope > colgroup > col')];
   if(cols.length===header[0].cells.length&&cols.every(col=>!col.span||col.span===1)){
    const widths=cols.map(col=>parseFloat(col.style.width));
    if(widths.every(Number.isFinite)){
     const freed=removed.reduce((sum,index)=>sum+widths[index],0);
     const actionIndex=[...header[0].cells].findIndex(cell=>(cell.textContent||'').includes('إجراءات التحسين'));
     const notesIndex=[...header[0].cells].findIndex(cell=>cell.classList.contains('plan-ops-notes-heading'));
     if(actionIndex>=0&&!removed.includes(actionIndex))widths[actionIndex]+=freed*.75;
     if(notesIndex>=0&&!removed.includes(notesIndex))widths[notesIndex]+=freed*.25;
     removed.sort((a,b)=>b-a).forEach(index=>cols[index].remove());
     const remaining=widths.filter((_,oldIndex)=>!removed.includes(oldIndex));
     cols.filter((_,oldIndex)=>!removed.includes(oldIndex)).forEach((col,index)=>{
      col.style.width=remaining[index]+'%';
     });
    }
   }
  }
 }
}
function p2MeasurePlanRows(doc,metrics,scale,continuationTop=metrics.marginTop){
  const usable=(metrics.height-metrics.marginBottom-continuationTop)*96/25.4;
  for(const table of doc.querySelectorAll('.p2-plan-operations-matrix')){
    const previousTail=table.querySelector(':scope > .p2-plan-tail');
    if(previousTail){
      previousTail.previousElementSibling.append(...previousTail.rows);
      previousTail.remove();
    }
    const header=(table.tHead?.getBoundingClientRect().height||0)/scale;
    const lastBody=table.tBodies[table.tBodies.length-1];
    for(const body of table.tBodies){
      for(const row of body.rows){
        row.dataset.planOversized=String(row.getBoundingClientRect().height/scale>usable-header-4);
      }
    }
    if(!lastBody||lastBody.rows.length<3||!header)continue;
    const pair=Array.from(lastBody.rows).slice(-2);
    const pairHeight=pair.reduce((sum,row)=>sum+row.getBoundingClientRect().height/scale,0);
    if(pairHeight+header+4<=usable){
      const tail=table.createTBody();
      tail.className='p2-plan-tail';
      tail.append(...pair);
    }
  }
}
function p2SetPreviewFontStatus(dialog,frame,message){
 frame.hidden=!!message;
 const notice=dialog.querySelector('[data-preview-font-notice]');
 notice.hidden=!message;notice.textContent=message;
 dialog.querySelectorAll('[data-preview-print],[data-preview-save]').forEach(button=>button.disabled=!!message);
}
async function p2LayoutPreviewWithFont(dialog,frame,settings){
 const font=settings.font||'Arial', doc=frame.contentDocument;
 if(!doc)return;
 p2SetPreviewFontStatus(dialog,frame,'جارٍ إعداد الخط «'+font+'»…');
 const available=await p2FontAvailable(doc,font);
 if(!dialog.open||doc!==frame.contentDocument||(settings.font||'Arial')!==font)return;
 if(!available){
  p2SetPreviewFontStatus(dialog,frame,p2FontIssue(font)+' اختر خطًا متاحًا للمعاينة والطباعة.');
  return;
 }
 // Let the existing fonts finish loading before measuring their text as well.
 await doc.fonts.load((settings.fontSize||12)+'pt "'+font+'"','العربية').catch(()=>{});
 if(dialog.open&&doc===frame.contentDocument&&(settings.font||'Arial')===font){
  p2SetPreviewFontStatus(dialog,frame,'');p2UpdatePreviewFrame(frame,settings);
 }
}
function p2UpdatePreviewFrame(frame,settings){if(frame.hidden)return;const doc=frame.contentDocument;if(!doc)return;const main=doc.querySelector('.p2-print-document');if(main?.p2ReportSource){main.replaceChildren(...main.p2ReportSource.map(node=>node.cloneNode(true)));delete main.dataset.identityIndexed;delete main.dataset.treatmentFit}if(main&&settings.economicEligible)main.dataset.diEconomicMode=settings.economic?'on':'off';const metrics=p2PreviewPageMetrics(settings),pixelRatio=96/25.4,pageWidthPx=metrics.width*pixelRatio,pageHeightPx=metrics.height*pixelRatio,fitScale=Math.min(1,Math.max(.35,(frame.clientWidth-28)/pageWidthPx)),scale=settings.scale==='100'?1:fitScale,orientation=settings.orientation==='portrait'?'portrait':'landscape';if(main){main.style.setProperty('--p2-preview-scale',String(scale));main.style.setProperty('--basmah-report-size',reportFontSize(settings.fontSize)+'pt');main.dataset.paperOrientation=orientation;main.style.width=metrics.width+'mm';main.style.minHeight=metrics.height+'mm';main.style.padding=metrics.marginTop+'mm '+metrics.marginRight+'mm '+metrics.marginBottom+'mm '+metrics.marginLeft+'mm';main.style.margin='12px auto 28px';main.style.boxSizing='border-box';main.style.transform='scale('+scale+')';main.style.transformOrigin='top center';main.style.fontFamily='"'+String(settings.font||'Arial')+'",Arial,Tahoma,sans-serif';main.style.fontSize=Math.min(20,Math.max(10,Number(settings.fontSize)||12))+'pt';main.style.background='repeating-linear-gradient(to bottom,#fff 0,#fff '+Math.max(1,pageHeightPx-12)+'px,#d9e0dc '+Math.max(1,pageHeightPx-12)+'px,#d9e0dc '+(pageHeightPx+12)+'px,#edf0ee '+(pageHeightPx+12)+'px,#edf0ee '+(pageHeightPx+24)+'px)';main.style.boxShadow='0 3px 18px #203d3526'}doc.body.style.background='#e9eeeb';const printStyle=doc.getElementById('p2-user-print-css');if(printStyle&&typeof reportPrintCSS==='function'){printStyle.textContent=reportPrintCSS(settings)+p2BinaryAnswerCSS()+p2ReportTypography(settings)+'@media screen{[data-preview-empty="true"]{display:none!important}}@media print{[data-preview-empty="true"]{display:none!important}.p2-preview-section[data-preview-hidden="true"]{display:none!important}.p2-print-document{width:auto!important;min-height:0!important;margin:0!important;padding:0!important;transform:none!important;box-shadow:none!important;background:#fff!important}.p2-print-document>.domain-print-section,.p2-print-document>.p2-print-section,.p2-print-document>.plan-print-page{box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;margin-left:auto!important;margin-right:auto!important;page:basmahReport'+(orientation==='portrait'?'Portrait':'Landscape')+'!important}}'}doc.querySelectorAll('[data-preview-section]').forEach(section=>section.dataset.previewHidden=(settings.hiddenSections||[]).includes(section.dataset.previewSection)?'true':'false');doc.querySelectorAll('[data-p2-empty]').forEach(field=>field.dataset.previewEmpty=settings.showEmpty?'false':'true');if(main&&settings.identity){
 main.dataset.identity=settings.identity.theme;
 printStyle.textContent+=p2IdentityCSS(settings.identity,orientation,metrics);
}
if(main&&settings.identity&&(main.p2IdentitySource||main.querySelector(':scope > [data-identity-part]'))){
 p2UsePrintLayout(doc);
 printStyle.textContent+=p2FlowPageCSS(metrics)+p2PhysicalPageCSS(metrics);
 const result=p2IdentityPaginate(main,metrics,settings);
 if(result){
  const dialog=document.querySelector('#p2PrintPreviewDialog'),label=dialog.querySelector('[data-preview-page-count]');
  if(settings.identityIndexOnly)for(const sheet of main.children)sheet.hidden=!sheet.querySelector('.p2-identity-index');
  if(settings.identityIndexOnly)p2PaperNumbers(main,settings);
  label.textContent=result.failed?'تعذّر ضبط حدود إحدى الصفحات.':'صفحات الملف: '+p2Ar(result.pages);
  label.nextElementSibling.textContent=result.failed?'جرّب الاتجاه العمودي أو خطًا أصغر، أو اطبع القسم منفردًا.':
    settings.identityIndexOnly?'الأرقام تخص الملف الموحّد بالإعدادات نفسها.':'الفهرس محسوب من الصفحات في هذه المعاينة.';
  dialog.querySelectorAll('[data-preview-print],[data-preview-save]').forEach(button=>button.disabled=result.failed);
  return;
 }
}const laidOut=p2LayoutReportPages(doc,main,metrics,settings,orientation);
if(laidOut){
 const dialog=document.querySelector('#p2PrintPreviewDialog');
 dialog.querySelector('[data-preview-page-count]').textContent='صفحات الملف: '+p2Ar(laidOut.pages);
 dialog.querySelectorAll('[data-preview-print],[data-preview-save]').forEach(button=>button.disabled=laidOut.failed);
 if(laidOut.failed)dialog.querySelector('[data-preview-page-count]').textContent='تعذّر احتواء أحد الصفوف أو الأقسام. جرّب الاتجاه العمودي أو خطًا أصغر.';
 return;
}
const continuationTop=p2PlanContinuationTop(main,settings,metrics,scale);
p2MeasurePlanRows(doc,metrics,scale,continuationTop);
if(main?.querySelector('.school-analysis-report'))p2MeasureAnalysisCards(doc,metrics,scale);
const count=main?Math.max(1,Math.ceil(Math.max(0,main.scrollHeight-2)/Math.max(1,pageHeightPx-(continuationTop-metrics.verticalMargin)*pixelRatio))):1;const label=document.querySelector('#p2PrintPreviewDialog [data-preview-page-count]');if(label)label.textContent='الصفحات المتوقعة: '+p2Ar(count)}
function p2ReportTypography(settings){
 const font=String(settings.font||'Arial').replace(/[^\w -]/g,'');
 const size=reportFontSize(settings.fontSize);
 const root='.p2-print-document';
 return root+'{--report-font:"'+font+'",Arial,Tahoma,sans-serif;--report-size:'+size+'pt}'+
 root+' :is(section,article,header,div,p,span,li,dt,dd,table,th,td,small,a,h1,h2,h3,h4){font-family:var(--report-font)!important;font-size:var(--report-size)!important}'+
 root+' :is(h1,h2,h3,h4){font-weight:700!important}'+root+' .official-title h1{font-size:calc(var(--report-size)*1.2)!important}'+
 root+' :is(th,td){text-align:center!important;vertical-align:middle!important;overflow-wrap:anywhere;white-space:normal;height:auto!important}'+
 (p2AddedFonts[font]?root+' :is(p,li,th,td){line-height:'+p2FontLineHeight(font)+'!important;letter-spacing:normal!important;word-spacing:normal!important}':'')+
 root+' tr{break-inside:avoid-page}'+root+' thead{display:table-header-group}';
}
async function p2ShowPrint(html,printNow,options={}){const owner=options.settingsOwner||reportOwner();if(!String(html||'').trim()){toast('لا يوجد محتوى صالح للمعاينة أو الطباعة.');return}const settings=structuredClone(typeof reportSettings==='function'?reportSettings(owner).print:{paper:'A4',orientation:'auto',font:'Arial',fontSize:12,margin:15,marginPreset:'normal',scale:'fit',accent:'#176b58',padding:1.5,labelWidth:21,frame:true,pageNumbers:true,showEmpty:false,hiddenFields:[],hiddenSections:[]});if(options.independent){Object.assign(settings,{header:true,showSchoolLogo:true,showMinistryLogo:true,showOfficialDetails:true});}else window.p2PrintShowEmpty=!!settings.showEmpty;if(options.economicEligible)Object.assign(settings,{economicEligible:true,economic:options.economicDefault!==false,paper:'A4',orientation:'landscape',fontSize:10,marginTopCm:1,marginBottomCm:1,marginLeftCm:1,marginRightCm:1,gutterCm:0,padding:.5,frame:false,frameStyle:'none',header:false,showSchoolLogo:false,showMinistryLogo:false,showOfficialDetails:false,pageNumbers:false});if(options.treatmentWide===true){
 settings.treatmentWide=true;
 for(const key of ['marginLeftCm','marginRightCm']){
   const value=Number(settings[key]);
   settings[key]=Math.min(1.5,Math.max(1.3,Number.isFinite(value)?value:1.5));
 }
}const temp=document.createElement('div');temp.innerHTML=html;
 const labels=document.createTreeWalker(temp,NodeFilter.SHOW_TEXT);
 while(labels.nextNode()){
  const node=labels.currentNode;
  node.data=p2StatusLabel(node.data);
 }
 const identity=typeof p2IdentityForReport==='function'?p2IdentityForReport(options):null;
 if(identity){
  Object.assign(settings,{identity,identityIndexOnly:!!options.identityIndexOnly});
  if(identity.configured)Object.assign(settings,{accent:identity.accent||p2IdentityThemes[identity.theme][1],frame:identity.frame,
    pageNumbers:identity.pageNumbers,showSchoolLogo:identity.schoolLogo});
  else if(settings.orientation==='auto')settings.orientation='landscape';
  if(identity.year&&school.basic?.academicYear)temp.querySelectorAll('.official-title').forEach(node=>
    node.insertAdjacentHTML('beforeend','<p>العام الدراسي '+esc(school.basic.academicYear)+'</p>'));
 }if(['portrait','landscape'].includes(options.orientation))settings.orientation=options.orientation;
 if(options.identity?.font)Object.assign(settings,{font:options.identity.font,fontSize:options.identity.size});
 if(options.hidePageNumbers)settings.pageNumbers=false;
 if(settings.contentMode!=='custom')settings.hiddenSections=[];
 const wideTable=!!temp.querySelector('.swot-print-report,.p2-plan-matrix,.p2-followup-print-table,.p2-diagnosis-table,.p2-priorities-table,.school-data-document,[data-report-orientation=landscape]');if(!['portrait','landscape'].includes(settings.orientation))settings.orientation=wideTable?'landscape':'portrait';if(!String(temp.textContent||'').trim()&&!temp.querySelector('img,iframe,svg')){toast('لم تظهر بيانات قابلة للطباعة؛ لم تُفتح معاينة فارغة. تحقق من حفظ النموذج أو اختيار المدرسة.');return}for(const logo of temp.querySelectorAll('.printed-school-logo')){try{await p2RemoveConnectedBlackBackground(logo)}catch{}}for(const label of settings.hiddenFields||[]){const target=String(label).trim();if(!target)continue;temp.querySelectorAll('.pair-field dt,th[scope="row"],.basic-print-grid b').forEach(el=>{if((el.textContent||'').trim()!==target)return;const field=el.closest('.pair-field')||el.closest('.basic-print-grid > div');if(field){field.remove();return}const row=el.closest('tr');if(row){const cells=[...row.cells],index=cells.indexOf(el),paired=index>=0&&index+1<cells.length&&cells[index+1].tagName==='TD';if(paired){cells[index+1].remove();cells[index].remove()}else row.remove()}})}temp.querySelectorAll('.pair-field').forEach(field=>{const value=field.querySelector('dd');if(value&&!String(value.textContent||'').trim().replace(/[—-]/g,''))field.dataset.p2Empty='true'});temp.querySelectorAll('tr').forEach(row=>{const cells=[...row.cells].filter(cell=>!cell.matches('th[scope="row"]'));if(cells.length&&!cells.some(cell=>String(cell.textContent||'').trim()))row.dataset.p2Empty='true'});p2HideEmptyPrintColumns(temp);p2ColorBinaryAnswers(temp);await p2PrintEvidence(temp);const {pruneOptionalPrint}=await import('/basmah/optional-print.mjs?v=1');pruneOptionalPrint(temp);if(!temp.querySelector('img,iframe,svg')&&!temp.textContent.trim()){toast('لا توجد بيانات مدخلة للطباعة.');return}p2PreparePlanHeaders(temp);const planOnly=p2IsPlanPrint(temp);const sections=temp.querySelector('[data-identity-part]')?[]:p2TagPreviewSections(temp,settings);let dialog=document.querySelector('#p2PrintPreviewDialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='p2PrintPreviewDialog';dialog.className='p2-print-preview-dialog';document.body.append(dialog);dialog.addEventListener('close',()=>{const frame=dialog.querySelector('iframe');if(frame)frame.srcdoc='<!doctype html><html><body></body></html>';if(typeof reportPreviewURLs!=='undefined'){reportPreviewURLs.forEach(url=>URL.revokeObjectURL(url));reportPreviewURLs=[]}})}dialog.innerHTML=p2PreviewToolbarHTML(settings,sections)+'<p role="status" data-preview-font-notice hidden></p><iframe title="معاينة الطباعة" hidden></iframe>';const frame=dialog.querySelector('iframe'),font=settings.font||'Arial',initialMetrics=p2PreviewPageMetrics(settings),links=['fonts.css?v=20261121-arabic-font-catalog','style.css','p2.css?v=20261122-dates-footer'].map(f=>'<link rel="stylesheet" href="'+new URL('/basmah/'+f.split('?')[0],location.origin).href+(f.includes('?')?'?'+f.split('?')[1]:'')+'">').join('');const frameLoaded=new Promise(resolve=>frame.addEventListener('load',resolve,{once:true}));frame.srcdoc='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(options.title||'معاينة الطباعة')+'</title>'+links+'<style>html,body{margin:0;min-height:100%;font-family:"'+font+'",Arial,Tahoma,sans-serif}.p2-print-document{width:'+initialMetrics.width+'mm;min-height:'+initialMetrics.height+'mm;margin:12px auto 28px;padding:'+initialMetrics.marginTop+'mm '+initialMetrics.marginRight+'mm '+initialMetrics.marginBottom+'mm '+initialMetrics.marginLeft+'mm;box-sizing:border-box;color:#203d35;font-size:'+Math.min(20,Math.max(10,Number(settings.fontSize)||12))+'pt}.domain-print-section,.p2-print-section,.plan-print-page{width:auto!important;max-width:none!important;min-width:0!important;margin:0 auto 5mm!important;padding:0!important;box-shadow:none!important}.printed-school-logo{width:24mm!important;height:24mm!important;max-width:24mm!important;object-fit:contain}.pair-header{display:flex;justify-content:space-between;gap:6mm;align-items:center;min-height:22mm;height:auto!important;flex-wrap:nowrap!important}.p2-diagnosis-table,.p2-priorities-table{table-layout:fixed}.p2-diagnosis-table th,.p2-diagnosis-table td,.p2-priorities-table th,.p2-priorities-table td{padding:'+Math.max(.5,Number(settings.padding)||1.5)+'mm!important}.p2-domain-band th{background:'+settings.accent+'!important;color:#fff!important}.p2-swot-matrix{table-layout:fixed}.p2-swot-matrix td{width:50%;vertical-align:top}@media print{html,body{margin:0!important}.p2-print-document{width:auto!important;min-height:0;padding:0!important;margin:0!important}.domain-print-section,.p2-print-section,.plan-print-page{break-before:auto!important;page-break-before:auto!important;break-after:auto!important;page-break-after:auto!important;break-inside:auto!important;page-break-inside:auto!important}.pair-header{break-inside:avoid-page}.p2-print-block,.auto-print-card{break-inside:avoid-page}}</style><style id="p2-user-print-css">'+(typeof reportPrintCSS==='function'?reportPrintCSS(settings):'')+'</style></head><body class="printing-template'+(planOnly?' p2-plan-only-print':'')+'">'+'<main class="p2-print-document">'+temp.innerHTML+'</main></body></html>';p2SetPreviewFontStatus(dialog,frame,'جارٍ إعداد المعاينة…');p2OpenWorkPage(dialog);await frameLoaded;await frame.contentDocument.fonts.ready;await Promise.all([...frame.contentDocument.images].map(img=>img.decode().catch(()=>{})));await Promise.all([...frame.contentDocument.querySelectorAll('iframe')].map(pdfFrame=>pdfFrame.contentDocument?.readyState==='complete'?Promise.resolve():new Promise(resolve=>{const timer=setTimeout(resolve,5000);pdfFrame.addEventListener('load',()=>{clearTimeout(timer);resolve()},{once:true})})));p2CheckFontOptions(dialog.querySelector('[data-preview-setting=font]'),frame.contentDocument);await p2LayoutPreviewWithFont(dialog,frame,settings);if(temp.querySelector('[data-identity-part]'))dialog.querySelectorAll('[data-preview-content-mode],[data-preview-hide-empty]').forEach(control=>control.closest('label').hidden=true);const refreshSectionOptions=()=>{const mode=dialog.querySelector('[data-preview-content-mode]')?.value,options=dialog.querySelector('.p2-preview-section-options');if(options)options.hidden=mode!=='custom';if(mode==='all'){settings.hiddenSections=[];dialog.querySelectorAll('[data-preview-section-option]').forEach(box=>box.checked=true)}else settings.hiddenSections=[...dialog.querySelectorAll('[data-preview-section-option]')].filter(box=>!box.checked).map(box=>box.dataset.previewSectionOption);settings.contentMode=mode;storeLayout(['contentMode','hiddenSections']);p2UpdatePreviewFrame(frame,settings)};const scopeControl=dialog.querySelector('[data-preview-scope]');if(Object.keys(reportSettings(owner).layoutOverrides||{}).length)scopeControl.value='model';const storeLayout=keys=>{reportSaveLayout(owner,settings,scopeControl.value,keys);reportApplySchoolFont()};
const economicControl=dialog.querySelector('[data-preview-economic]');if(economicControl)economicControl.onchange=()=>{settings.economic=economicControl.checked;p2UpdatePreviewFrame(frame,settings)};dialog.querySelectorAll('[data-preview-setting]').forEach(control=>{const update=()=>{const key=control.dataset.previewSetting;if(key==='font'&&control.selectedOptions[0]?.disabled)return;settings[key]=control.type==='checkbox'?control.checked:control.value;storeLayout([key]);const pageControl=document.querySelector('[data-print-setting="'+key+'"]');if(pageControl){if(pageControl.type==='checkbox')pageControl.checked=!!settings[key];else pageControl.value=String(settings[key])}if(key==='font'||key==='fontSize')p2LayoutPreviewWithFont(dialog,frame,settings);else p2UpdatePreviewFrame(frame,settings)};control.addEventListener('change',update)});const contentMode=dialog.querySelector('[data-preview-content-mode]');if(contentMode)contentMode.onchange=refreshSectionOptions;const hideEmpty=dialog.querySelector('[data-preview-hide-empty]');if(hideEmpty)hideEmpty.onchange=()=>{settings.showEmpty=!hideEmpty.checked;storeLayout(['showEmpty']);p2UpdatePreviewFrame(frame,settings)};dialog.querySelectorAll('[data-preview-section-option]').forEach(box=>box.addEventListener('change',refreshSectionOptions));const print=()=>{if(dialog.querySelector('[data-preview-print]').disabled)return;if(frame.contentDocument?.querySelector('.school-analysis-report,.p2-plan-matrix'))p2UpdatePreviewFrame(frame,settings);frame.contentWindow.focus();frame.contentWindow.print()};dialog.querySelector('[data-preview-print]').onclick=print;dialog.querySelector('[data-preview-save]').onclick=print;dialog.querySelector('[data-preview-close]').onclick=()=>dialog.close();if(printNow)print()}
async function p2PreviewCurrent(printNow){try{const settings=typeof reportSettings==='function'?reportSettings():{mode:'electronic'};const form=$('#app form');if(form&&settings.mode!=='files'&&!form.reportValidity())return;flushDraft();p2ValidateAllGrades();let html='';if(settings.mode==='files'&&typeof reportFilesHTML==='function')html=await reportFilesHTML();else if(page==='p2Performance')html=p2PrintPerformance(p2State().activePerformanceType||'external');else if(page==='p2Stakeholders')html=p2PrintStakeholders();else if(page==='p2Swot')html=p2PrintSwot();else if(page==='p2Diagnosis')html=p2PrintDiagnosis();else if(page==='p2ProfessionalEditor')html=p2PrintPro(p2CurrentPro(),p2ProKind);else if(page==='p2Followup')html=p2PrintFollowup(p2FollowDomain,true);else if(page==='p2ProfessionalList')html=p2PrintProfessionalList(p2ProKind);else if(page==='p2Development')html=p2PrintDevelopmentOverview();else if(page==='improvementTemplateEditor')html=p2GenericPrint(improvementTemplateKind);else if(page==='schoolData')html=schoolDataDocument();else throw Error('لا يوجد قالب طباعة مخصص لهذه الصفحة؛ لم يتم فتح تقرير ببيانات غير مطابقة.');await p2ShowPrint(html,printNow)}catch(error){toast(error.message)}}
