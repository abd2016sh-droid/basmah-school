const p2IdentityThemes={
 official:['الأخضر الرسمي','#176b58','#527a69'],
 navy:['الكحلي والذهبي','#20365a','#8a672a'],
 geometric:['هندسي بزوايا خفيفة','#285268','#557e85'],
 classic:['كلاسيكي بإطار مزدوج','#4c4038','#826d57'],
 emerald:['زمردي بلمسات ذهبية','#17604c','#947337'],
 silver:['رمادي وفضي عصري','#394655','#687587'],
};
const p2SystemFonts=['Arial','Tahoma'];
const p2AddedFonts={
 Cairo:'web',Tajawal:'web','IBM Plex Sans Arabic':'web','Noto Naskh Arabic':'web',Amiri:'web',
 'Sakkal Majalla':'local','Traditional Arabic':'local','Simplified Arabic':'local',
 Almarai:'web',Dubai:'local','Noto Sans Arabic':'web',
 'DIN Next Arabic':'local','GE SS Two':'local','Droid Arabic Kufi':'web',
 'TheSans Arabic':'local','Readex Pro':'web',
 Mada:'web','Markazi Text':'web',Beiruti:'web',Vazirmatn:'web',Alexandria:'web',
 'Noto Kufi Arabic':'web',Zain:'web',Fustat:'web',Estedad:'web',
};
const p2IdentityFonts=[...p2SystemFonts,...Object.keys(p2AddedFonts)];

function p2FontIssue(font){
 if(p2AddedFonts[font]==='local')return 'الخط «'+font+'» غير متاح للمتصفح على هذا الجهاز. استخدم نسخة مثبتة مرخّصة.';
 return 'تعذّر تحميل الخط «'+font+'». اختر خطًا آخر أو أعد فتح المعاينة.';
}
async function p2FontAvailable(doc,font){
 const source=p2AddedFonts[font];
 if(!source)return true;
 if(!doc.fonts)return false;
 // Device fonts may have a regular style only. The browser can synthesize bold.
 try{
  const faces=await Promise.all((source==='local'?[400]:[400,700]).map(weight=>doc.fonts.load(weight+' 12pt "'+font+'"','العربية ١٢٣')));
  return faces.every(group=>group.length>0&&group.every(face=>face.status==='loaded'));
 }catch{return false}
}
function p2FontOptions(selected,includeTahoma=false){
 const fonts=includeTahoma||selected==='Tahoma'?p2IdentityFonts:p2IdentityFonts.filter(font=>font!=='Tahoma');
 return fonts.map(font=>{
  const source=p2AddedFonts[font], label=source==='local'?font+' — من الجهاز':font;
  return '<option value="'+font+'" style="font-family:&quot;'+font+'&quot;"'+(font===selected?' selected':'')+(source&&font!==selected?' disabled':'')+'>'+label+'</option>';
 }).join('');
}
async function p2CheckFontOptions(select,doc=select?.ownerDocument){
 if(!select)return;
 const owner=select.ownerDocument;
 const details=owner.createElement('details');
 details.className='p2-font-samples';
 const summary=owner.createElement('summary');
 summary.textContent='معاينة الخطوط';
 const list=owner.createElement('ul');
 details.append(summary,list);
 select.closest('label')?.after(details);
 await doc.fonts?.ready;

 await Promise.all([...select.options].map(async option=>{
  const font=option.value,source=p2AddedFonts[font];
  const row=owner.createElement('li'),button=owner.createElement('button');
  const sample=owner.createElement('span'), status=owner.createElement('small');
  button.type='button';button.disabled=true;
  sample.className='p2-font-sample';
  sample.append(owner.createTextNode('أبجد هوز ١٢٣ · '));
  const name=owner.createElement('bdi');name.lang='en';name.dir='ltr';name.textContent=font;
  sample.append(name);status.textContent='جارٍ التحقق';
  button.append(sample,status);row.append(button);list.append(row);

  let available;
  if(source)available=await p2FontAvailable(doc,font);
  else {
   try{available=(await doc.fonts.load('12pt "Basmah '+font+' Check"','العربية ١٢٣')).length>0}
   catch{available=false}
  }
  if(available)sample.style.setProperty('font-family','"'+font+'", Arial, Tahoma, sans-serif','important');
  const warning=available?(source==='local'?'مثبّت على الجهاز':''):
   source==='web'?'تعذّر تحميله':source==='local'?'يتطلب نسخة مرخّصة على الجهاز':'غير مثبّت؛ يُعرض بخط بديل';
  status.textContent=warning;
  status.hidden=!warning;
  option.disabled=!!source&&!available;
  option.textContent=font+(warning?' — '+warning:'');
  button.disabled=option.disabled;
  button.onclick=()=>{
   select.value=font;
   select.dispatchEvent(new Event('input',{bubbles:true}));
   select.dispatchEvent(new Event('change',{bubbles:true}));
   details.open=false;select.focus();
  };
 }));
}
function p2FontLineHeight(font){
 if(['Markazi Text','Noto Naskh Arabic','Amiri','Traditional Arabic'].includes(font))return 1.45;
 if(['Readex Pro','Droid Arabic Kufi','Mada','Beiruti','Vazirmatn','Alexandria','Zain','Fustat','Estedad'].includes(font))return 1.35;
 return 1.4;
}
function p2ApplyFormTypography(root,font,size){
 font=p2IdentityFonts.includes(font)?font:'Arial';
 root.style.setProperty('--basmah-font-family','"'+font+'", Arial, Tahoma, sans-serif');
 root.style.setProperty('--basmah-app-font-size',size+'pt');
 root.style.setProperty('--basmah-font-leading',p2FontLineHeight(font));
 root.dataset.basmahArabicFont=p2AddedFonts[font]?'true':'false';
}
async function p2ShowFontAvailability(host,font){
 host.querySelector(':scope > [data-font-notice]')?.remove();
 host.dataset.requestedFont=font;
 if(!p2AddedFonts[font]||await p2FontAvailable(host.ownerDocument,font)||!host.isConnected||host.dataset.requestedFont!==font)return;
 const notice=host.ownerDocument.createElement('p');
 notice.dataset.fontNotice='';
 notice.className='small no-print';
 notice.setAttribute('role','status');
 notice.textContent=p2FontIssue(font)+' يظهر العرض مؤقتًا بخط بديل، ويبقى اختيارك محفوظًا.';
 if(!host.querySelector(':scope > [data-font-notice]'))host.prepend(notice);
}
const p2IdentityDefaults={theme:'official',cover:'same',divider:'same',orientation:'landscape',font:'Arial',size:12,
 title:'ملف التحسين المدرسي',subtitle:'خطة التحسين والتقارير المدرسية',accent:'',frame:true,schoolLogo:true,year:true,pageNumbers:true,
 tableStyle:'grid',titleAlign:'center',overrides:{}};

