function p2SavePrintButtons(){return '<div class="panel actions p2-save-actions"><button class="primary" type="submit">حفظ التعديلات</button><button type="button" data-p2-preview>معاينة وطباعة</button></div><p class="small p2-save-note">يمكن التعديل والحفظ في أي وقت؛ تبقى بيانات المدرسة مستقلة.</p>'}
function p2MarkerOptions(value){return [['●','دائرة ممتلئة ●'],['○','دائرة فارغة ○'],['■','مربع ■'],['◆','معين ◆'],['✓','علامة تحقق ✓'],['—','شرطة —'],['number','ترقيم ١، ٢، ٣']].map(([key,title])=>'<option value="'+key+'" '+(key===value?'selected':'')+'>'+title+'</option>').join('')}
function p2SwotEditorCard([key,title],group){
  const items=(group.items||[]).map((value,index)=>'<li class="p2-swot-item"><b>'+
    esc(group.marker==='number'?p2Ar(index+1)+'.':group.marker)+'</b><textarea data-swot-item rows="2" aria-label="'+
    esc(title+'، البند '+p2Ar(index+1))+'" placeholder="اكتب بندًا مستقلًا">'+esc(value)+
    '</textarea><button type="button" data-remove-swot aria-label="حذف البند">×</button></li>').join('');
  return '<section class="swot-editor-card swot-tone-'+key+'" data-swot-group="'+key+'"><h2>'+esc(title)+'</h2>'+
    '<div class="swot-editor-content"><label class="p2-bullet-choice">شكل التعداد <select data-swot-marker>'+
    p2MarkerOptions(group.marker)+'</select></label><ol class="swot-editor-list" data-swot-items>'+items+
    '</ol><button type="button" data-add-swot>＋ إضافة بند</button></div></section>';
}
function p2SwotPage(){
  const state=p2State();
  return pageHeader('٦. تحليل SWOT','أضف بنود القوة والضعف والفرص والتحديات.')+
    '<form id="p2SwotForm" class="p2-custom-form"><div class="swot-editor-grid" dir="rtl">'+
    p2SwotGroups.map(group=>p2SwotEditorCard(group,state.swot[group[0]])).join('')+
    '</div>'+p2SavePrintButtons()+'</form><section id="templatePrintable" class="template-document" hidden></section>';
}
function p2SwotPrintTable(groups){
  groups=groups.filter(group=>group.items.length);
  if(!groups.length)return '';
  const headings=groups.map(({key,title})=>'<th scope="col" class="swot-tone-'+key+'">'+esc(title)+'</th>').join('');
  const rows=Array.from({length:Math.max(1,...groups.map(group=>group.items.length))},(_,index)=>
    '<tr>'+groups.map(({key,items})=>{
      const value=items[index];
      return '<td class="swot-tone-'+key+'">'+(value!==undefined?
        '<div class="swot-print-item"><b>'+esc(p2Ar(index+1))+'</b><span>'+esc(value)+'</span></div>':
        (index===0&&!items.length?'<span class="swot-print-empty">لم تُسجّل بنود</span>':''))+'</td>';
    }).join('')+'</tr>'
  ).join('');
  return '<table class="swot-print-table" dir="rtl"><thead><tr>'+headings+'</tr></thead><tbody>'+rows+'</tbody></table>';
}
function p2CollectSwot(){const state=p2State();$('#p2SwotForm').querySelectorAll('[data-swot-group]').forEach(box=>state.swot[box.dataset.swotGroup]={marker:box.querySelector('[data-swot-marker]')?.value||state.swot[box.dataset.swotGroup].marker,items:[...box.querySelectorAll('[data-swot-item]')].map(el=>el.value)})}
function p2DiagnosisTable(domain,interactive=true){
  const rows=p2Rows(domain);
  return '<table class="p2-priority-table p2-diagnosis-table"><thead><tr><th>المجال</th><th>رقم الترميز</th><th>اسم المؤشر</th><th>نسبة التحقق</th><th>مستوى الأداء</th></tr></thead><tbody><tr class="p2-domain-band"><th colspan="5">'+
    esc(p2DomainNames[domain])+'</th></tr>'+rows.map(row=>{
      const edit=interactive?' data-diagnosis-row="'+esc(row.id)+'" data-domain="'+domain+'"':'';
      const score=interactive?'<input aria-label="نسبة التحقق" type="number" min="0" max="100" step="any" data-diagnosis-score value="'+esc(row.score??'')+'" placeholder="—">':p2DiagnosisPercentage(row.score);
      return '<tr'+edit+'><td>'+esc(p2DomainNames[domain])+'</td><td dir="ltr">'+esc(row.code||'—')+
        '</td><td>'+esc(row.indicator||'—')+'</td><td>'+score+'</td><td data-diagnosis-level>'+
        performanceBadge(p2Score(row.score)??(row.externalLevelLabel||row.externalLevel))+'</td></tr>';
    }).join('')+'</tbody></table>';
}
function p2DiagnosisPercentage(value){
  const score=p2Score(value);
  return score===null?'—':esc(p2Ar(score))+'٪';
}
function p2PriorityRank(item,index){
  return '<b>'+esc(p2Ar(index+1))+'</b><small class="p2-priority-reason">'+esc(item.reason||'اختيار يدوي')+'</small>';
}
function p2PriorityProposal(item,interactive){
  const proposal=authorityProposal(item.row,item.domain);
  return (proposal.text?'<div class="p2-priority-proposal">'+esc(proposal.text)+'</div>':'—')+
    (interactive&&proposal.review?'<small class="p2-priority-review">تحقق من مطابقة مقترح الهيئة</small>':'');
}
const p2StrategicTitle = 'القراءة التربوية الاستراتيجية لواقع المدرسة';
const p2StrategicDrafts = new WeakMap();

