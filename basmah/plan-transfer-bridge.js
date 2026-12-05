(() => {
  const query=new URLSearchParams(location.search),nonce=query.get('planImport');
  if(!nonce||!/^[-a-f0-9]{36}$/.test(nonce)||!window.opener)return;
  const mainOrigin='https://tamayuz-school-hub.playfulbramble1.chatgpt.site';
  const isLocal=location.hostname==='127.0.0.1'||location.hostname==='localhost';
  const allowedOrigin=origin=>origin===mainOrigin||(isLocal&&/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin));
  const digits=value=>String(value??'').replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/\s+/g,'');
  const name=value=>String(value??'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
  const matches=(target,source)=>{const a=digits(target.ministry),b=digits(source.basic?.ministry);if(a&&b)return a===b;const x=name(target.name),y=name(source.name);return x.length>=6&&x!=='مدرسهجديده'&&x===y};
  let request=null,sending=false;
  const box=document.createElement('section');box.id='planTransferBridge';box.style.cssText='margin:18px auto;padding:24px;max-width:1100px;background:#edf6ef;border:2px solid #277553;border-radius:16px;position:relative;z-index:5;color:#173c30';
  box.innerHTML='<h2 style="margin-top:0">استيراد خطة المدرسة إلى منصة الإشراف</h2><p id="planTransferStatus">جارٍ ربط طلب الاستيراد من المنصة…</p><div id="planTransferChoice"></div>';
  document.body.prepend(box);
  const status=box.querySelector('#planTransferStatus'),choice=box.querySelector('#planTransferChoice');
  async function sendSchool(selected){if(sending||!request)return;sending=true;status.textContent='جارٍ إرسال خطة «'+selected.name+'» وشواهدها إلى ملف المدرسة في المنصة…';try{if(!matches(request.school,selected))throw Error('الرقم الوزاري أو اسم المدرسة لا يطابق الطلب. صحح بيانات المدرسة ثم أعد الاستيراد.');flushDraft();const saved=database.schools.find(s=>s.id===selected.id);if(!saved)throw Error('المدرسة غير موجودة في هذا المتصفح');const source=structuredClone(saved),state=source.workspaceV2?structuredClone(source.workspaceV2):undefined;if(state){delete state.recycle;if(typeof p2ValidateWorkspace==='function')p2ValidateWorkspace(state)}if(!Object.keys(source.improvementTemplates||{}).length)throw Error('لم تُحفظ خطة لهذه المدرسة بعد. احفظها في الموقع المستقل ثم أعد الاستيراد.');const data={format:'basmah-school-plans',version:1,enhancedVersion:2,exportedAt:new Date().toISOString(),school:{name:source.name,basic:{ministry:source.basic?.ministry||'',stage:source.basic?.stage||'',academicYear:source.basic?.academicYear||''},improvementTemplates:source.improvementTemplates||{},...(state?{workspaceV2:state}:{})}};
    const attachments=[];if(typeof p2FileDB==='function'&&state){const refs=new Set(Object.values(state.attachmentRefs||{}).flat().map(f=>f.id));const files=await p2FileDB('readonly',store=>store.index('schoolId').getAll(source.id));let total=0;for(const file of files){if(!refs.has(file.id))continue;total+=file.blob.size;if(total>35*1024*1024)throw Error('مرفقات الخطة تتجاوز ٣٥ ميجابايت. صدّر الملفات الكبيرة منفردة أو خففها.');attachments.push({id:file.id,owner:file.owner,name:file.name,type:file.type,createdAt:file.createdAt,data:await p2BlobData(file.blob)})}}
    request.source.postMessage({type:'BASMAH_PLAN_IMPORT_RESULT',nonce,data,attachments},request.origin);status.textContent='أُرسلت خطة «'+source.name+'». يجري الآن حفظها في منصة الإشراف.';choice.replaceChildren();
  }catch(error){status.textContent=error.message;request.source.postMessage({type:'BASMAH_PLAN_IMPORT_ERROR',nonce,error:error.message},request.origin);sending=false}}
  const cloudMode=Boolean(document.getElementById('cloudAccess'));
  async function cloudGet(path){
    const response=await fetch('/api/'+path,{credentials:'same-origin',cache:'no-store'});
    if(!response.ok)throw Object.assign(Error('تعذرت قراءة بيانات الخطة المحفوظة من المدرسة المتكاملة.'),{status:response.status});
    return response.json();
  }
  async function transferCloud(){
    if(!request||sending)return;
    sending=true;
    try{
      const session=await cloudGet('session');
      const target=request.school;
      let payload;
      if(session.role==='school'){
        payload=await cloudGet('school/data');
      }else if(session.role==='admin'){
        const result=await cloudGet('admin/schools');
        const candidates=(result.schools||[]).filter(row=>matches(target,{
          name:row.name,basic:{ministry:row.ministerialNumber||row.code||row.basic?.ministry}
        }));
        if(candidates.length!==1)throw Error('تعذرت مطابقة مدرسة واحدة في المصدر. تحقق من الرقم الوزاري.');
        payload=await cloudGet('admin/schools/'+encodeURIComponent(candidates[0].id));
      }else throw Error('هذه الجلسة غير مخولة بقراءة خطة المدرسة.');
      const profile=payload.school;
      const basic={...profile?.basic,ministry:profile?.ministerialNumber||profile?.code||profile?.basic?.ministry||''};
      if(!profile||!matches(target,{name:profile.name,basic}))throw Error('جلسة المصدر تخص مدرسة مختلفة. افتح المدرسة المطلوبة ثم أعد المحاولة.');
      let workspaceV2;
      const improvementTemplates=Object.create(null);
      for(const entry of payload.entries||[]){
        if(entry.record_key!=='main')continue;
        if(entry.section==='workspace')workspaceV2=structuredClone(entry.content?.workspaceV2??entry.content);
        else if(/^template:[A-Za-z0-9_-]+$/.test(entry.section)){
          improvementTemplates[entry.section.slice(9)]=entry.content;
        }
      }
      if(!Object.keys(improvementTemplates).length)throw Error('لا توجد قوالب خطة محفوظة في سجل المدرسة.');
      if(workspaceV2){
        delete workspaceV2.recycle;
        if(payload.attachments?.length&&workspaceV2.resetMode!=='blank'){
          workspaceV2.attachmentRefs=Object.create(null);
          for(const item of payload.attachments){
            (workspaceV2.attachmentRefs[item.owner_key]??=[]).push({
              id:item.id,name:item.file_name,type:item.mime_type,createdAt:item.created_at
            });
          }
        }
      }
      const publicBasic=Object.fromEntries(['ministry','stage','academicYear','educationOffice','totalStudents','urgent','externalEvaluationScore','selfEvaluationScore']
        .filter(key=>basic[key]!=null).map(key=>[key,basic[key]]));
      const data={format:'basmah-school-plans',version:1,enhancedVersion:2,exportedAt:new Date().toISOString(),
        school:{name:profile.name,basic:publicBasic,improvementTemplates,...(workspaceV2?{workspaceV2}:{})}};
      if(JSON.stringify(data).length>3500000)throw Error('حجم بيانات الخطة يتجاوز الحد المسموح للاستيراد.');
      const attachments=[];
      let total=0;
      const seen=new Set();
      for(const [owner,refs] of Object.entries(workspaceV2?.attachmentRefs||{})){
        if(!Array.isArray(refs))continue;
        for(const ref of refs){
          if(!/^[-a-f0-9]{36}$/.test(ref?.id||'')||seen.has(ref.id))continue;
          seen.add(ref.id);
          const response=await fetch('/api/school/attachments/'+encodeURIComponent(ref.id),{credentials:'same-origin',cache:'no-store'});
          if(response.status===404)continue;
          if(!response.ok)throw Error('تعذرت قراءة أحد شواهد الخطة.');
          const blob=await response.blob();
          total+=blob.size;
          if(total>35*1024*1024||attachments.length>=100)throw Error('مرفقات الخطة تتجاوز الحجم أو العدد المسموح.');
          attachments.push({id:ref.id,owner,name:ref.name||'شاهد',type:blob.type,createdAt:ref.createdAt,data:await p2BlobData(blob)});
        }
      }
      request.source.postMessage({type:'BASMAH_PLAN_IMPORT_RESULT',nonce,data,attachments},request.origin);
      status.textContent='أُرسلت الخطة السحابية المحفوظة إلى منصة الإشراف.';
      choice.replaceChildren();
    }catch(error){
      sending=false;
      if(error.status===401){
        status.textContent='سجّل الدخول إلى المدرسة المتكاملة في هذه النافذة لإرسال الخطة المحفوظة.';
        return;
      }
      status.textContent=error.message;
      request.source.postMessage({type:'BASMAH_PLAN_IMPORT_ERROR',nonce,error:error.message},request.origin);
    }
  }
  if(cloudMode)document.addEventListener('basmah-cloud-session-ready',transferCloud);
  function selectMatches(){const matchesList=database.schools.filter(s=>matches(request.school,s));status.textContent='المدرسة المطلوبة: '+request.school.name+(request.school.ministry?' — الرقم الوزاري: '+request.school.ministry:'');if(matchesList.length===1){sendSchool(matchesList[0]);return}choice.innerHTML='<p>'+(matchesList.length?'توجد أكثر من نسخة مطابقة. اختر النسخة التي تريد استيرادها.':'لم توجد خطة مطابقة محفوظة في هذا المتصفح. افتح بيانات المدرسة وصحح الرقم الوزاري أو الاسم، ثم أعد المطابقة. لا يمكن قراءة خطط جهاز آخر تلقائيًا.')+'</p><label>نسخة المدرسة<select id="planTransferSchool">'+(matchesList.length?matchesList:database.schools).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+(s.basic?.ministry?' — '+esc(s.basic.ministry):'')+'</option>').join('')+'</select></label><div class="actions"><button id="sendSelectedSchool" class="primary">استيراد الخطة المطابقة</button><button id="retrySchoolMatch">إعادة المطابقة</button></div>';choice.querySelector('#sendSelectedSchool').onclick=()=>{const selected=database.schools.find(s=>s.id===choice.querySelector('#planTransferSchool').value);if(selected)sendSchool(selected)};choice.querySelector('#retrySchoolMatch').onclick=()=>{flushDraft();selectMatches()}}
  window.addEventListener('message',event=>{if(event.source!==window.opener||!allowedOrigin(event.origin)||event.data?.nonce!==nonce)return;if(event.data.type==='BASMAH_PLAN_IMPORT_REQUEST'){if(request)return;const target=event.data.school;if(!target||typeof target.name!=='string'||typeof target.id!=='string')return;request={source:event.source,origin:event.origin,school:{id:target.id,name:target.name,ministry:String(target.ministry||'')}};if(cloudMode)transferCloud();else{flushDraft();selectMatches()}}else if(event.data.type==='BASMAH_PLAN_IMPORT_ACK'){status.textContent='تم حفظ الخطة بنجاح في ملف المدرسة على منصة الإشراف.'}});
  const notify=()=>{window.opener?.postMessage({type:'BASMAH_PLAN_IMPORT_READY',nonce},isLocal?location.origin:mainOrigin)};
  notify();const retry=setInterval(()=>{if(request){clearInterval(retry);return}notify()},800);setTimeout(()=>clearInterval(retry),30000);
})();