function p2IdentitySettings(source={}){
 const result={...p2IdentityDefaults,overrides:{}};
 for(const key of ['theme','cover','divider'])if(Object.hasOwn(p2IdentityThemes,source[key])||(key!=='theme'&&source[key]==='same'))result[key]=source[key];
 if(p2IdentityFonts.includes(source.font))result.font=source.font;
 if(source.orientation==='portrait')result.orientation='portrait';
 if(Number.isFinite(Number(source.size)))result.size=Math.min(20,Math.max(10,Number(source.size)));
 if(/^#[a-f0-9]{6}$/i.test(source.accent||''))result.accent=source.accent;
 for(const key of ['title','subtitle'])if(typeof source[key]==='string')result[key]=source[key].slice(0,150);
 for(const key of ['frame','schoolLogo','year','pageNumbers'])if(typeof source[key]==='boolean')result[key]=source[key];
 if(source.tableStyle==='lines')result.tableStyle='lines';
 if(source.titleAlign==='start')result.titleAlign='start';
 for(const [key,value] of Object.entries(source.overrides||{}))if(/^[\w:-]{1,80}$/.test(key)&&Object.hasOwn(p2IdentityThemes,value))result.overrides[key]=value;
 return result;
}
function p2IdentityForReport(options={},stored,context){
 const identity=options.identity||stored||(typeof p2State==='function'?p2State().printIdentity:null);
 const config=p2IdentitySettings(identity||p2IdentityDefaults);
 const key=options.identityKey||context||(typeof p2CurrentRoute==='function'?p2CurrentRoute():'');
 return {...config,configured:Boolean(identity),theme:config.overrides[key]||config.theme};
}
function p2IdentityCSS(config,orientation,metrics=null){
 const theme=p2IdentityThemes[config.theme]||p2IdentityThemes.official;
 const accent=config.accent||theme[1];
 return 'main[data-identity]{--identity-ink:'+accent+';--identity-fine:'+theme[2]+';color:#212c29}'+
 '.p2-identity-decoration,.p2-identity-sheet{color:#222d29;box-sizing:border-box}'+
 'main[data-identity] :is(.official-title,h2,h3){color:var(--identity-ink)}'+
 'main[data-identity] .official-title{text-align:'+config.titleAlign+'!important;border-block-end:.35mm solid var(--identity-ink);background:white!important}'+
 'main[data-identity] :is(.p2-identity-decoration,.p2-identity-sheet) :is(table,thead,th,tr),main[data-identity] :is(thead th,.p2-plan-operations-matrix th){background:#fff!important;color:#212c29!important}'+
 'main[data-identity] :is(th,.p2-domain-band th){border-color:var(--identity-fine)!important}'+
 (config.tableStyle==='lines'?'main[data-identity] :is(td,th){border-inline-color:transparent!important}':'')+
 'main[data-identity] table{margin-inline:auto}main[data-identity] .letterhead-school-logo{visibility:'+(config.schoolLogo?'visible':'hidden')+'}'+
 'main[data-identity] .p2-identity-decoration{min-height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:8mm;gap:5mm;background:white;position:relative}'+
 '.p2-identity-decoration header{margin:0!important}.p2-identity-title{font-size:2em;line-height:1.25;margin:0;color:var(--part-ink);overflow-wrap:anywhere}'+
 '.p2-identity-meta{font-size:.9em;color:#364641}.p2-identity-kicker{color:var(--part-ink);font-weight:bold}.p2-identity-mark{font-size:1.5em;color:var(--part-ink)}'+
 '.p2-identity-decoration[data-style=official]{border-block-start:2mm solid var(--part-ink);border-block-end:.4mm solid var(--part-line)}'+
 '.p2-identity-decoration[data-style=navy]{border-inline-start:2mm solid var(--part-ink)}.p2-identity-decoration[data-style=navy] .p2-identity-content{padding-inline-start:5mm;border-inline-start:.6mm solid var(--part-line)}'+
 '.p2-identity-decoration[data-style=geometric]{background:linear-gradient(var(--part-ink),var(--part-ink)) top right/21mm .55mm no-repeat,linear-gradient(var(--part-ink),var(--part-ink)) top right/.55mm 21mm no-repeat,linear-gradient(var(--part-line),var(--part-line)) bottom left/17mm .45mm no-repeat,linear-gradient(var(--part-line),var(--part-line)) bottom left/.45mm 17mm no-repeat}'+
 '.p2-identity-decoration[data-style=classic]{border:1mm double var(--part-ink);text-align:center}.p2-identity-decoration[data-style=classic] .p2-identity-title{border-block:1px solid var(--part-line);padding-block:5mm}'+
 '.p2-identity-decoration[data-style=emerald]{border:.35mm solid var(--part-ink);border-block-end:1.4mm solid var(--part-line)}.p2-identity-decoration[data-style=emerald] .p2-identity-content{margin-inline-start:auto;text-align:end;max-width:80%}'+
 '.p2-identity-decoration[data-style=silver]{border-inline-end:1.4mm solid var(--part-line)}.p2-identity-decoration[data-style=silver] .p2-identity-content{align-self:center;width:85%;border-block-start:.35mm solid var(--part-ink);padding-top:5mm}'+
 (orientation==='landscape'?'.p2-identity-decoration:not([data-style=classic]) .p2-identity-content{display:grid;grid-template-columns:minmax(0,1fr) minmax(35mm,.42fr);gap:7mm;align-items:center}.p2-identity-decoration:not([data-style=classic]) .p2-identity-content aside{border-inline-start:1px solid var(--part-line);padding-inline-start:5mm}':
 '.p2-identity-decoration .p2-identity-content{display:flex;flex-direction:column;align-items:stretch;gap:9mm}.p2-identity-decoration .p2-identity-content aside{border-block-start:1px solid var(--part-line);padding-top:4mm}')+
 '.p2-identity-cover-footer{border-block-start:.3mm solid var(--part-line);padding-top:3mm}.p2-identity-index a{color:inherit;text-decoration:none}'+
 '.p2-identity-sheet{position:relative;display:flow-root;width:100%;margin:0;padding:0;background:#fff;overflow:visible}'+

 '.p2-identity-sheet[hidden]{display:none!important}.p2-identity-sheet :is(.domain-print-section,.p2-print-section,.plan-print-page){margin:0!important;max-width:100%!important;padding:0!important}'+
 '@media print{main[data-identity-indexed]>.p2-identity-sheet{page:basmahIdentity;break-after:page;break-inside:avoid-page}' +
 'main[data-identity-indexed]>.p2-identity-sheet:last-child{break-after:auto}body:has(main[data-identity-indexed])::after{display:none!important}'+
 'main[data-identity-indexed] :is(.domain-print-section,.p2-print-section,.plan-print-page){page:auto!important}'+
 'main[data-identity-indexed]{transform:none!important;padding:0!important}.p2-identity-sheet thead{display:table-header-group}.p2-identity-sheet tr{break-inside:avoid}'+
 '@page basmahIdentity{size:'+(metrics?.paper||'A4')+' '+orientation+';margin:'+(metrics?.marginTop??25.4)+'mm '+(metrics?.marginRight??25.4)+'mm '+(metrics?.marginBottom??25.4)+'mm '+(metrics?.marginLeft??25.4)+'mm;@bottom-center{content:none}}}';
}

function p2IdentityDecoration(kind,title,config,meta={}){
 const themeKey=config[kind]==='same'||!config[kind]?config.theme:config[kind];
 const theme=p2IdentityThemes[themeKey];
 const header=document.createElement('template');
 header.innerHTML=p2PrintHeader(title);
 const letterhead=header.content.querySelector('.official-letterhead')?.outerHTML||'';
 return '<article class="p2-identity-decoration" data-style="'+themeKey+'" style="--part-ink:'+theme[1]+';--part-line:'+theme[2]+'">'+
 letterhead+'<div class="p2-identity-content"><div><span class="p2-identity-kicker">'+(kind==='cover'?'ملف المدرسة':'فاصل القسم')+'</span>'+
 '<h1 class="p2-identity-title">'+esc(title)+'</h1>'+(kind==='cover'&&config.subtitle?'<p>'+esc(config.subtitle)+'</p>':'')+
 '</div><aside><span class="p2-identity-mark" aria-hidden="true">'+esc(meta.icon||'◈')+'</span><p>'+esc(school.name)+'</p>'+
 (config.year&&school.basic?.academicYear?'<p>العام الدراسي '+esc(school.basic.academicYear)+'</p>':'')+'</aside></div>'+
 '<footer class="p2-identity-cover-footer">'+(config.year?esc(school.basic?.academicYear||''):'')+'</footer></article>';
}

const p2IdentityDocuments=()=>[
 ...p2Sections.filter(([key])=>!['interventions','updated'].includes(key)),
 ['professional','التطوير المهني المستمر','✧'],['analysis','التحليل التربوي المعتمد','▥'],
];
async function p2IdentityDocument(key){
 const functions={schoolData:schoolDataDocument,swot:p2PrintSwot,diagnosis:p2PrintDiagnosis,stakeholders:p2PrintStakeholders,
  overall:()=>p2PrintPerformance(p2State().activePerformanceType||'external'),development:p2PrintDevelopmentOverview,
  followup:()=>Object.keys(p2DomainNames).map(id=>p2PrintFollowup(id)).join('')};
 if(functions[key])return functions[key]();
 if(key==='professional')return p2PrintDevelopmentOverview();
 if(key==='analysis'){
  const scope=p2AnalysisScope(),slot=p2AnalysisSlot(scope),record=slot?.free?.approved||slot?.approved;
  return record?p2AnalysisReport(record,scope,false).html:'';
 }
 return p2GenericPrint(key);
}

function p2ColorBinaryAnswers(root){
 for(const cell of root.querySelectorAll('td,dd,.basic-print-grid p')){
  if(cell.querySelector('input,select,textarea,button,a,svg,img,table,td'))continue;
  const value=cell.textContent.trim();
  if(value==='نعم'||value==='لا')cell.dataset.binaryAnswer=value;
 }
}
function p2BinaryAnswerCSS(){
 return '[data-binary-answer="نعم"]{background:#e0f3e5!important;color:#15542d!important}[data-binary-answer="لا"]{background:#fbe4e4!important;color:#8a2525!important}[data-binary-answer]{font-weight:700;print-color-adjust:exact;-webkit-print-color-adjust:exact}';
}
function p2SharedTableCSS(scope,compact=false){
 const cell=scope+' table :is(th,td)';
 const inline=':is(a,span,b,strong,small,i,label,button,code)';
 return `
 ${cell}{box-sizing:border-box;min-inline-size:0!important;height:auto!important;
  max-height:none!important;vertical-align:middle!important;text-align:center;
  white-space:normal!important;overflow-wrap:anywhere!important;overflow:visible!important}
 ${cell} :is(div,p,ul,ol,li,dl,dt,dd,${inline}){box-sizing:border-box;
  min-inline-size:0!important;max-inline-size:100%!important;white-space:normal!important;
  overflow-wrap:anywhere!important;text-overflow:clip!important}
 ${cell} :is(img,svg,canvas,input,select,textarea){box-sizing:border-box;min-inline-size:0!important;max-inline-size:100%!important}
 ${cell} :is([class*="badge"],[class*="pill"],.plan-board-overdue){
  display:inline-block!important;max-inline-size:100%!important;text-align:center;
  line-height:1.25;vertical-align:middle;white-space:normal!important;
  ${compact?'font-size:.85em!important;padding:.12em .28em!important;margin-inline:0!important;':''}}
 ${cell} :is([class*="badge"],[class*="pill"]) > :is(i,svg){max-width:1em;max-height:1em}
 ${cell}[data-table-long]{text-align:start!important}
 ${cell}[data-table-long] :is(p,li,dd){text-align:start}
 ${scope} table tr{height:auto!important;max-height:none!important}
 ${compact?`${scope} table{width:100%!important;max-width:100%!important;min-width:0!important;
   table-layout:fixed!important;margin-inline:auto!important}
   ${scope} table thead{display:table-header-group}
   ${scope} table tr{break-inside:avoid}`:''}
 `;
}

function p2PrepareSharedTables(root,distribute=false){
 for(const table of root.querySelectorAll('table')){
  const rows=[...table.rows];
  for(const row of rows)for(const cell of row.cells){
   cell.toggleAttribute('data-table-long',cell.tagName==='TD'&&
    ((cell.textContent||'').trim().length>=55||!!cell.querySelector('ul,ol')));
  }
  const count=rows[0]?.cells.length||0;
  if(!distribute||count<2||table.querySelector(':scope > colgroup')||
   rows.some(row=>row.cells.length!==count||[...row.cells].some(cell=>cell.colSpan!==1||cell.rowSpan!==1||cell.hidden)))continue;
  const weights=Array(count).fill(1);
  for(const row of rows)for(const [index,cell] of [...row.cells].entries()){
   weights[index]=Math.max(weights[index],Math.min(3,Math.sqrt((cell.textContent||'').trim().length/24)));
  }
  const total=weights.reduce((sum,value)=>sum+value,0);
  const group=table.ownerDocument.createElement('colgroup');
  for(const weight of weights){
   const col=table.ownerDocument.createElement('col');
   col.style.width=(weight/total*100)+'%';
   group.append(col);
  }
  table.insertBefore(group,table.caption?table.caption.nextSibling:table.firstChild);
 }
}

function p2InstallSharedTables(){
 const selector=':is(#app,#adminDashboard,.p2-work-page,main)';
 const style=document.createElement('style');
 style.textContent=p2SharedTableCSS(selector)+'@media print{'+p2SharedTableCSS(selector,true)+'}';
 document.head.append(style);
 let queued=false;
 const refresh=()=>{
  if(queued)return;
  queued=true;
  requestAnimationFrame(()=>{queued=false;p2PrepareSharedTables(document)});
 };
 new MutationObserver(refresh).observe(document.body,{childList:true,subtree:true,characterData:true});
 refresh();
}
p2InstallSharedTables();

function p2FlowPageCSS(metrics){
 const previewGap=5;
 return p2SharedTableCSS('.p2-flow-sheet',true)+p2BinaryAnswerCSS()+'.p2-flow-sheet{box-sizing:border-box;position:relative;display:flow-root;margin:0 0 '+previewGap+'mm!important;border:0!important;background:white}.p2-flow-sheet>.official-letterhead,.p2-flow-sheet>.pair-header{display:grid!important;direction:rtl;grid-template-columns:minmax(0,1fr) 34mm minmax(0,1fr);height:auto!important;min-height:25mm!important;margin:0 0 5mm!important;border:0!important}.p2-flow-sheet .p2-urgent-card{border:0!important;box-shadow:none!important}.p2-flow-sheet :is(h1,h2,h3){break-after:avoid-page}.p2-flow-sheet p{orphans:3;widows:3}.p2-flow-sheet .plan-ops-scroll{overflow:visible!important;border:0}.p2-flow-sheet [hidden]{display:none!important}.p2-flow-sheet .letterhead-ministry{display:flex!important;flex-direction:column;align-items:flex-end}.p2-flow-sheet .p2-evidence-bag{align-self:center;display:grid;gap:1mm;margin-top:1mm;text-align:center}.p2-evidence-bag :is(a,strong){display:block;color:#175c4e;border:1px solid #a8c6be;border-radius:4px;padding:1mm 2mm;font-size:11pt;font-weight:800;line-height:1.25}.p2-evidence-bag small{display:block}.p2-flow-sheet td:has(.p2-treatment-owner){text-align:center!important;vertical-align:middle!important}.p2-treatment-owner{white-space:nowrap}.p2-flow-sheet>.p2-paper-content{display:flow-root;min-height:0!important;height:auto!important}'+
 '@media print{.p2-flow-sheet thead{display:table-header-group}.p2-flow-sheet tr{break-inside:avoid}}';
}
// In a dedicated report iframe, measure with the same author rules as the printer.
function p2UsePrintLayout(doc){
 function activate(rules){
  for(const rule of rules){
   if(rule.media?.mediaText.trim()==='print')rule.media.mediaText='all';
   if(rule.cssRules)activate(rule.cssRules);
  }
 }
 for(const sheet of doc.styleSheets){
  if(sheet.ownerNode?.hasAttribute('data-paper-engine'))continue;
  try{activate(sheet.cssRules)}catch(error){if(error.name!=='SecurityError')throw error}
 }
}
function p2PhysicalPageCSS(metrics){
 const {width,height,marginTop,marginRight,marginBottom,marginLeft}=metrics;
 return `main[data-basmah-paper]{padding:0!important;background:transparent!important}
 main[data-basmah-paper] > .p2-identity-sheet{
   display:flow-root!important;position:relative!important;overflow:visible!important;
   box-sizing:border-box!important;width:${width}mm!important;height:calc(${height}mm - .7mm)!important;
   min-height:0!important;padding:${marginTop}mm ${marginRight}mm ${marginBottom}mm ${marginLeft}mm!important;}
 .p2-content-boundary{position:absolute;right:${marginRight}mm;left:${marginLeft}mm;
   bottom:${marginBottom}mm;height:0;visibility:hidden;pointer-events:none}
 @media screen{main[data-basmah-paper]{transform:scale(var(--p2-preview-scale,1))!important;
  width:${width}mm!important;margin:12px auto 28px!important;transform-origin:top center}}
 @page basmahPaper{size:${width}mm ${height}mm;margin:0}
 @media print{
 html:has([data-basmah-paper]),body:has([data-basmah-paper]),main[data-basmah-paper]{
   page:basmahPaper!important;width:auto!important;max-width:none!important;
   height:auto!important;min-height:0!important;margin:0!important;padding:0!important;
   border:0!important;outline:0!important;transform:none!important;overflow:visible!important;
 }
 main[data-basmah-paper] > .p2-identity-sheet{
   page:basmahPaper!important;box-sizing:border-box!important;width:${width}mm!important;
   max-width:none!important;height:calc(${height}mm - .7mm)!important;min-height:0!important;
   margin:0!important;padding:${marginTop}mm ${marginRight}mm ${marginBottom}mm ${marginLeft}mm!important;
   border:0!important;outline:0!important;box-shadow:none!important;position:relative!important;
   break-inside:avoid-page!important;break-after:page!important;
 }
 main[data-basmah-paper] > .p2-identity-sheet:nth-last-child(1 of :not([hidden])){break-after:auto!important}
 main[data-basmah-paper] > .p2-identity-sheet :is(section,table,main){page:basmahPaper!important}
 }`;
}

function p2PaperNumbers(main,settings){
 const sheets=[...main.querySelectorAll(':scope > .p2-identity-sheet:not([hidden])')];
 const format=new Intl.NumberFormat('ar-SA-u-nu-latn',{useGrouping:false});
 sheets.forEach((sheet,index)=>{
  const number=sheet.querySelector(':scope > .p2-paper-number');
  number.hidden=!settings.pageNumbers;
  number.textContent='صفحة '+format.format(index+1)+' من '+format.format(sheets.length);
 });
}

function p2IdentityPaginate(main,metrics,settings,reportHeader=null){
 const doc=main.ownerDocument;
 if(typeof p2RenderDigits==='function'){p2RenderDigits(main);if(reportHeader)p2RenderDigits(reportHeader);}
 p2ColorBinaryAnswers(main);
 p2PrepareSharedTables(main,true);
 const identityParts=main.p2IdentitySource||[...main.querySelectorAll(':scope > [data-identity-part]')].map(node=>node.cloneNode(true));
 const hasParts=identityParts.length>0;
 if(hasParts)main.p2IdentitySource=identityParts;
 const header=(reportHeader||main.querySelector('.official-letterhead'))?.cloneNode(true);
 const fallback=doc.createElement('template');
 if(!header?.querySelector('.letterhead-details')&&typeof p2PrintHeader==='function')fallback.innerHTML=p2PrintHeader('');
 const letterhead=header?.querySelector('.letterhead-details')?header:fallback.content.querySelector('.official-letterhead');
 if(letterhead){
  letterhead.className='official-letterhead p2-paper-letterhead';
  letterhead.removeAttribute('style');
  const schoolLogo=letterhead.querySelector('.letterhead-school-logo');
  if(!schoolLogo?.querySelector('img[src]:not([src=""])')||settings.showSchoolLogo===false){
   schoolLogo?.remove();
   letterhead.classList.add('p2-letterhead-no-school-logo');
  }
  const links=main.querySelector('[data-p2-header-links]');
  if(links){
   const bag=links.cloneNode(true);
   bag.removeAttribute('data-p2-header-links');bag.className='p2-evidence-bag';
   letterhead.querySelector('.letterhead-ministry')?.append(bag);
  }
 }
 const source=hasParts?identityParts:[main.cloneNode(true)];
 const parts=source.map(part=>part.cloneNode(true));
 for(const part of parts)part.querySelectorAll('.official-letterhead,.pair-header,[data-p2-header-links]').forEach(node=>node.remove());
 main.replaceChildren();
 main.dataset.identityIndexed='';
 main.dataset.basmahPaper='';
 const tableHeadings=new Map(),sectionHeadings=new Map();
 let sheet,body,clones,failed=false;
 const pageNumbers=new Map(),sheets=[];
 const pageOwners=new WeakMap();
 const addPage=()=>{
  sheet=doc.createElement('section');
  sheet.className='p2-identity-sheet';
  const pageFrame=doc.createElement('div');
  pageFrame.className='p2-print-page-frame';
  pageFrame.setAttribute('aria-hidden','true');
  for(let i=0;i<4;i++)pageFrame.append(doc.createElement('span'));
  const number=doc.createElement('footer');
  number.className='p2-paper-number';
  number.hidden=true;
  const boundary=doc.createElement('div');
  boundary.className='p2-content-boundary';
  boundary.setAttribute('aria-hidden','true');
  sheet.append(pageFrame);
  sheet.classList.add('p2-flow-sheet');
  if(letterhead&&settings.header!==false)sheet.append(letterhead.cloneNode(true));
  body=doc.createElement('div');
  body.className='p2-paper-content';
  sheet.append(body,boundary,number);
  main.append(sheet);
  pageOwners.set(body,{sheet,boundary});
  clones=new Map();
  sheets.push(sheet);
 };
 function fits(region){
  const {sheet,boundary}=pageOwners.get(region);
  const paper=sheet.getBoundingClientRect();
  const scale=paper.width/(metrics.width*96/25.4);
  if(!scale)return false;
  const area=region.getBoundingClientRect(), edge=boundary.getBoundingClientRect();
  const bottom=Math.max(area.bottom,area.top+region.scrollHeight*scale);
  return bottom<=edge.top-.5*scale&&region.scrollWidth<=region.clientWidth+1;
 }
 function availableHeight(region){
  const {sheet,boundary}=pageOwners.get(region);
  const scale=sheet.getBoundingClientRect().width/(metrics.width*96/25.4);
  return Math.max(0,(boundary.getBoundingClientRect().top-region.getBoundingClientRect().top)/(scale||1)-1);
 }
 function appendUnit(unit){
  const created=[];
  let container=body;
  for(const ancestor of unit.parents){
   if(!clones.has(ancestor)){
    const copy=ancestor.cloneNode(false);
    if(ancestor.tagName==='TABLE')for(const child of ancestor.children)
     if(['CAPTION','COLGROUP','THEAD'].includes(child.tagName))copy.append(child.cloneNode(true));
    container.append(copy);clones.set(ancestor,copy);created.push([ancestor,copy]);
   }
   container=clones.get(ancestor);
  }
  const openedTable=created.find(([node])=>node.tagName==='TABLE')?.[0];
  const repeated=openedTable&&tableHeadings.get(openedTable);
  const heading=(unit.heading||repeated)?.cloneNode(true);
  const openedSection=created.find(([node])=>sectionHeadings.has(node));
  const sectionTitle=openedSection&&sectionHeadings.get(openedSection[0]).cloneNode(true);
  if(sectionTitle)openedSection[1].prepend(sectionTitle);
  if(heading){
   const table=container.closest('table');
   if(table)table.before(heading);
   else container.append(heading);
  }
  const elements=unit.nodes.map(node=>node.cloneNode(true));
  container.append(...elements);
  if(fits(body))return true;
  heading?.remove();sectionTitle?.remove();
  elements.forEach(node=>node.remove());
  for(const [node,copy] of created.reverse()){copy.remove();clones.delete(node)}
  return false;
 }
 function units(node,parents=[]){
  if(node.matches('table')){
   const rows=[...node.tBodies].flatMap(tbody=>{
    const rows=[...tbody.rows], ancestors=[...parents,node,tbody];
    return tbody.hasAttribute('data-print-row-group')&&rows.length>1
     ?[{parents:ancestors,nodes:rows}]
     :rows.map(row=>({parents:ancestors,nodes:[row]}));
   });
   return rows.length?rows:[{parents,nodes:[node]}];
  }
  if(node.matches('.official-letterhead,.official-title,thead,figure,.p2-print-criteria,.swot-print-layout,.vision-report-intro')||
     !node.children.length||!node.matches('section,article,div,main,dl,ol,ul'))return [{parents,nodes:[node]}];
  if([...node.childNodes].some(child=>child.nodeType===3&&child.textContent.trim()))return [{parents,nodes:[node]}];
  // Each orientation keeps only its own SWOT tables before measuring rows.
  const orientation=settings.orientation==='portrait'?'portrait':'landscape';
  const inner=[...parents,node],children=[...node.children].filter(child=>!child.hidden&&
     child.dataset.previewHidden!=='true'&&child.dataset.previewEmpty!=='true'&&
     (!child.dataset.printOrientation||child.dataset.printOrientation===orientation));
  if(node.hasAttribute('data-print-new-page')&&!children.some(child=>!child.matches('.official-title')))return [];
  const rows=children.flatMap(child=>units(child,inner));
  if(rows[0]?.nodes[0]?.matches('.official-title')&&rows[1]){
   sectionHeadings.set(node,rows.shift().nodes[0]);
  }
  for(let i=rows.length-2;i>=0;i--){
   const next=rows[i+1];
   const title=rows[i].nodes.length===1&&rows[i].nodes[0];
   if(title&&title.matches('h1,h2,h3,.official-title')&&next.nodes[0]?.tagName==='TR'&&!next.heading){
    next.heading=title;
    const table=next.parents.findLast(parent=>parent.tagName==='TABLE');
    if(table)tableHeadings.set(table,title);
    rows.splice(i,1);
   }
  }
  for(let i=rows.length-2;i>=0;i--){
   if(rows[i].nodes.some(n=>n.matches('h1,h2,h3,.official-letterhead,.official-title'))&&
      rows[i].parents.at(-1)===rows[i+1].parents.at(-1)){
    rows[i].nodes.push(...rows[i+1].nodes);rows.splice(i+1,1);
   }
  }
  return rows;
 }
 function rowFragments(unit){
  if(unit.fragment)return [];
  const row=unit.nodes.length===1&&unit.nodes[0];
  if(!row||row.tagName!=='TR'||[...row.cells].some(cell=>cell.rowSpan>1))return [];
  const pieces=[...row.cells].map(cell=>{
   const walker=doc.createTreeWalker(cell,NodeFilter.SHOW_TEXT,{
    acceptNode:node=>node.parentElement.closest('svg,style,script,[hidden]')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT
   });
   const nodes=[];
   while(walker.nextNode())nodes.push(walker.currentNode);
   const text=nodes.map(node=>node.data).join('');
   if(text.length<=160)return [cell.cloneNode(true)];
   const cuts=[0];
   while(text.length-cuts.at(-1)>160){
    const start=cuts.at(-1),space=text.lastIndexOf(' ',start+160);
    cuts.push(space>start+80?space+1:start+160);
   }
   cuts.push(text.length);
   function endpoint(offset,set){
    for(const node of nodes){
     if(offset<=node.length){set(node,offset);return}
     offset-=node.length;
    }
   }
   return cuts.slice(1).map((end,index)=>{
    const range=doc.createRange();
    if(index===0)range.setStart(cell,0);
    else endpoint(cuts[index],(node,offset)=>range.setStart(node,offset));
    if(end===text.length)range.setEnd(cell,cell.childNodes.length);
    else endpoint(end,(node,offset)=>range.setEnd(node,offset));
    const fragment=cell.cloneNode(false);
    fragment.append(range.cloneContents());
    return fragment;
   });
  });
  const count=Math.max(...pieces.map(parts=>parts.length));
  if(count===1)return [];
  return Array.from({length:count},(_,index)=>{
   const copy=row.cloneNode(false);
   [...row.cells].forEach((cell,j)=>copy.append(pieces[j][index]||cell.cloneNode(false)));
   return {...unit,heading:index===0?unit.heading:null,nodes:[copy],fragment:true};
  });
 }
 function splitTextUnit(unit){
  const index=unit.nodes.findIndex(node=>node.matches('[data-print-split-text]'));
  if(index<0)return [];
  const paragraph=unit.nodes[index];
  const text=paragraph.textContent;
  if(text.length<180)return [];
  const midpoint=Math.floor(text.length/2);
  const space=text.lastIndexOf(' ',midpoint);
  const cut=space>midpoint/2?space+1:midpoint;
  const fragments=[text.slice(0,cut),text.slice(cut)].map(value=>{
   const copy=paragraph.cloneNode(false);
   copy.textContent=value;
   return copy;
  });
  return [{...unit,nodes:[...unit.nodes.slice(0,index),fragments[0]]},
   {...unit,heading:null,nodes:[fragments[1],...unit.nodes.slice(index+1)]}];
 }
 const indexPart=source.find(part=>part.dataset.identityPart==='index');
 let indexBody;
 for(const part of parts){
  const kind=part.dataset.identityPart;
  addPage();
  if(kind==='index'){indexBody=body;continue}
  if(kind==='cover'||kind==='divider'){
   body.style.height=availableHeight(body)+'px';
   body.append(...[...part.children].map(node=>node.cloneNode(true)));
   if(!fits(body))failed=true;
   if(kind==='divider'&&!pageNumbers.has(part.dataset.identityTarget))pageNumbers.set(part.dataset.identityTarget,sheets.length);
   continue;
  }
  pageNumbers.set(part.dataset.identityTarget,sheets.length);
  const children=[...part.children].flatMap(node=>units(node));
  if(!children.length){sheet.remove();sheets.pop();continue}

  let lastSection;
  for(let i=0;i<children.length;i++){
   const unit=children[i];
   const section=unit.parents.find(parent=>parent.hasAttribute('data-print-new-page'));
   if(section&&section!==lastSection&&body.children.length)addPage();
   lastSection=section;
   const table=unit.parents.findLast(parent=>parent.tagName==='TABLE');
   if(table&&unit.nodes[0]?.tagName==='TR'&&!clones.has(table)){
    let end=i;
    while(end<children.length&&end<i+7&&children[end].parents.at(-1)===unit.parents.at(-1)&&
      !children[end].fragment&&(end===i||!children[end].heading))end++;
    const group=children.slice(i,end), next=children[end];
    const continues=next?.parents.includes(table);
    if(group.length>1&&group.length<=6&&!continues){
     const together={...unit,nodes:group.flatMap(row=>row.nodes)};
     if(appendUnit(together)){i=end-1;continue}
     if(body.children.length){
      const previous={sheet,body,clones};
      addPage();
      if(appendUnit(together)){i=end-1;continue}
      sheet.remove();sheets.pop();({sheet,body,clones}=previous);
     }
    }
   }
   if(appendUnit(unit))continue;
   if(body.children.length>0&&!unit.heading&&unit.nodes.some(node=>node.matches('[data-print-split-text]'))){
    const textPieces=splitTextUnit(unit);
    if(textPieces.length&&appendUnit(textPieces[0])){
     children.splice(i+1,0,textPieces[1]);
     continue;
    }
   }
   if(body.children.length>0){
    addPage();
    if(appendUnit(unit))continue;
   }
   if(unit.nodes.length>1&&unit.nodes.every(node=>node.tagName==='TR')){
    const split=unit.nodes.map((node,index)=>({...unit,nodes:[node],heading:index===0?unit.heading:undefined}));
    children.splice(i,1,...split);
    i--;
    continue;
   }
   const fragments=splitTextUnit(unit);
   if(!fragments.length)fragments.push(...rowFragments(unit));
   if(fragments.length){
    children.splice(i,1,...fragments);
    i--;
    continue;
   }
   failed=true;
   let nest=body;
   for(const ancestor of unit.parents){
    const copy=ancestor.cloneNode(false);
    if(ancestor.tagName==='TABLE')for(const node of ancestor.children)
      if(['CAPTION','COLGROUP','THEAD'].includes(node.tagName))copy.append(node.cloneNode(true));
    nest.append(copy);nest=copy;
   }
   if(unit.heading){const target=nest.closest('table');if(target)target.before(unit.heading.cloneNode(true));else nest.append(unit.heading.cloneNode(true));}
   nest.append(...unit.nodes.map(node=>node.cloneNode(true)));
  }
 }
 if(indexBody){
  indexBody.append(...[...parts.find(part=>part.dataset.identityPart==='index').children].map(node=>node.cloneNode(true)));
  for(const cell of indexBody.querySelectorAll('[data-index-target]'))cell.textContent=p2Ar(pageNumbers.get(cell.dataset.indexTarget)||1);
  if(!fits(indexBody))failed=true;
 }
 if(sheets.some(page=>!fits(page.querySelector('.p2-paper-content'))))failed=true;
 p2PaperNumbers(main,settings);
 return {pages:sheets.length,failed};
}

function p2IdentityPage(){
 const current=p2IdentitySettings(p2State().printIdentity);
 const documents=p2IdentityDocuments();
 const option=(value,label,selected)=>'<option value="'+esc(value)+'"'+(value===selected?' selected':'')+'>'+esc(label)+'</option>';
 const select=(key,label,choices)=>'<label class="field">'+label+'<select name="'+key+'">'+choices.map(([value,text])=>option(value,text,current[key])).join('')+'</select></label>';
 const input=(key,label,type='text')=>'<label class="field">'+label+'<input name="'+key+'" type="'+type+'" value="'+esc(current[key])+'"'+(type==='number'?' min="10" max="20" step="1"':' maxlength="150"')+'></label>';
 const check=(key,label,value)=>'<label><input name="'+key+'" type="checkbox"'+(value?' checked':'')+'> '+label+'</label>';
 const themes=Object.entries(p2IdentityThemes).map(([key,value])=>[key,value[0]]);
 const rows=documents.map(([key,label])=>'<li data-identity-section="'+key+'"><label><input type="checkbox" value="'+key+'"'+(Object.hasOwn(p2DomainNames,key)?' checked':'')+'> '+esc(label)+'</label>'+
  '<div><button type="button" data-identity-move="up" aria-label="تحريك '+esc(label)+' للأعلى">↑</button> <button type="button" data-identity-move="down" aria-label="تحريك '+esc(label)+' للأسفل">↓</button></div></li>').join('');
 return pageHeader('التصميم والهوية البصرية',school.name)+'<button type="button" data-p2-route="improvementTemplates">⌂ رجوع إلى الرئيسية</button>'+
 '<form class="panel p2-identity-form" id="p2IdentityForm"><h2>هوية مطبوعات المدرسة</h2><div class="plan-proposal-fields">'+
 select('theme','الهوية الموحدة',themes)+select('cover','قالب الغلاف',[['same','مطابق للهوية'],...themes])+
 select('divider','قالب الفواصل',[['same','مطابق للهوية'],...themes])+select('orientation','اتجاه A4',[['landscape','أفقي'],['portrait','عمودي']])+
 ('<label class="field">الخط<select name="font">'+p2FontOptions(current.font,true)+'</select></label>')+input('size','حجم الخط','number')+
 input('accent','لون العناوين المخصص (مثل #176b58)')+
 select('tableStyle','حدود الجداول',[['grid','شبكة كاملة'],['lines','خطوط أفقية']])+
 select('titleAlign','محاذاة العنوان',[['center','توسيط'],['start','يمين']])+input('title','عنوان الغلاف')+input('subtitle','العنوان الفرعي')+'</div>'+
 '<div class="actions">'+check('frame','إطار الصفحات',current.frame)+check('schoolLogo','شعار المدرسة',current.schoolLogo)+
 check('year','العام الدراسي على الغلاف والفواصل',current.year)+check('pageNumbers','ترقيم الصفحات',current.pageNumbers)+'</div>'+
 '<details><summary>تصميم خاص لكل نموذج</summary><div class="plan-proposal-fields">'+documents.map(([key,label])=>'<label class="field">'+esc(label)+
 '<select name="override:'+key+'">'+[['','الهوية الموحدة'],...themes].map(([value,text])=>option(value,text,current.overrides[key]||'')).join('')+'</select></label>').join('')+'</div></details>'+
 '<div class="actions"><button class="primary" type="submit">حفظ هوية المدرسة</button><button type="button" data-identity-reset>استعادة الافتراضي</button></div>'+
 '<h2>إخراج المطبوعات</h2><div class="actions">'+check('includeCover','إدراج الغلاف',true)+check('includeDividers','إدراج الفواصل',true)+
 check('includeIndex','إدراج الفهرس',true)+'</div><ol class="p2-identity-order">'+rows+'</ol>'+
 '<div class="actions">'+[['cover','معاينة الغلاف'],['divider','معاينة الفواصل'],['index','طباعة الفهرس'],['bundle','معاينة الملف الموحّد / حفظ PDF']].map(([key,label])=>
 '<button type="button" data-identity-preview="'+key+'">'+label+'</button>').join('')+'</div><p role="status" data-identity-status></p></form>';
}

function p2BindIdentityPage(){
 const form=document.querySelector('#p2IdentityForm');if(!form)return;
 const status=form.querySelector('[data-identity-status]');
 p2CheckFontOptions(form.elements.font);
 const value=()=>{
  const fields=new FormData(form),result=Object.fromEntries(fields);
  result.font=form.elements.font.value;
  for(const key of ['frame','schoolLogo','year','pageNumbers'])result[key]=fields.has(key);
  result.overrides=Object.fromEntries([...fields].filter(([key,value])=>key.startsWith('override:')&&value).map(([key,value])=>[key.slice(9),value]));
  return p2IdentitySettings(result);
 };
 form.onsubmit=async event=>{
  event.preventDefault();
  const config=value();
  if(!config.font||form.elements.font.selectedOptions[0]?.disabled){
   status.textContent=p2FontIssue(form.elements.font.value||'Arial');return;
  }
  p2State().printIdentity=config;persist();
  try{if(window.basmahCloud?.role?.())await window.basmahCloud.saveNow();status.textContent='حُفظت هوية هذه المدرسة.'}
  catch(error){status.textContent=error.message}
 };
 form.onclick=async event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.matches('[data-identity-reset]')){
   if(!confirm('استعادة الإعدادات الافتراضية للهوية؟'))return;
   p2State().printIdentity=p2IdentitySettings();persist();
   try{if(window.basmahCloud?.role?.())await window.basmahCloud.saveNow();render()}catch(error){status.textContent=error.message}
  }
  if(button.dataset.identityMove){
   const row=button.closest('li');
   if(button.dataset.identityMove==='up')row.previousElementSibling?.before(row);else row.nextElementSibling?.after(row);
   button.focus();
  }
  const mode=button.dataset.identityPreview;if(!mode)return;
  button.disabled=true;status.textContent='جارٍ إعداد المعاينة…';
  try{
   const config=value(),selected=[...form.querySelectorAll('[data-identity-section] input:checked')].map(el=>el.value);
   const entries=selected.map(key=>p2IdentityDocuments().find(item=>item[0]===key)).filter(Boolean);
   if(mode!=='cover'&&!entries.length)throw Error('حدد قسمًا واحدًا على الأقل.');
   const part=(kind,markup,target='')=>'<div data-identity-part="'+kind+'" data-identity-target="'+esc(target)+'">'+markup+'</div>';
   const cover=part('cover',p2IdentityDecoration('cover',config.title||'ملف التحسين المدرسي',config));
   const divider=([key,label,icon])=>part('divider',p2IdentityDecoration('divider',label,config,{icon}),key);
   const index=rows=>part('index','<div class="p2-identity-index">'+p2PrintHeader('فهرس الملف')+
    '<table class="report-content-table"><thead><tr><th>القسم</th><th>الصفحة</th></tr></thead><tbody>'+rows.map(([key,label])=>
     '<tr><td>'+esc(label)+'</td><td data-index-target="'+esc(key)+'">—</td></tr>').join('')+'</tbody></table></div>');
   let html=mode==='cover'?cover:mode==='divider'?entries.map(divider).join(''):'';
   if(mode==='bundle'||mode==='index'){
    const include={cover:form.elements.includeCover.checked,index:form.elements.includeIndex.checked,dividers:form.elements.includeDividers.checked};
    const results=await Promise.all(entries.map(async item=>[item,await p2IdentityDocument(item[0])]));
    const available=results.filter(([,markup])=>String(markup||'').trim());
    if(!available.length)throw Error('لم تتوفر تقارير للأقسام المحددة.');
    html=(include.cover?cover:'')+(mode==='index'||include.index?index(available.map(([item])=>item)):'')+
     available.map(([item,markup])=>(include.dividers?divider(item):'')+
       part('content','<div data-identity-report="'+(config.overrides[item[0]]||config.theme)+'" style="--identity-ink:'+p2IdentityThemes[config.overrides[item[0]]||config.theme][1]+'">'+markup+'</div>',item[0])).join('');
   }
   await p2ShowPrint(html,false,{identity:config,title:config.title,paper:'A4',independent:true,identityIndexOnly:mode==='index'});
   status.textContent='';
  }catch(error){status.textContent=error.message}
  finally{button.disabled=false}
 };
}