function p2SwotReportGroups() {
  const swot = p2State().swot;
  return p2SwotGroups.map(([key,title]) => ({key,title,items:(swot[key]?.items || [])
    .map(value => String(value ?? '').trim()).filter(Boolean)}));
}

function p2StrategicRecord() {
  const year = String(school.basic?.academicYear || '').trim();
  const readings = p2State().strategicReadings;
  const key = 'year:'+year;
  return readings && Object.hasOwn(readings,key) ? readings[key] : null;
}

function p2StrategicCard() {
  const record = p2StrategicRecord();
  const savedDraft = p2StrategicDrafts.get(school);
  const draft = savedDraft?.year === String(school.basic?.academicYear || '').trim() ? savedDraft : null;
  return '<section class="panel p2-strategic-card" aria-labelledby="strategic-title">'+
    '<h2 id="strategic-title">'+p2StrategicTitle+'</h2><p>تجمع قراءة TOWS بين بيانات SWOT ومؤشرات المدرسة المقاسة.</p>'+
    '<p data-strategic-stale role="status" hidden></p>'+
    '<label>نص القراءة<textarea dir="rtl" rows="3" data-strategic-text>'+
    esc(draft?.text ?? record?.text ?? '')+'</textarea></label>'+
    '<div class="actions"><button type="button" data-strategic-generate>'+
    (record || draft ? 'إعادة التحليل' : 'توليد القراءة')+'</button>'+
    '<button type="button" class="primary" data-strategic-save>حفظ القراءة</button></div>'+
    '<p data-strategic-status role="status">'+(draft ? 'مسودة غير محفوظة.' : '')+'</p></section>';
}

function p2StrategicUpdateStale(form) {
  const notice = form.querySelector('[data-strategic-stale]');
  if (!notice) return;
  const record = p2StrategicRecord();
  const stale = record && record.fingerprint !== p2AnalysisFingerprint(p2StrategicSnapshot());
  notice.hidden = !stale;
  notice.textContent = stale ? 'تغيّرت البيانات التي بُنيت عليها القراءة. يمكنك إعادة التحليل ومراجعة المسودة قبل حفظها.' : '';
}

