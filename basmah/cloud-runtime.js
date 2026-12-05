/* Cloud runtime: school links are bearer credentials, always scope server
   requests to the school id attached to the validated HttpOnly session. */
(function(){
 const $=s=>document.querySelector(s),access=$('#cloudAccess'),status=$('#cloudStatus');
 let role='',schoolId='',cloudReady=false,dirty=false,revisionMap={},lastStamp='',remoteSchoolId='',persistenceBound=false,dashboardTimer=0;
 const legacySnapshot=(()=>{try{return JSON.parse(localStorage.getItem('basmah-public-school-plans-v1')||'null')}catch{return null}})();
 const routeMinisterial=(()=>{const match=location.pathname.match(/\/school\/([^/?#]+)\/?$/);if(!match)return'';try{return decodeURIComponent(match[1]).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))}catch{return''}})();
 const adminEntry=location.pathname.replace(/\/+$/,'').endsWith('/admin');
 const levelTitles={excellence:'التميز',progress:'التقدم',launch:'الانطلاق',preparation:'التهيئة'},levelColors={excellence:'#38b85f',progress:'#3268c5',launch:'#ff974c',preparation:'#ed1933'};
 function say(text){if(status)status.textContent=text}
 function setSaveState(text){const el=$('#saveState');if(el)el.textContent=text}
 function api(path,options={}){if(window._supabaseApi)return window._supabaseApi(path,options);return fetch('/api/'+path,{credentials:'same-origin',cache:'no-store',...options,headers:{...(options.body instanceof FormData?{}:{'content-type':'application/json'}),...(options.headers||{})}}).then(async r=>{const data=r.headers.get('content-type')?.includes('application/json')?await r.json():r;if(!r.ok)throw Object.assign(new Error(data.error||'تعذر إكمال الطلب'),{status:r.status,data});return data})}
 function materialize(payload){const cloudSchool=payload.school,entries=payload.entries||[],next={id:cloudSchool.id,name:cloudSchool.name,profileRevision:cloudSchool.profileRevision,ministerialNumber:cloudSchool.ministerialNumber||cloudSchool.code||"",basic:cloudSchool.basic||{},improvementTemplates:{},workspaceV2:null};revisionMap={};for(const row of entries){revisionMap[row.section+'\u0000'+row.record_key]=Number(row.revision||0);if(row.section==='school'&&!next.profileRevision){next.name=row.content?.name||next.name;next.basic={...(row.content?.basic||next.basic),ministry:next.ministerialNumber||row.content?.basic?.ministry||''}}else if(row.section==='workspace')next.workspaceV2=row.content?.workspaceV2||row.content;else if(row.section.startsWith('template:'))next.improvementTemplates[row.section.slice(9)]=row.content}if(payload.attachments?.length&&next.workspaceV2?.resetMode!=='blank'){const refs={};for(const item of payload.attachments){(refs[item.owner_key]||=[]).push({id:item.id,name:item.file_name,type:item.mime_type,size:item.size_bytes,createdAt:item.created_at})}next.workspaceV2||={};next.workspaceV2.attachmentRefs={...(next.workspaceV2.attachmentRefs||{}),...refs}}if(!entries.length&&next.workspaceV2?.resetMode!=='blank')p2InitializeSchoolTemplates(next);return next}
 function cloudEntries(){const rows=[{section:'school',record_key:'main',title:'بيانات المدرسة',status:'saved',content:{name:school.name,basic:school.basic||{}}}];for(const [kind,value]of Object.entries(school.improvementTemplates||{}))if(value&&typeof value==='object')rows.push({section:'template:'+kind,record_key:'main',title:(improvementDomains[kind]||improvementAux[kind])?.title||kind,status:'saved',content:value});if(school.workspaceV2)rows.push({section:'workspace',record_key:'main',title:'بيانات صفحة المدرسة المتكاملة',status:'saved',content:{workspaceV2:school.workspaceV2}});return rows.map(row=>({...row,expected_revision:revisionMap[row.section+'\u0000'+row.record_key]||0}))}
 const entryKey = entry => entry.section + ':' + entry.record_key;
 const entryValue = entry => JSON.stringify(entry.content,(key,value)=>key==='updatedAt'&&entry.section.startsWith('template:')?undefined:value);
 let savedEntries=new Map(), activeSave=null, saveError='';
 const reportSaveState=()=>document.dispatchEvent(new Event('basmah-save-state'));
 function changedEntries(){return cloudEntries().filter(entry=>savedEntries.get(entryKey(entry))!==entryValue(entry))}
 function bindCloudPersistence(){
  if(persistenceBound)return;
  persistenceBound=true;
  persist=function(){
   if(!cloudReady)return;
   dirty=changedEntries().length>0;
   reportSaveState();
  };
  save=async function(){persist();return saveNow()};
 }
 async function saveNow(){
  if(!cloudReady)throw Error('تعذر تأكيد هوية المدرسة أو اتصال التخزين');
  while(activeSave)await activeSave;
  const targetId=school.id,entries=changedEntries();
  if(!entries.length){dirty=false;reportSaveState();return lastStamp}
  const snapshot=entries.map(entry=>[entryKey(entry),entryValue(entry)]);
  saveError='';
  activeSave=(async()=>{
   const path=role==='admin'?'admin/schools/'+encodeURIComponent(targetId)+'/save':'school/save';
   const result=await api(path,{method:'PUT',body:JSON.stringify({entries,schoolId:targetId,profileRevision:school.profileRevision})});
   if(!result.saved||targetId!==school.id)throw Error('تعذر تأكيد حفظ التغييرات');
   if(result.profileRevision)school.profileRevision=result.profileRevision;
   for(const [key,value] of snapshot)savedEntries.set(key,value);
   lastStamp=result.updatedAt||new Date().toISOString();
   setSaveState('تم الحفظ في التخزين المشترك');
  })();
  reportSaveState();
  try{await activeSave;return lastStamp}
  catch(error){saveError=error.message||'تعذر الحفظ';setSaveState(saveError);throw error}
  finally{activeSave=null;dirty=changedEntries().length>0;reportSaveState()}
 }
 function installCloudFiles(){
  /* رفع الملفات وتنزيلها لا يُدعم على GitHub Pages (لا يوجد storage backend).
     نُعطّل الوظائف بدلاً من حذفها كيلا تنكسر استدعاءاتها من واجهة p2. */
  p2PreviewFile=async function(){toast('معاينة الملفات المرفوعة غير متاحة في هذا الإصدار.')};
  p2BindFiles=function(root=document){
   root.querySelectorAll('[data-file-owner]').forEach(box=>{
    if(box.dataset.filesBound)return;
    box.dataset.filesBound='1';
    if(typeof p2RefreshFileArea==='function')p2RefreshFileArea(box);
    if(typeof p2BindEvidenceLinks==='function')p2BindEvidenceLinks(box);
   });
  };
  p2EvidenceExport=async function(){toast('تصدير الشواهد المرفوعة غير متاح في هذا الإصدار.');return[]};
 }
 function showSchool(){document.body.classList.remove('cloud-pending');access.hidden=true;$('#adminDashboard').hidden=true;document.querySelectorAll('.public-header,.school-toolbar,.storage-note,#app,.public-footer').forEach(x=>x.hidden=false);if(legacySnapshot?.schools?.length){let importButton=$('#importLocalCloud');if(!importButton){importButton=document.createElement('button');importButton.id='importLocalCloud';importButton.type='button';importButton.textContent='استيراد بيانات هذا المتصفح';document.querySelector('.school-toolbar').append(importButton);importButton.onclick=importLegacyLocal}}if(role==='school'){const q=$('#schoolToolbarHint');if(q)q.remove();$('#currentSchool').closest('label').hidden=true;$('#addSchool').hidden=true;const shareButton=$('#copyPublicLink');if(shareButton)shareButton.hidden=true;$('#allTemplates').textContent='الرئيسية'}else installAdminBar()}
 function setSchoolObject(s,hasEntries=true){school=s;school.basic||={};if(s.ministerialNumber)school.basic.ministry=s.ministerialNumber;database={schools:[s],selected:s.id};schoolId=s.id;remoteSchoolId=s.id;page='improvementTemplates';savedEntries=new Map(hasEntries?cloudEntries().map(entry=>[entryKey(entry),entryValue(entry)]):[]);lastStamp='';saveError='';}
 function mergeMissing(current,incoming){if(Array.isArray(current)||Array.isArray(incoming)){const left=Array.isArray(current)?current:[],right=Array.isArray(incoming)?incoming:[],out=[...left],keys=new Set(left.map(x=>x&&typeof x==='object'?(x.id||x.code||x.indicator||JSON.stringify(x)):String(x)));for(const item of right){const key=item&&typeof item==='object'?(item.id||item.code||item.indicator||JSON.stringify(item)):String(item);if(!keys.has(key)){out.push(structuredClone(item));keys.add(key)}else if(item&&typeof item==='object'){const at=out.findIndex(x=>(x?.id||x?.code||x?.indicator||JSON.stringify(x))===key);if(at>=0)out[at]=mergeMissing(out[at],item)}}return out}if(current&&typeof current==='object'||incoming&&typeof incoming==='object'){const out={...(current&&typeof current==='object'?current:{})};for(const [key,value]of Object.entries(incoming||{}))out[key]=key in out?mergeMissing(out[key],value):structuredClone(value);return out}return current===undefined||current===null||current===''?incoming:current}
 function importLegacyLocal(){const schools=legacySnapshot?.schools;if(!Array.isArray(schools)||!schools.length){toast('لا توجد بيانات محلية سابقة للاستيراد في هذا المتصفح');return}let source;if(schools.length===1)source=schools[0];else{const options=schools.map((s,i)=>(i+1)+'. '+s.name).join('\n');const choice=Number(prompt('اختر رقم المدرسة التي تريد استيراد بياناتها:\n'+options));if(!Number.isInteger(choice)||choice<1||choice>schools.length)return;source=schools[choice-1]}if(!confirm('سيتم دمج بيانات «'+source.name+'» في المدرسة المفتوحة. تبقى البيانات السحابية الحالية عند التعارض، وتُضاف العناصر غير المكررة فقط. هل تريد المتابعة؟'))return;school.basic=mergeMissing(school.basic||{},source.basic||{});school.improvementTemplates=mergeMissing(school.improvementTemplates||{},source.improvementTemplates||{});if(source.workspaceV2)school.workspaceV2=mergeMissing(school.workspaceV2||{},source.workspaceV2);persist();render();toast('دُمجت البيانات المحلية غير المكررة؛ جارٍ حفظها في مساحة المدرسة المشتركة')}
 function installAdminBar(){let bar=$('#adminCloudBar');if(!bar){bar=document.createElement('div');bar.id='adminCloudBar';bar.className='admin-toolbar';bar.innerHTML='<button type="button" id="adminViewAll" class="primary">عرض جميع المدارس</button><button type="button" id="adminFetchSchool">استجلاب بيانات المدرسة</button><button type="button" id="adminLogout">تسجيل الخروج</button>';document.querySelector('.school-toolbar').after(bar)}$('#adminViewAll').onclick=loadDashboard;$('#adminFetchSchool').onclick=()=>refreshCurrentSchool(true);$('#adminLogout').onclick=logout;$('#addSchool').onclick=async()=>{const name=prompt('اسم المدرسة الجديدة');if(name===null)return;const ministerialNumber=prompt('الرقم الوزاري للمدرسة (اختياري، يلزم لرابط دخول المدرسة)');if(ministerialNumber===null)return;try{const made=await api('admin/schools',{method:'POST',body:JSON.stringify({name:name.trim(),ministerialNumber:ministerialNumber.trim()})});if(made.existing){await openSchool(made.school.id,false);toast('الرقم الوزاري مسجل مسبقًا؛ فُتح سجل المدرسة الحالي دون إنشاء نسخة مكررة.');return}if(!made.school.code){await openSchool(made.school.id,false);toast('حُفظت المدرسة. يمكن ربط رقمها الوزاري لاحقًا.');return}const link=await api('admin/links',{method:'POST',body:JSON.stringify({schoolId:made.school.id})});await loadDashboard();render();window.scrollTo(0,0);showSchoolCredentials(made.school,link)}catch(e){toast(e.message)}};}
 function showCreatedLink(schoolRow,url){const modal=document.createElement('dialog');modal.className='p2-dialog';modal.innerHTML='<form method="dialog"><h2>رابط المدرسة السري</h2><p>الرابط يمنح الوصول إلى بيانات مدرسة واحدة. أرسله لمسؤول المدرسة فقط، ويمكن تجديده من لوحة المدير.</p><input value="'+esc(url)+'" readonly dir="ltr" style="width:100%"><div class="actions"><button type="button" class="primary" id="copySchoolSecretLink">نسخ الرابط</button><button>إغلاق</button></div></form>';document.body.append(modal);p2OpenWorkPage(modal);modal.querySelector('#copySchoolSecretLink').onclick=async()=>{await navigator.clipboard.writeText(url);toast('نُسخ الرابط السري للمدرسة '+schoolRow.name)};modal.onclose=()=>modal.remove()}
 function schoolShareUrl(number){
  return new URL('/school/'+encodeURIComponent(number),location.origin).href;
 }
 function showSchoolCredentials(schoolRow,link){
  const modal=document.createElement('dialog');
  modal.className='p2-dialog';
  modal.innerHTML='<form method="dialog"><h2>دخول المدرسة</h2><p>شارك الرابط الثابت مع المدرسة، وأرسل رمز الوصول للمسؤول عبر قناة خاصة. احتفظ بالرمز في مكان آمن؛ يظهر هنا عند إصداره.</p><label>رابط المدرسة<input readonly dir="ltr" data-school-url></label><label>رمز دخول المدرسة<input readonly dir="ltr" data-school-code></label><div class="actions"><button type="button" data-copy-url>نسخ رابط المدرسة</button><button type="button" data-copy-code>نسخ رمز الدخول</button><button>إغلاق</button></div></form>';
  const urlField=modal.querySelector('[data-school-url]'),codeField=modal.querySelector('[data-school-code]');
  urlField.value=schoolShareUrl(link.ministerialNumber||schoolRow.code);
  codeField.value=link.accessCode||new URL(link.url).hash.slice('#access='.length);
  modal.querySelector('[data-copy-url]').onclick=()=>copySchoolValue(urlField.value,'رابط المدرسة',urlField);
  modal.querySelector('[data-copy-code]').onclick=()=>copySchoolValue(codeField.value,'رمز الدخول',codeField);
  document.body.append(modal);
  p2OpenWorkPage(modal);
  modal.onclose=()=>modal.remove();
 }
 async function copySchoolValue(value,label,field){
  try{await navigator.clipboard.writeText(value);toast('تم نسخ '+label)}
  catch{
   if(field){field.focus();field.select();toast('انسخ '+label+' المحدد')}
   else prompt('انسخ '+label,value);
  }
 }
 async function openSchool(id,announce=true){try{if(dirty){if(!confirm('توجد تعديلات غير مؤكدة. استجلاب أحدث البيانات سيستبدلها في العرض. هل تريد المتابعة؟'))return false}setSaveState('جارٍ استجلاب أحدث بيانات المدرسة…');const data=await api('admin/schools/'+encodeURIComponent(id));setSchoolObject(materialize(data),!!data.entries?.length);bindCloudPersistence();installCloudFiles();cloudReady=true;dirty=false;showSchool();render();if(announce)toast('استُجلبت أحدث البيانات المحفوظة للمدرسة');return true}catch(e){toast(e.message);return false}}
 async function refreshCurrentSchool(force=false){if(!school?.id)return;if(dirty&&!force){toast('توجد تعديلات لم يؤكد حفظها بعد؛ انتظر اكتمال الحفظ ثم استجلب البيانات');return}try{const data=role==='admin'?await api('admin/schools/'+encodeURIComponent(school.id)):await api('school/data?ministerialNumber='+encodeURIComponent(school.ministerialNumber||''));const incoming=materialize(data);setSchoolObject(incoming,!!data.entries?.length);dirty=false;render();setSaveState('تم استجلاب أحدث نسخة من التخزين المشترك');if(force)toast('تم استجلاب أحدث البيانات')}catch(e){toast(e.message)}}
 function levelPill(key,count){const title=levelTitles[key];return '<span style="display:inline-block;padding:4px 7px;border-radius:99px;color:#fff;background:'+levelColors[key]+'">'+title+' '+count+'</span>'}
 const syntheticReportKey='basmah-admin-synthetic-analysis-v1';
 const syntheticReportFields=[
  ['summary','الملخص التنفيذي'],['interpretation','دلالات المؤشرات'],
  ['strengths','نقاط القوة'],['gaps','فرص التحسين'],
  ['priorities','أولويات التحسين'],['interventions','التدخلات المقترحة وقياس الأثر']
 ];
 function syntheticElement(doc,tag,text){
  const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;return el;
 }
 function showSyntheticAiResult(result){
  if(!syntheticReportFields.every(([key])=>typeof result?.analysis?.[key]==='string'&&result.analysis[key].trim())){
   toast('لا توجد نتيجة تحليل صالحة للعرض. لم يُرسل طلب جديد.');return;
  }
  const modal=syntheticElement(document,'dialog');
  modal.dir='rtl';modal.style.cssText='width:min(90vw,55rem);max-height:90vh;overflow:auto';
  const make=(tag,text)=>syntheticElement(document,tag,text);
  const heading='تقرير الاختبار التربوي — بيانات اصطناعية';
  const fields=new Map();
  const sections=make('div');sections.style.cssText='display:grid;gap:.65rem';
  for(const [key,label] of syntheticReportFields){
   const card=make('label');card.style.cssText='display:block;border:1px solid #cfdfd4;padding:.65rem;border-radius:.5rem';
   const input=make('textarea');input.value=result.analysis[key];input.rows=3;input.style.width='100%';
   card.append(make('strong',label),input);sections.append(card);fields.set(key,input);
  }
  function evidenceTable(doc){
   const table=syntheticElement(doc,'table');table.style.cssText='width:100%;border-collapse:collapse';
   const row=(tag,values)=>{
    const tr=syntheticElement(doc,'tr');
    for(const value of values){
     const cell=syntheticElement(doc,tag,value);cell.style.cssText='border:1px solid #cfdfd4;padding:.3rem;text-align:center';
     tr.append(cell);
    }
    table.append(tr);
   };
   row('th',['الترميز','المؤشر','نسبة التحقق']);
   for(const domain of result.evidence?.domains||[])for(const item of domain.indicators||[]){
    row('td',[item.code||'—',item.name||'—',Number.isFinite(item.percent)?item.percent+'٪':'غير مقاس']);
   }
   return table;
  }
  const details=make('details');details.append(make('summary','بيانات الاختبار الفنية'));
  if(result.model)details.append(make('p','النموذج: '+result.model));
  if(result.usage){
   const {inputTokens,outputTokens,estimatedUsd}=result.usage;
   details.append(make('p','رموز الإدخال: '+(inputTokens??'—')+' · رموز الإخراج: '+(outputTokens??'—')+
    ' · التكلفة التقديرية: '+(Number.isFinite(estimatedUsd)?estimatedUsd.toFixed(5)+' دولار':'غير متاحة')));
  }
  const notice=make('p');notice.setAttribute('role','status');
  const save=make('button','حفظ نسخة الاختبار في هذا المتصفح');
  save.onclick=()=>{
   const analysis=Object.fromEntries([...fields].map(([key,input])=>[key,input.value.trim()]));
   try{localStorage.setItem(syntheticReportKey,JSON.stringify({...result,analysis}));notice.textContent='حُفظ تقرير الاختبار في هذا المتصفح.'}
   catch{notice.textContent='تعذر حفظ التقرير في هذا المتصفح.'}
  };
  const print=make('button','طباعة التقرير');
  print.onclick=()=>{
   const report=document.createElement('section');
   report.className='p2-print-section';
   report.append(syntheticElement(document,'h1',heading));
   for(const [key,label] of syntheticReportFields){
    const section=syntheticElement(document,'section');
    section.append(syntheticElement(document,'h2',label));
    const value=syntheticElement(document,'p',fields.get(key).value);
    value.style.whiteSpace='pre-wrap';
    section.append(value);
    report.append(section);
   }
   report.append(syntheticElement(document,'h2','المؤشرات المرجعية الاصطناعية'),evidenceTable(document));
   p2ShowPrint(report.outerHTML,false,{title:heading,settingsOwner:'synthetic-analysis-print'})
    .catch(error=>{notice.textContent=error.message});
  };
  const close=make('button','إغلاق');close.onclick=()=>modal.close();
  const actions=make('div');actions.className='actions';actions.append(save,print,close);
  modal.append(make('h2',heading),sections,make('h3','المؤشرات المرجعية الاصطناعية'),evidenceTable(document),details,notice,actions);
  document.body.append(modal);
  modal.addEventListener('close',()=>modal.remove(),{once:true});p2OpenWorkPage(modal);
 }
 function renderDashboard(rows,totals){const box=$('#adminDashboard'),q=box.querySelector('#adminSchoolSearch')?.value||'',filterLevel=box.querySelector('#adminLevelFilter')?.value||'',min=Number(box.querySelector('#adminCompletionFilter')?.value||0);const filtered=rows.filter(r=>(p2Digits(r.name).includes(p2Digits(q))||p2Digits(r.code||r.ministerialNumber).includes(p2Digits(q)))&&r.completion>=min&&(!filterLevel||r.levels?.[filterLevel]>0));const avg=totals?.completion??0;box.innerHTML='<h1>لوحة متابعة جميع المدارس</h1><div class="admin-toolbar"><button id="adminOpenSyntheticAiReport">عرض تقرير اختبار محفوظ</button><button id="adminDashboardRefresh">استجلاب البيانات الآن</button><button id="adminNewManagerLink">تجديد رابط المدير</button><button id="adminCreateSchool" class="primary">＋ إضافة مدرسة وإنشاء رابط</button><button id="adminReturnSchool" '+(remoteSchoolId?'':'hidden')+'>العودة إلى المدرسة المفتوحة</button><button id="adminLogout">تسجيل الخروج</button></div><div class="admin-summary"><article><b>عدد المدارس</b><p>'+totals.schools+'</p></article><article><b>متوسط إنجاز الخطط</b><p>'+avg+'٪</p></article><article><b>إجمالي البنود</b><p>'+totals.total+'</p><small>منفذ: '+totals.done+'</small></article></div><div class="admin-search"><input id="adminSchoolSearch" placeholder="بحث باسم المدرسة أو الرقم الوزاري" value="'+esc(q)+'"><select id="adminLevelFilter"><option value="">جميع مستويات الأداء</option>'+Object.entries(levelTitles).map(([key,title])=>'<option value="'+key+'" '+(filterLevel===key?'selected':'')+'>'+title+'</option>').join('')+'</select><select id="adminCompletionFilter"><option value="0">جميع نسب الإنجاز</option><option value="25" '+(min===25?'selected':'')+'>٢٥٪ فأكثر</option><option value="50" '+(min===50?'selected':'')+'>٥٠٪ فأكثر</option><option value="75" '+(min===75?'selected':'')+'>٧٥٪ فأكثر</option><option value="100" '+(min===100?'selected':'')+'>١٠٠٪</option></select></div><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>اسم المدرسة</th><th>الرقم الوزاري</th><th>عدد البنود</th><th>إنجاز الخطة</th><th>منفذ / غير منفذ</th><th>مستويات الأداء</th><th>آخر تحديث</th><th>إجراءات</th></tr></thead><tbody>'+filtered.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+esc(r.code||r.ministerialNumber||'—')+'</td><td>'+r.total+'</td><td>'+r.completion+'٪</td><td>'+r.done+' / '+r.notDone+'</td><td><div class="admin-levels">'+Object.keys(levelTitles).map(k=>levelPill(k,r.levels[k]||0)).join('')+'</div></td><td>'+esc(r.updated_at||'—')+'</td><td>'+(!r.code&&!r.ministerialNumber?'<button data-admin-ministry="'+r.id+'">إدخال الرقم الوزاري</button>':'')+((r.code||r.ministerialNumber)?'<button type="button" data-admin-copy-school="'+esc(r.code||r.ministerialNumber)+'">نسخ رابط المدرسة</button>':'')+'<button data-admin-open="'+r.id+'">عرض المدرسة</button><button data-admin-fetch="'+r.id+'">استجلاب البيانات</button><button data-admin-link="'+r.id+'">إصدار / تجديد رمز المدرسة</button></td></tr>').join('')+'</tbody></table></div>'+(filtered.length?'':'<p class="admin-empty">لا توجد مدارس تطابق البحث أو التصفية.</p>');box.hidden=false;box.querySelectorAll('#adminSchoolSearch,#adminLevelFilter,#adminCompletionFilter').forEach(el=>el.oninput=el.onchange=()=>renderDashboard(rows,totals));box.querySelector('#adminDashboardRefresh').onclick=loadDashboard;box.querySelector('#adminOpenSyntheticAiReport').onclick=()=>{
 try{
  const result=JSON.parse(localStorage.getItem(syntheticReportKey)||'null');
  if(!result){toast('لا يوجد تقرير محفوظ في هذا المتصفح.');return}
  showSyntheticAiResult(result);
 }catch{toast('تعذر قراءة التقرير المحفوظ.')}
};
box.querySelector('#adminLogout').onclick=logout;box.querySelector('#adminCreateSchool').onclick=()=>$('#addSchool').click();const returnButton=box.querySelector('#adminReturnSchool');if(returnButton)returnButton.onclick=()=>openSchool(remoteSchoolId,false);box.querySelector('#adminNewManagerLink').onclick=async()=>{try{const link=await api('admin/links',{method:'POST',body:JSON.stringify({role:'admin'})});showCreatedLink({name:'مدير النظام'},link.url)}catch(e){toast(e.message)}};box.querySelectorAll('[data-admin-open],[data-admin-fetch]').forEach(btn=>btn.onclick=()=>openSchool(btn.dataset.adminOpen||btn.dataset.adminFetch));box.querySelectorAll('[data-admin-copy-school]').forEach(btn=>btn.onclick=()=>copySchoolValue(schoolShareUrl(btn.dataset.adminCopySchool),'رابط المدرسة'));box.querySelectorAll('[data-admin-link]').forEach(btn=>btn.onclick=async()=>{if(!confirm('إصدار رمز جديد يلغي رمز المدرسة السابق وجلساته. هل تريد المتابعة؟'))return;try{const link=await api('admin/links',{method:'POST',body:JSON.stringify({schoolId:btn.dataset.adminLink})});const row=rows.find(x=>x.id===btn.dataset.adminLink);showSchoolCredentials(row,link)}catch(e){toast(e.message)}});box.querySelectorAll('[data-admin-ministry]').forEach(btn=>btn.onclick=async()=>{const ministerialNumber=prompt('أدخل الرقم الوزاري لهذه المدرسة');if(!ministerialNumber?.trim())return;try{await api('admin/schools/'+encodeURIComponent(btn.dataset.adminMinistry)+'/ministerial-number',{method:'PUT',body:JSON.stringify({ministerialNumber:ministerialNumber.trim()})});await loadDashboard();toast('تم ربط الرقم الوزاري بسجل المدرسة الحالي')}catch(e){toast(e.message)}})}
 async function loadDashboard(){try{const data=await api('admin/schools');document.querySelectorAll('.public-header,.school-toolbar,.storage-note,#app,.public-footer').forEach(x=>x.hidden=true);$('#adminDashboard').hidden=false;renderDashboard(data.schools||[],data.totals||{schools:0,total:0,done:0,completion:0});setSaveState('مؤشرات المدارس من التخزين السحابي المشترك');clearInterval(dashboardTimer);dashboardTimer=setInterval(async()=>{if(role==='admin'&&$('#adminDashboard')&&!$('#adminDashboard').hidden){const latest=await api('admin/schools').catch(()=>null);if(latest)renderDashboard(latest.schools||[],latest.totals||{schools:0,total:0,done:0,completion:0})}},20000);}catch(e){toast(e.message)}}
 async function logout(){
  try{await api('logout',{method:'POST',body:'{}'})}
  catch(error){toast(error.message);return}
  location.replace(location.pathname);
 }
 function openLinkedSchoolView(){
  if(routeMinisterial&&school?.ministerialNumber===routeMinisterial&&
      new URLSearchParams(location.search).get('view')==='treatments'&&
      typeof diOpenTreatmentEvidence==='function')diOpenTreatmentEvidence();
 }
 async function openAdminDestination(){
  installAdminBar();
  if(!routeMinisterial){await loadDashboard();return;}
  const data=await api('admin/schools');
  const target=(data.schools||[]).find(item=>String(item.ministerialNumber||item.code||'')===routeMinisterial);
  if(target&&await openSchool(target.id,false)){openLinkedSchoolView();return;}
  access.hidden=false;
  document.body.classList.add('cloud-pending');
  $('#adminDashboard').hidden=true;
  say('تعذر فتح المدرسة المحددة. تحقّق من رابط المدرسة.');
 }
 function showCodePrompt(message){
  say(message);
  $('#cloudTokenLabel').hidden=false;
  $('#cloudTokenSubmit').hidden=false;
 }
 async function enterSession(session){
  if(adminEntry&&session.role!=='admin')throw Error('ADMIN_ONLY');
  if(session.role==='school'){
   const suffix=routeMinisterial?'?ministerialNumber='+encodeURIComponent(routeMinisterial):'';
   const payload=await api('school/data'+suffix);
   const current=materialize(payload);
   if(routeMinisterial&&current.ministerialNumber!==routeMinisterial)throw Error('SCHOOL_MISMATCH');
   role=session.role;
   setSchoolObject(current,!!payload.entries?.length);
   bindCloudPersistence();
   cloudReady=true;
   dirty=false;
   showSchool();
   render();
   openLinkedSchoolView();
  }else if(session.role==='admin'){
   role=session.role;
   cloudReady=false;
   access.hidden=true;
   document.body.classList.remove('cloud-pending');
   await openAdminDestination();
  }else throw Error('نوع الوصول غير مدعوم');
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
  document.dispatchEvent(new Event('basmah-cloud-session-ready'));
 }
 async function submitToken(raw){
  const token=String(raw||'').trim(),button=$('#cloudTokenSubmit');
  if(!token){showCodePrompt(adminEntry?'أدخل رمز وصول مدير النظام.':'أدخل رمز دخول المدرسة.');return}
  if(button.disabled)return;
  button.disabled=true;
  say('جارٍ التحقق من صلاحية الرمز…');
  try{
   const result=await api('access',{method:'POST',body:JSON.stringify({
    token,ministerialNumber:routeMinisterial||undefined,expectedRole:adminEntry?'admin':routeMinisterial?'school':undefined
   })});
   $('#cloudTokenInput').value='';
   await enterSession(result);
  }catch(error){
   showCodePrompt(error.status===401?'الرمز غير صالح أو أُلغي. تحقّق من الرمز لدى المسؤول.':
    error.message==='SCHOOL_MISMATCH'?'الرمز لا يطابق المدرسة في هذا الرابط.':error.message);
  }finally{button.disabled=false}
 }
 async function init(){
  installCloudFiles();
  const input=$('#cloudTokenInput');
  $('#cloudTokenSubmit').onclick=()=>submitToken(input.value);
  input.addEventListener('keydown',event=>{
   if(event.key==='Enter'){event.preventDefault();submitToken(input.value)}
  });
  const linkToken=new URLSearchParams(location.hash.slice(1)).get('access');
  try{await enterSession(await api('session'));return}catch{}
  if(linkToken){await submitToken(linkToken);return}
  showCodePrompt(adminEntry?'أدخل رمز وصول مدير النظام.':routeMinisterial?'أدخل رمز دخول المدرسة المرتبطة بهذا الرقم الوزاري.':'افتح رابط مدرستك أو أدخل رمز الوصول.');
 }
 async function uploadExternalReport(value){if(typeof value!=='string')throw Error('رفع ملفات الشواهد متوقف؛ أضف رابطًا إلكترونيًا بدلًا منه.');let url;try{url=new URL(value);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error()}catch{throw Error('أدخل رابطًا إلكترونيًا صالحًا.')}const state=p2State();state.evidenceLinks||={};state.evidenceLinks['external-evaluation-report']||=[];const existing=state.evidenceLinks['external-evaluation-report'].find(item=>item.url===url.href);if(existing)return existing;const record={id:crypto.randomUUID(),title:'تقرير التقويم الخارجي',url:url.href,createdAt:new Date().toISOString()};state.evidenceLinks['external-evaluation-report'].push(record);persist();return record}
window.basmahCloud={api,refresh:refreshCurrentSchool,loadDashboard,uploadExternalReport,role:()=>role,openSchool,currentSchoolId:()=>school?.id,isDirty:()=>dirty,saveState:()=>({dirty,busy:!!activeSave,error:saveError,lastStamp}),saveNow};
 init();
})();