function p2PageMarginValues(p={}){const cm=(key)=>Math.max(0,Math.min(10,Number.isFinite(Number(p[key]))?Number(p[key]):2.54))*10;const gutter=Math.max(0,Math.min(5,Number.isFinite(Number(p.gutterCm))?Number(p.gutterCm):0))*10,top=cm('marginTopCm'),bottom=cm('marginBottomCm'),right=cm('marginRightCm'),left=cm('marginLeftCm');return {top,right:right+(p.gutterPosition==='right'?gutter:0),bottom,left:left+(p.gutterPosition==='left'?gutter:0),gutter};}

function reportFrameControls(p,attribute){
 const option=(value,label)=>'<option value="'+value+'" '+((p.frameStyle||(p.frame===false?'none':'single'))===value?'selected':'')+'>'+label+'</option>';
 return '<label>إطار الصفحة<select '+attribute+'="frameStyle">'+
  [['none','بدون إطار'],['single','مفرد'],['double','مزدوج'],['thin','رفيع'],['geometric','هندسي'],['corners','زخارف ركنية']].map(([v,l])=>option(v,l)).join('')+'</select></label>'+
  '<label>لون الإطار<input type="color" '+attribute+'="frameColor" value="'+esc(/^#[0-9a-f]{6}$/i.test(p.frameColor||'')?p.frameColor:'#718679')+'"></label>'+
  '<label>سماكة الإطار (مم)<input type="number" min=".15" max="2" step=".05" '+attribute+'="frameWeight" value="'+esc(p.frameWeight??.35)+'"></label>'+
  '<label>بعد الإطار عن الحافة (مم)<input type="number" min="0" max="35" step=".5" '+attribute+'="frameInset" value="'+esc(p.frameInset??12)+'"></label>'+
  '<label><input type="checkbox" '+attribute+'="pageNumbers" '+(p.pageNumbers?'checked':'')+'> ترقيم الصفحات</label>';
}
function p2FrameGeometry(p, margins){
 const style=p.frameStyle||(p.frame===false?'none':'single');
 const bounded=(value,min,max,fallback)=>value!==''&&Number.isFinite(Number(value))?Math.max(min,Math.min(max,Number(value))):fallback;
 const distance=bounded(p.frameInset,0,35,12);
 const weight=bounded(p.frameWeight,.15,2,.35);
 const stroke=style==='thin'?Math.min(weight,.25):style==='double'?Math.max(weight,.75):weight;
 const bottom=p.pageNumbers?Math.max(distance,Math.min(9,margins.bottom)):distance;
 return {style,distance,stroke,bottom};
}

function p2FrameSafeMargins(settings,margins){
 const {style,distance,stroke,bottom}=p2FrameGeometry(settings,margins);
 const footer=settings.pageNumbers?16:0;
 if(style==='none')return {...margins,bottom:Math.max(margins.bottom,footer)};
 const clearance=stroke+10;
 const lateralClearance=settings.treatmentWide===true?stroke+4:clearance;
 return {...margins,
  top:Math.max(margins.top,distance+clearance),
  right:Math.max(margins.right,distance+lateralClearance),
  bottom:Math.max(margins.bottom,bottom+Math.max(clearance,footer+stroke)),
  left:Math.max(margins.left,distance+lateralClearance)};
}

function reportPageFurniture(p,m=p2PageMarginValues(p)){
 const names=['',' basmahReportPortrait',' basmahReportLandscape',' improvementLandscape',' basmahIdentity',' basmahFlow'];
 const counterContent=p.pageNumbers?'content:"صفحة " counter(page) " من " counter(pages);font:8pt Arial;color:#52665a':'content:none';
 const counters=names.map(name=>'@page'+name+'{@bottom-center{'+counterContent+'}}').join('');
 const noOld='@media print{body:has(.p2-print-document)::before,body:has(.p2-print-document)::after{content:none!important;display:none!important}}';
 const {style,distance,stroke,bottom}=p2FrameGeometry(p,p2PageMarginValues(p));
 const color=/^#[0-9a-f]{6}$/i.test(p.frameColor||'')?p.frameColor:'#718679';
 const numberBottom=(style==='none'?0:bottom+stroke)+2.5;
 const line=stroke+'mm '+(style==='double'?'double':'solid')+' '+color;
 const frame='main[data-basmah-paper]>.p2-identity-sheet>.p2-print-page-frame';
 const number='main[data-basmah-paper]>.p2-identity-sheet>.p2-paper-number';
 return counters+noOld+`
 ${frame}{display:${style==='none'?'none':'block'}!important;position:absolute!important;box-sizing:border-box;
   pointer-events:none;z-index:2;inset:${distance}mm ${distance}mm ${bottom}mm;height:auto;
   border:${style==='corners'?'0':line};print-color-adjust:exact}
 ${frame}>span{display:${['geometric','corners'].includes(style)?'block':'none'};position:absolute;width:10mm;height:10mm;border:0 solid ${color};box-sizing:border-box}
 ${frame}>span:nth-child(1){top:0;left:0;border-top-width:${stroke}mm;border-left-width:${stroke}mm}
 ${frame}>span:nth-child(2){top:0;right:0;border-top-width:${stroke}mm;border-right-width:${stroke}mm}
 ${frame}>span:nth-child(3){bottom:0;left:0;border-bottom-width:${stroke}mm;border-left-width:${stroke}mm}
 ${frame}>span:nth-child(4){bottom:0;right:0;border-bottom-width:${stroke}mm;border-right-width:${stroke}mm}
 ${number}:not([hidden]){display:block;position:absolute;inset-inline:0;bottom:${numberBottom}mm;
   height:4mm;font:8pt/4mm Arial,sans-serif;color:#52665a;text-align:center;pointer-events:none}
 @media print{
   ${number}:not([hidden]){display:block;position:absolute;inset-inline:0;bottom:${numberBottom}mm;
     font:8pt/4mm Arial,sans-serif;color:#52665a;text-align:center}
 }
 .p2-paper-letterhead{box-sizing:border-box!important;direction:rtl!important;display:grid!important;
   grid-template-columns:minmax(0,1fr) 34mm minmax(0,1fr)!important;gap:2mm!important;align-items:center;
   margin:0 0 5mm!important;padding:0!important;border:0!important;min-height:25mm!important;height:auto!important}
 .p2-paper-letterhead>.letterhead-details{grid-column:1;grid-row:1;text-align:right;overflow-wrap:anywhere;visibility:visible!important}
 .p2-paper-letterhead.p2-letterhead-no-school-logo{grid-template-columns:minmax(0,1fr) auto!important}
 .p2-paper-letterhead.p2-letterhead-no-school-logo>.letterhead-ministry{grid-column:2}
 .p2-paper-letterhead .letterhead-details p{margin:0;line-height:1.25;white-space:normal!important;overflow-wrap:anywhere}
 .p2-paper-letterhead .letterhead-ministry img{max-inline-size:100%!important}
 .p2-paper-letterhead>.letterhead-school-logo{grid-column:2;grid-row:1;justify-self:center;text-align:center}
 .p2-paper-letterhead>.letterhead-ministry{grid-column:3;grid-row:1;justify-self:end;align-items:flex-end;text-align:left}
 .p2-paper-letterhead img{max-width:27mm!important;max-height:24mm!important;object-fit:contain}
 .p2-paper-content{display:flow-root;min-inline-size:0}
 main[data-basmah-paper] .p2-paper-content table{
   box-sizing:border-box;min-width:0!important;max-width:100%!important;
   width:100%!important;table-layout:fixed!important;margin-inline:auto!important
 }
 main[data-basmah-paper] .p2-paper-content table :is(th,td){
   min-width:0!important;white-space:normal!important;overflow-wrap:anywhere!important;
   height:auto!important;max-height:none!important;overflow:visible!important;vertical-align:middle!important
 }
 main[data-basmah-paper] .p2-paper-content table[data-smart-table] :is(th,td){overflow-wrap:normal!important;word-break:normal!important;}
 main[data-basmah-paper] .p2-paper-content :is(.p2-plan-matrix-wrap,.plan-ops-scroll){
   max-width:100%!important;max-height:none!important;overflow:visible!important
 }
 main[data-basmah-paper] .p2-paper-content .plan-ops-execution-owner{
   display:block;max-width:100%;white-space:normal!important;overflow-wrap:anywhere!important
 }
 main[data-basmah-paper] .p2-paper-content td:has(.plan-print-evidence){
   text-align:start
 }
 main[data-basmah-paper] .p2-paper-content :is(img,svg,iframe){max-inline-size:100%}
 @media screen{main[data-basmah-paper]>.p2-identity-sheet:last-child{margin-bottom:0!important}}
 `;

}

// Shared by the main application and the printable-template editors.
function bindBasmahBackToTop(){
 if(document.querySelector('.basmah-save-dock'))return;
 const dock=document.createElement('aside');
 dock.className='basmah-save-dock';
 dock.innerHTML='<div class="basmah-save-controls"><button type="button" data-dock-save>▣ حفظ التغييرات</button>'+
  '<button type="button" class="basmah-back-top">↑ أعلى الصفحة</button></div>'+
  '<label data-dock-toggle><input type="checkbox"> الحفظ التلقائي</label><small role="status" data-dock-status></small>';
 document.body.append(dock);
 const saveButton=dock.querySelector('[data-dock-save]');
 const top=dock.querySelector('.basmah-back-top');
 const toggle=dock.querySelector('input');
 const status=dock.querySelector('[data-dock-status]');
 const preference='basmah:autosave';
 try{toggle.checked=localStorage.getItem(preference)==='true'}catch{}
 const draftSelector='#improvementTemplateForm,#publicBasicForm,#app .p2-custom-form';
 const separateSelector='form[data-support-record],form[data-training-form],form[data-mastery],form[data-basmah-separate-draft]';
 const forms=()=>[...document.querySelectorAll(draftSelector+','+separateSelector)].filter(form=>form.getClientRects().length&&!form.closest('[hidden]'));
 const pending=new Set();
 let timer=0,busy=false,failed=false,lastSaved='',manualOnly=false;
 const current=()=>forms().find(form=>pending.has(form))||forms()[0];
 const unsaved=()=>pending.size>0||window.basmahCloud?.isDirty();
 function update(){
  for(const form of pending)if(!form.isConnected)pending.delete(form);
  const form=current(),cloud=window.basmahCloud?.saveState?.();
  const editing=!!form||!!cloud?.dirty;
  dock.hidden=document.body.classList.contains('cloud-pending')||(!editing&&scrollY<360);
  saveButton.hidden=toggle.closest('label').hidden=status.hidden=!editing;
  saveButton.disabled=busy||!!cloud?.busy||(!form&&!cloud?.dirty);
  saveButton.classList.toggle('is-dirty',!!unsaved());
  toggle.disabled=!!form?.matches(separateSelector);
  const stamp=cloud?.lastStamp||lastSaved;
  status.textContent=(busy||cloud?.busy?'جارٍ الحفظ':failed||cloud?.error?'تعذر الحفظ':unsaved()?'تغييرات غير محفوظة':stamp?'تم الحفظ':'')+
   (stamp?' · آخر حفظ '+new Date(stamp).toLocaleTimeString('ar-SA',{hour:'numeric',minute:'2-digit'}):'');
 }
 async function commit(form=current()){
  if(busy)return;
  if(form?.basmahSaveDraft){
   clearTimeout(timer);
   busy=true;failed=false;update();
   try{
    await form.basmahSaveDraft();
    pending.delete(form);
    lastSaved=new Date().toISOString();
    toast('حُفظت المسودة');
   }catch(error){failed=true;toast(error.message)}
   finally{busy=false;update()}
   return;
  }
  if(form&&!form.reportValidity())return;
  clearTimeout(timer);
  if(form?.matches(separateSelector)){
   const submit=form.querySelector('[type="submit"]:not([name="remove-proof"])');
   let handler=form;
   while(handler&&!handler.onsubmit)handler=handler.parentElement;
   if(!submit||submit.disabled||!handler)return;
   busy=true;update();
   try{
    const event=new SubmitEvent('submit',{cancelable:true,submitter:submit});
    Object.defineProperty(event,'target',{value:form});
    await handler.onsubmit(event);
    if(!form.isConnected){pending.delete(form);lastSaved=new Date().toISOString()}
   }catch(error){failed=true;if(typeof toast==='function')toast(error.message)}
   finally{busy=false;update()}
   return;
  }
  busy=true;failed=false;update();
  const captured=[...pending];
  captured.forEach(item=>pending.delete(item));
  try{
   if(form&&typeof p2ValidScores==='function')p2ValidScores(form);
   if(form)flushDraft();
   const cloud=window.basmahCloud;
   if(cloud?.role?.())await cloud.saveNow();
   lastSaved=new Date().toISOString();
   manualOnly=false;
   toast('تم حفظ التغييرات');
  }catch(error){
   captured.forEach(item=>pending.add(item));
   failed=true;
   toast(error.message||'تعذر الحفظ. التغييرات ما زالت متاحة لإعادة المحاولة.');
  }finally{busy=false;update()}
 }
 function schedule(){
  clearTimeout(timer);
  if(toggle.checked&&!manualOnly&&unsaved()&&!current()?.matches(separateSelector)){
   timer=setTimeout(()=>{if(busy)schedule();else void commit()},3000);
  }
 }
 function modified(event){
  const form=event.target.closest?.(draftSelector+','+separateSelector);
  if(!form||event.target.matches?.('input[type="search"],input[type="file"],[data-plan-filter]'))return;
  pending.add(form);failed=false;update();schedule();
 }
 document.addEventListener('input',modified);
 document.addEventListener('change',modified);
 document.addEventListener('submit',event=>{
  if(!event.target.matches(draftSelector))return;
  event.preventDefault();event.stopImmediatePropagation();
  void commit(event.target);
 },true);
 document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button&&/حذف|إعادة ضبط|مسح/.test(button.textContent)){
   manualOnly=true;clearTimeout(timer);
  }
 },true);
 document.addEventListener('basmah-form-draft-saved',event=>{
  pending.delete(event.target);failed=false;lastSaved=new Date().toISOString();update();
 });
 document.addEventListener('basmah-save-state',update);
 window.addEventListener('beforeunload',event=>{
  if(!unsaved())return;
  event.preventDefault();event.returnValue='';
 });
 const canLeave=()=>!unsaved()||confirm('توجد تغييرات غير محفوظة. هل تريد مغادرة الصفحة؟');
 if(typeof nav==='function'){
  const originalNav=nav;
  nav=function(...args){if(canLeave())return originalNav.apply(this,args)};
 }
 if(typeof p2OpenRoute==='function'){
  const originalRoute=p2OpenRoute;
  p2OpenRoute=function(...args){if(canLeave())return originalRoute.apply(this,args)};
 }
 toggle.onchange=()=>{try{localStorage.setItem(preference,String(toggle.checked))}catch{}schedule()};
 saveButton.onclick=()=>void commit();
 top.onclick=()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 window.addEventListener('scroll',update,{passive:true});
 new MutationObserver(changes=>{if(changes.some(change=>!dock.contains(change.target)))update()})
  .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','disabled']});
 update();
}
bindBasmahBackToTop();