function p2BindStrategicReading(form) {
  const current = school;
  const field = form.querySelector('[data-strategic-text]');
  const status = form.querySelector('[data-strategic-status]');
  const generate = form.querySelector('[data-strategic-generate]');
  const saveButton = form.querySelector('[data-strategic-save]');
  p2StrategicUpdateStale(form);
  field.addEventListener('input', () => {
    const prior = p2StrategicDrafts.get(current) || p2StrategicRecord();
    const snapshot = p2StrategicSnapshot();
    p2StrategicDrafts.set(current, {text:field.value, year:snapshot.year,
      fingerprint:prior?.fingerprint || p2AnalysisFingerprint(snapshot)});
    status.textContent = 'مسودة غير محفوظة.';
  });
  generate.addEventListener('click', () => {
    p2CollectDiagnosis();
    const snapshot = p2StrategicSnapshot();
    const value = p2LocalStrategicReading(snapshot);
    if (!value) {
      status.textContent = 'أضف بندًا على الأقل في كل محور من SWOT ونسبة تحقق لمؤشر واحد على الأقل، أو حرّر القراءة يدويًا.';
      return;
    }
    if (p2StrategicDrafts.has(current) && field.value.trim() && !confirm('هل تريد استبدال المسودة الحالية بنتيجة إعادة التحليل؟')) return;
    p2StrategicDrafts.set(current, {text:value, year:snapshot.year, fingerprint:p2AnalysisFingerprint(snapshot)});
    field.value = value;
    window.p2AutoResizeTextarea?.(field);
    generate.textContent = 'إعادة التحليل';
    status.textContent = 'أُعدّت المسودة. راجعها ثم اختر «حفظ القراءة» لاعتمادها في التقرير.';
  });
  saveButton.addEventListener('click', async () => {
    const draft = p2StrategicDrafts.get(current);
    if (!draft?.text.trim()) {
      status.textContent = field.value.trim() ? 'القراءة محفوظة بالفعل.' : 'أدخل نص القراءة قبل حفظها.';
      return;
    }
    saveButton.disabled = generate.disabled = field.readOnly = true;
    const state = p2State();
    const prior = state.strategicReadings;
    const revised = {...prior, ['year:'+draft.year]:{...draft, text:draft.text.trim()}};
    try {
      p2CollectDiagnosis();
      if (draft.year !== p2StrategicSnapshot().year) throw Error('تغيّر العام الدراسي. أعد فتح الصفحة قبل حفظ القراءة.');
      state.strategicReadings = revised;
      await save();
      p2StrategicDrafts.delete(current);
      if (form.isConnected && school === current) {
        p2StrategicUpdateStale(form);
        status.textContent = 'حُفظت القراءة وأصبحت متاحة للطباعة.';
      }
    } catch (error) {
      if (state.strategicReadings === revised) {
        if (prior) state.strategicReadings = prior;
        else delete state.strategicReadings;
        if (school === current) persist();
      }
      status.textContent = 'تعذّر تأكيد الحفظ: '+error.message;
    } finally {
      saveButton.disabled = generate.disabled = field.readOnly = false;
    }
  });
}

function p2DiagnosisPage(){return pageHeader('٧. تحليل واقع المدرسة وأولويات التطوير','يعرض المؤشرات في جداول بحسب المجال، ويحسب مستوى الأداء تلقائيًا من نسبة التحقق.')+p2SchoolSummary()+'<form id="p2DiagnosisForm" class="p2-custom-form"><section class="panel p2-diagnosis-panel"><div class="p2-table-scroll">'+Object.keys(p2DomainNames).map(domain=>p2DiagnosisTable(domain)).join('')+'</div></section><section class="panel p2-diagnosis-swot swot-print-report"><h2>تحليل واقع المدرسة (SWOT)</h2>'+
  '<button type="button" data-p2-route="swot">تحرير تحليل SWOT</button>'+p2SwotPrintTable(p2SwotReportGroups())+
  '</section>'+p2StrategicCard()+'<section class="panel"><h2>أولويات المعالجة والتطوير</h2><p class="small">تُختار حتى 10 أولويات آليًا: 4 من نواتج التعلم و6 من المجالات الأخرى حسب أقل نسب تحقق. عند نقص المؤشرات، تُستكمل القائمة حسب أقل النسب المتاحة.</p><div id="p2Priorities">'+p2PrioritiesHTML()+'</div></section>'+p2SavePrintButtons()+p2AnalysisPanel('archive')+'</form><section id="templatePrintable" class="template-document" hidden></section>'}
