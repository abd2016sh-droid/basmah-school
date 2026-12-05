let p2FollowDomain='management',p2FollowFilter='all';
function p2Programs(domain){
 const state=p2State(),items=[];
 function restoreLegacy(row,override){if(!Object.hasOwn(row,'status')&&override.status)row.status=p2Status(override.status);if(!Object.hasOwn(row,'notes')&&override.notes!==undefined)row.notes=override.notes;if(!row.schedule&&!row.proposedSchedule&&override.schedule)row.schedule=override.schedule}
 for(const row of p2Rows(domain)){
  const key=domain+':'+row.id,override=state.followup[key]||{};
  restoreLegacy(row,override);
  const indicator=p2LinkedIndicator(row,p2Rows(domain))||row;
  for(const action of planOperationsActions(domain,row,indicator)){
   if(!String(action.text||'').trim())continue;
   const actionKey=key+':'+action.id;
   items.push({key:actionKey,row,action,domain,title:action.text,indicator:indicator.indicator,
    targetSkill:action.targetSkill??state.followup[actionKey]?.targetSkill??'',
    processingMethod:action.processingMethod??state.followup[actionKey]?.processingMethod??'',
    status:p2Status(action.status),notes:action.notes??'',impact:state.followup[actionKey]?.impact??override.impact??'',
    schedule:action.schedule,owner:p2ExecutorStored(action).join('، ')});
  }
 }
 for(const row of state.manualPrograms.filter(r=>r.domain===domain)){
  const key=domain+':'+row.id,override=state.followup[key]||{};restoreLegacy(row,override);
  const owner=p2ExecutorStored(row).join('، ');
  items.push({key,row,domain,manual:true,title:row.title,indicator:row.indicator||'',
   targetSkill:row.targetSkill??override.targetSkill??'',processingMethod:row.processingMethod??override.processingMethod??'',
   status:p2Status(row.status),notes:row.notes??'',impact:override.impact??'',schedule:row.schedule||{},owner});
 }
 return items;
}
const p2FollowupColumns = [
 ['م','ordinal',3], ['المجال','domain',6], ['الترميز','code',6],
 ['المؤشر','indicator',16], ['المهارة المستهدفة','control',11],
 ['البرنامج أو إجراء التحسين','action',19], ['التنفيذ','execution',13],
 ['حالة التنفيذ','status',8], ['الشواهد','control',10], ['ملاحظات التنفيذ','control',8],
];
const p2FollowupPrintColumns = p2FollowupColumns.filter(([,kind])=>kind!=='domain')
 .map(([title,kind,width])=>[title,kind,kind==='indicator'?width+3:kind==='action'?width+3:width]);