// Keep report and editor screens in the normal document flow. Native dialog
// forms still provide close events, but the element never enters the top layer.
const p2WorkPages=[];
function p2OpenWorkPage(panel){
 if(panel.open)return;
 const opener=document.activeElement;
 const anchor=document.createComment('موضع صفحة العمل');
 panel.before(anchor);
 const previous=p2WorkPages.at(-1);
 if(previous)previous.shell.hidden=true;
 const shell=document.createElement('section');
 shell.className='p2-work-page';
 shell.dir='rtl';
 const nav=document.createElement('nav');
 nav.className='p2-work-page-nav';
 const back=document.createElement('button');
 back.type='button';
 back.textContent='رجوع';
 nav.append(back);
 shell.append(nav,panel);
 const footer=document.querySelector('.public-footer');
 if(footer?.parentNode===document.body)footer.before(shell);
 else document.body.append(shell);
 const entry={panel,shell,scroll:window.scrollY};
 p2WorkPages.push(entry);
 document.body.classList.add('p2-work-route');
 const goBack=()=>{
  if(panel.dispatchEvent(new Event('cancel',{cancelable:true})))panel.close();
 };
 back.onclick=goBack;
 const key=event=>{
  if(event.key==='Escape'&&p2WorkPages.at(-1)===entry&&!event.defaultPrevented){
   event.preventDefault();
   goBack();
  }
 };
 document.addEventListener('keydown',key,true);
 panel.addEventListener('close',()=>{
  document.removeEventListener('keydown',key,true);
  const index=p2WorkPages.indexOf(entry);
  if(index!==-1)p2WorkPages.splice(index,1);
  if(panel.isConnected&&anchor.isConnected)anchor.replaceWith(panel);
  else anchor.remove();
  shell.remove();
  const current=p2WorkPages.at(-1);
  if(current)current.shell.hidden=false;
  else document.body.classList.remove('p2-work-route');
  if(opener?.isConnected)opener.focus({preventScroll:true});
  window.scrollTo(0,entry.scroll);
 },{once:true});
 panel.show();
 window.scrollTo(0,0);
 back.focus({preventScroll:true});
}