function p2PriorityRow(item,index,manual){const state=p2State(),key=item.key||p2PriorityKey(item);return '<tr><td>'+p2PriorityRank(item,index)+(manual?'<div class="p2-priority-move"><button type="button" data-priority-move="-1" data-priority-key="'+esc(key)+'" aria-label="رفع الأولوية">↑</button><button type="button" data-priority-move="1" data-priority-key="'+esc(key)+'" aria-label="خفض الأولوية">↓</button></div>':'')+'</td><td>'+esc(p2DomainNames[item.domain])+'</td><td dir="ltr">'+esc(item.row.code||'—')+'</td><td>'+esc(item.row.indicator||'—')+'</td><td>'+p2DiagnosisPercentage(item.score)+'</td><td>'+performanceBadge(item.score)+'</td><td><textarea data-priority-action="'+esc(key)+'" rows="2" placeholder="أدخل إجراءً تطويريًا">'+esc(state.priorityActions[key]??item.row.actions??'')+'</textarea></td></tr>'}
function p2PrioritiesHTML(){const state=p2State(),manual=Array.isArray(state.prioritySelection),rows=p2Priorities(),candidates=p2PriorityCandidates(),selected=new Set(rows.map(x=>x.key));if(!rows.length)return '<p class="p2-empty">أدخل نسب التحقق للمؤشرات حتى تظهر الأولويات تلقائيًا.</p><button type="button" data-priority-manual>تخصيص الأولويات يدويًا</button>';return '<div class="p2-table-scroll"><table class="p2-priority-table p2-priorities-table"><thead><tr><th>ترتيب الأولوية</th><th>المجال</th><th>رقم الترميز</th><th>اسم المؤشر</th><th>نسبة التحقق</th><th>مستوى الأداء</th><th>الإجراء التطويري</th></tr></thead><tbody>'+rows.map((item,i)=>p2PriorityRow(item,i,manual)).join('')+'</tbody></table></div>'+(manual?'<button type="button" data-priority-auto>استعادة الترتيب التلقائي</button>':'<button type="button" data-priority-manual>تخصيص الاختيارات يدويًا</button>')+(manual?'<details class="p2-priority-picker" open><summary>اختيار المؤشرات وترتيبها يدويًا — '+p2Ar(selected.size)+' مختارة</summary><div class="p2-table-scroll"><table class="p2-priority-table"><thead><tr><th>اختيار</th><th>المجال</th><th>الترميز</th><th>المؤشر</th><th>النسبة</th></tr></thead><tbody>'+candidates.map(item=>'<tr><td><input type="checkbox" data-priority-select="'+esc(item.key)+'" '+(selected.has(item.key)?'checked':'')+'></td><td>'+esc(p2DomainNames[item.domain])+'</td><td dir="ltr">'+esc(item.row.code||'—')+'</td><td>'+esc(item.row.indicator||'—')+'</td><td>'+esc(item.score)+'٪</td></tr>').join('')+'</tbody></table></div><p class="small">للتغيير اليدوي، اختر حتى 10 مؤشرات. حرّك الصفوف بأزرار ↑ ↓ في الجدول، أو استعد الترتيب التلقائي.</p></details>':'')}
function p2PrioritiesPrintHTML(){const rows=p2Priorities();return '<table class="p2-priority-table p2-priorities-table"><thead><tr><th>ترتيب الأولوية</th><th>المجال</th><th>الترميز</th><th>المؤشر</th><th>نسبة التحقق</th><th>مستوى الأداء</th><th>الإجراء التطويري</th></tr></thead><tbody>'+rows.map((item,i)=>'<tr><td>'+p2PriorityRank(item,i)+'</td><td>'+esc(p2DomainNames[item.domain])+'</td><td dir="ltr">'+esc(item.row.code||'—')+'</td><td>'+esc(item.row.indicator||'—')+'</td><td>'+p2DiagnosisPercentage(item.score)+'</td><td>'+performanceBadge(item.score)+'</td><td>'+esc(p2State().priorityActions[item.key]??item.row.actions??'—').replace(/\n/g,'<br>')+'</td></tr>').join('')+'</tbody></table>'}
function p2CollectDiagnosis(){const state=p2State(),form=$('#p2DiagnosisForm');form.querySelectorAll('[data-diagnosis-row]').forEach(box=>{const row=p2Rows(box.dataset.domain).find(r=>r.id===box.dataset.diagnosisRow);if(row){row.score=box.querySelector('[data-diagnosis-score]').value}});form.querySelectorAll('[data-priority-action]').forEach(input=>state.priorityActions[input.dataset.priorityAction]=input.value)}
function p2RefreshDiagnosis(){p2CollectDiagnosis();const target=$('#p2Priorities');if(target)target.innerHTML=p2PrioritiesHTML();p2StrategicUpdateStale($('#p2DiagnosisForm'))}