const p2FollowupMethods=['بحث الدرس','استراتيجية تدريس','ورق عمل','عرض مرئي','فيديو تعليمي'];
function p2FollowupMethodSelect(item){
 return '<select data-follow-method aria-label="طريقة المعالجة">'+
  '<option value=""'+(!item.processingMethod?' selected':'')+'>طريقة المعالجة</option>'+p2FollowupMethods.map(method=>
   '<option value="'+esc(method)+'"'+(item.processingMethod===method?' selected':'')+'>'+esc(method)+'</option>').join('')+'</select>';
}
function p2FollowupPage(){
 const all=p2Programs(p2FollowDomain),filtered=all.filter(item=>p2FollowFilter==='all'||p2FollowFilter==='completed'&&p2Done(item.status)||p2FollowFilter==='unfinished'&&!p2Done(item.status)||item.status===p2FollowFilter);
 const rows=filtered.map((item,i)=>'<tbody data-follow-key="'+esc(item.key)+'"><tr><td class="p2-follow-ordinal">'+p2Ar(i+1)+'</td><td>'+esc(p2DomainNames[item.domain]||item.domain)+'</td><td><bdi class="p2-table-token">'+esc(item.row.code||'—')+'</bdi></td><td>'+esc(item.indicator||'—')+'</td><td><textarea data-follow-target-skill aria-label="المهارة المستهدفة" placeholder="المهارة المستهدفة">'+esc(item.targetSkill||'')+'</textarea></td><td>'+esc(item.title||'—')+(item.manual?'<button type="button" data-edit-manual-program="'+item.row.id+'">تعديل البرنامج</button>':'')+'</td><td>'+p2ExecutorEditor({section:'plan',domain:item.domain,row:item.row,indicator:item.row,action:item.action||item.row},item.action||item.row,'follow:'+item.key,'مسؤول التنفيذ')+p2Schedule(item.schedule,'follow:'+item.key,true)+'</td><td><select data-follow-status aria-label="حالة التنفيذ"><option value="" '+(!item.status?'selected':'')+'>اختر حالة التنفيذ</option>'+p2ExecutionStatuses.filter(Boolean).map(s=>'<option '+(s===item.status?'selected':'')+'>'+s+'</option>').join('')+'</select></td><td class="p2-follow-method-cell">'+p2FollowupMethodSelect(item)+'</td><td><textarea data-follow-notes aria-label="ملاحظات التنفيذ">'+esc(item.notes)+'</textarea></td></tr><tr><td colspan="10"><div class="p2-follow-evidence-row"><label class="field"><span>قياس الأثر (اختياري)</span><textarea data-follow-impact>'+esc(item.impact)+'</textarea></label>'+p2FileArea(item.action?'plan-action:'+item.key:'followup:'+item.key)+(item.action&&item.action.inherited?p2FileArea('followup:'+item.domain+':'+item.row.id):'')+'</div></td></tr></tbody>').join('');
 return pageHeader('١٣. متابعة تنفيذ البرامج في خطة التحسين','تُعدّل حالة التنفيذ وملاحظاته في سجل الإجراء الأصلي، وتظهر التغييرات نفسها في خطة التحسين.')+'<nav class="domain-tabs" aria-label="مجالات متابعة التنفيذ">'+Object.entries(p2DomainNames).map(([key,title])=>'<button data-follow-domain="'+key+'" class="'+(key===p2FollowDomain?'selected':'')+'" style="--tab-color:'+domainThemes[key].color+';--tab-tint:'+domainThemes[key].tint+'">'+title+' <small>('+p2Ar(p2Programs(key).length)+')</small></button>').join('')+'</nav><section class="panel p2-follow-tools"><div class="p2-counts"><span>إجمالي البرامج <b>'+p2Ar(all.length)+'</b></span><span>نُفّذ <b>'+p2Ar(all.filter(r=>p2Done(r.status)).length)+'</b></span><span>غير مكتمل <b>'+p2Ar(all.filter(r=>!p2Done(r.status)).length)+'</b></span></div><label>تصفية البرامج<select id="p2FollowFilter">'+[['all','جميع البرامج'],['completed','نُفّذت'],['unfinished','غير مكتملة'],...p2ExecutionStatuses.filter(Boolean).map(s=>[s,s])].map(([key,title])=>'<option value="'+key+'" '+(key===p2FollowFilter?'selected':'')+'>'+title+'</option>').join('')+'</select></label><button id="p2AddProgram" type="button">＋ إضافة برنامج في '+p2DomainNames[p2FollowDomain]+'</button></section><form id="p2FollowupForm" class="p2-custom-form"><div class="p2-table-scroll" tabindex="0" role="region" aria-label="جدول متابعة تنفيذ البرامج"><table class="p2-priority-table p2-followup-table"'+p2SmartTableAttrs(p2FollowupColumns)+'>'+p2SmartTableHead(p2FollowupColumns)+''+rows+'</table></div>'+(filtered.length?'':'<div class="panel p2-empty"><p>لا توجد برامج مطابقة لهذا الاختيار.</p><button type="button" data-p2-route="'+p2FollowDomain+'">فتح خطة المجال لإدخال إجراءات البرامج</button></div>')+p2SavePrintButtons()+'</form><section id="templatePrintable" class="template-document" hidden></section>';
}
function p2CollectFollowup(){
 const state=p2State(),form=$('#p2FollowupForm');if(!form)return;
 form.querySelectorAll('[data-follow-key]').forEach(box=>{
  const key=box.dataset.followKey,status=p2Status(box.querySelector('[data-follow-status]').value),notes=box.querySelector('[data-follow-notes]').value,schedule=p2ReadSchedule(box.querySelector('[data-schedule]'));
  const targetSkill=box.querySelector('[data-follow-target-skill]')?.value??'',processingMethod=box.querySelector('[data-follow-method]')?.value??'';
  const prior=state.followup[key]||{};delete prior.status;delete prior.notes;delete prior.schedule;state.followup[key]={...prior,impact:box.querySelector('[data-follow-impact]')?.value??prior.impact??'',targetSkill,processingMethod,updatedAt:new Date().toISOString()};
  const [domain,id,actionId]=key.split(':'),row=p2Rows(domain).find(r=>r.id===id)||state.manualPrograms.find(r=>r.id===id);
  if(row&&actionId){
   const indicator=p2LinkedIndicator(row,p2Rows(domain))||row;
   const editor=box.querySelector('[data-executor-editor]');
   const owner=editor?.dataset.ownerTouched==='true'?{...p2ExecutorRead(editor),ownerSelectionExplicit:true,ownerEdited:true,ownerSuggested:false}:{};
   const actions=planOperationsActions(domain,row,indicator);
   planOperationsSaveActions(domain,row,actions.map(action=>action.id===actionId?{...action,status,notes,schedule,scheduleExplicit:true,targetSkill,processingMethod,...owner}:action));
   return;
  }
  if(row){row.targetSkill=targetSkill;row.processingMethod=processingMethod;row.status=status;row.notes=notes;const editor=box.querySelector('[data-executor-editor]');if(editor){const owner=p2ExecutorRead(editor);row.owners=owner.owners;row.ownerOther=owner.ownerOther;row.owner=owner.owner}row.schedule=schedule;const text=p2ScheduleText(schedule);if(text)row.date=text;else if(row.date)row.date=''}
 });
}
function p2NewProgramDialog(existingId){
 const existing=existingId?p2State().manualPrograms.find(row=>row.id===existingId):null,dialog=document.createElement('dialog');dialog.className='p2-dialog';
 const record=existing||{};dialog.innerHTML='<form id="p2NewProgramForm"><h2>'+(existing?'تعديل البرنامج في ':'إضافة برنامج في ')+p2DomainNames[p2FollowDomain]+'</h2><label class="field">اسم البرنامج<input name="title" maxlength="300"></label><label class="field">المؤشر / الاحتياج<textarea name="indicator"></textarea></label>'+p2ExecutorEditor({section:'plan',domain:p2FollowDomain,row:record,indicator:record,action:record,program:record.title||''},record,'manual-program','مسؤولو التنفيذ')+'<div class="actions"><button class="primary" type="submit">'+(existing?'حفظ التعديلات':'إضافة البرنامج')+'</button><button type="button" data-cancel>إلغاء</button></div></form>';
 document.body.append(dialog);if(existing)for(const key of ['title','indicator'])dialog.querySelector('[name="'+key+'"]').value=existing[key]||'';const editor=dialog.querySelector('[data-executor-editor]'),refresh=()=>{if(editor&&!editor.dataset.ownerTouched)p2ExecutorSetSuggested(editor,{section:'plan',domain:p2FollowDomain,row:{...record,indicator:dialog.querySelector('[name="indicator"]').value},indicator:{indicator:dialog.querySelector('[name="indicator"]').value},action:{text:dialog.querySelector('[name="title"]').value},program:dialog.querySelector('[name="title"]').value})};dialog.querySelectorAll('[name="title"],[name="indicator"]').forEach(input=>input.addEventListener('input',refresh));editor?.addEventListener('change',event=>{if(event.target.matches('[data-owner-role],[data-owner-other-toggle]'))editor.dataset.ownerTouched='true';if(event.target.matches('[data-owner-other-toggle]'))editor.querySelector('[data-owner-other]').hidden=!event.target.checked});p2OpenWorkPage(dialog);dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.target)),owner=p2ExecutorRead(e.target.querySelector('[data-executor-editor]'));if(existing)Object.assign(existing,values,owner);else p2State().manualPrograms.push({id:crypto.randomUUID(),domain:p2FollowDomain,...values,...owner,status:'',notes:'',schedule:{mode:'week'}});persist();dialog.close();render()};
}
