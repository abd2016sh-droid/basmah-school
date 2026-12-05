const planOperationsPeriods = p2TeachingPeriods;
const planOperationsTermPeriods = p2TeachingPeriods.filter(period => period !== p2AnnualPeriod);
const planOperationsStatuses = ['لم ينفذ', 'نفذ جزئيًا', 'نفذ'];
const planOperationsEvidenceWidth = 8;
const planOperationsProcessingMethods = [
  'بحث الدرس', 'استراتيجية تدريس', 'ورق عمل', 'عرض مرئي', 'فيديو تعليمي',
];
const planOperationsColumns = [
  ['ordinal', 'م', 2.5], ['code', 'الترميز', 5.5], ['score', 'نسبة التحقق ومستوى الأداء', 7],
  ['indicator', 'المؤشر', 11], ['targetSkill', 'المهارة المستهدفة', 10],
  ['proposals', 'مقترحات الهيئة', 10], ['action', 'إجراءات التحسين', 16],
  ['execution', 'التنفيذ', 14], ['status', 'متابعة التنفيذ', 6],
  ['evidence', 'الشواهد', 9], ['notes', 'ملاحظات', 9],
];

function planOperationsState() {
  const state = p2State().planOperations ||= {};
  state.records ||= {};
  state.termStarts ||= {};
  return state;
}

function planOperationsKey(domain, row) {
  return domain + ':' + row.id;
}

function planOperationsRecord(domain, row) {
  return planOperationsState().records[planOperationsKey(domain, row)] || {};
}

function planOperationsActionSchedule(action,row={},indicator={}){
  if(action.scheduleExplicit)return {schedule:action.schedule||{},legacyDate:action.legacyDate||''};
  const own=Object.fromEntries(Object.entries(action.schedule||{}).filter(([,value])=>value!==''&&value!=null));
  const base=row.schedule||indicator.schedule||{};
  const schedule=own.mode&&base.mode&&own.mode!==base.mode?own:{...base,...own};
  return {schedule,legacyDate:action.legacyDate||row.date||indicator.date||''};
}

function planOperationsActions(domain, row, indicator=row) {
  const saved = planOperationsRecord(domain, row).actions;
  const source=p2ExecutorStored(row).length?row:indicator;
  const inheritedOwner={owner:source.owner||'',owners:source.owners,ownerOther:source.ownerOther};
  if(saved)return saved.map(action=>{
    // Older actions can have an empty picker snapshot even when the indicator has a saved owner.
    const execution={...action,...planOperationsActionSchedule(action,row,indicator),status:action.status??p2Status(row.status),notes:action.notes??row.notes??''};
    if(action.ownerSelectionExplicit||p2ExecutorStored(action).length)return execution;
    return {...execution,...inheritedOwner,rowOwnerFallback:true};
  });
  return p2PlanProposalLines(row.actions).map((text, index) => ({
    id: 'legacy-' + index,
    text,
    ...inheritedOwner,rowOwnerFallback:true,
    schedule: row.schedule || {},
    legacyDate: row.date || '',
    status: p2Status(row.status),
    notes: row.notes || '',
    required: row.evidenceRequired === true,
    legacyEvidence: row.evidence || '',
    inherited: true,
  }));
}

function planOperationsSaveActions(domain,row,actions) {
  const key=planOperationsKey(domain,row);
  planOperationsState().records[key]={...planOperationsRecord(domain,row),actions:actions.map(action=>{
    const {rowOwnerFallback, ...saved}=action;
    return saved;
  })};
}

function planOperationsLink(value) {
  try {
    const url = new URL(value);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {}
  return '';
}

function planOperationsEvidence(domain, row, action) {
  const owner = 'plan-action:' + planOperationsKey(domain, row) + ':' + action.id;
  const inheritedOwner = action.inherited ? 'domain:' + planOperationsKey(domain, row) : '';
  const refs = p2FileOwnerRefs(owner);
  const inheritedRefs = inheritedOwner ? p2FileOwnerRefs(inheritedOwner) : [];
  const link = planOperationsLink(action.link);
  const legacyLinks = [];
  const legacyNote = String(action.legacyEvidence || '').replace(/\S+/g, token => {
    const url = planOperationsLink(token);
    if (!url) return token;
    legacyLinks.push(url);
    return '';
  }).replace(/[ \t]+$/gm, '').trim();
  legacyLinks.push(...p2EvidenceLinkRefs(owner).map(item=>item.url),
    ...(inheritedOwner?p2EvidenceLinkRefs(inheritedOwner).map(item=>item.url):[]));
  const exists = Boolean(link || refs.length || legacyLinks.length || inheritedRefs.length);
  const missing = Boolean(action.required && !exists);
  const label = exists ? (action.reviewed ? 'موجود' : '') : (missing ? 'ناقص' : '—');
  return { owner, inheritedOwner, refs, inheritedRefs, link, legacyLinks, legacyNote, exists, missing, label };
}

function planOperationsDue(action, termStarts) {
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && !Number.isNaN(Date.parse(value));
  if (validDate(action.due)) return action.due;
  const schedule = action.schedule || {};
  if(schedule.period===p2AnnualPeriod)return '';
  if (schedule.mode === 'gregorian' && validDate(schedule.date)) return schedule.date;
  if (!schedule.week && validDate(action.legacyDate)) return action.legacyDate;
  if (schedule.mode && schedule.mode !== 'week') return '';
  const start = termStarts[schedule.period];
  const week = Number(schedule.week);
  if (!validDate(start) || !p2IsWeek(week)) return '';
  const end = new Date(start + 'T00:00:00Z');
  end.setUTCDate(end.getUTCDate() + week * 7 - 1);
  return end.toISOString().slice(0, 10);
}

function planOperationsImpact(row, record) {
  const baseline = p2Score(row.score);
  const later = p2Score(record?.score);
  if (!record?.comparable || !record.date || baseline === null || later === null) return null;
  return Math.round((later - baseline) * 100) / 100;
}

function planOperationsEntries(domain, value, filters = {}) {
  const rows = value.rows || [];
  return p2PrintableRows(value).flatMap(row => {
    const linked = p2LinkedIndicator(row, rows);
    const indicator = linked || row;
    if (!(indicator.code || indicator.indicator)) return [];
    const level = p2Score(indicator.score) === null ? '' : schoolPerformanceLevel(indicator.score)?.key;
    if (filters.level && level !== filters.level) return [];
    const actions = planOperationsActions(domain, row, indicator);
    const filtered = actions.filter(action =>
      (!filters.owner || p2ExecutorDisplay(action,{section:'plan',domain,row,indicator,action}).join(' ').includes(filters.owner)) &&
      (!filters.period || action.schedule?.period === filters.period) &&
      (!filters.status || (action.status || 'unset') === filters.status));
    if (!filtered.length && (filters.owner || filters.period || filters.status)) return [];
    return [{ domain, row, indicator, actions: filtered }];
  });
}

function planOperationsOverdue(action, termStarts, today) {
  const due = planOperationsDue(action, termStarts);
  return Boolean(due && due < today && !p2Done(action.status));
}

function planOperationsStats(entries, termStarts, today) {
  const indicators = new Set();
  let total = 0, done = 0, overdue = 0, missing = 0;
  for (const { domain, row, indicator, actions } of entries) {
    indicators.add(planOperationsKey(domain, indicator));
    for (const action of actions) {
      if (!String(action.text || '').trim()) continue;
      total++;
      if (p2Done(action.status)) done++;
      if (planOperationsOverdue(action, termStarts, today)) overdue++;
      if (planOperationsEvidence(domain, row, action).missing) missing++;
    }
  }
  return { indicators: indicators.size, total, rate: total ? Math.round(done * 100 / total) : null, overdue, missing };
}

function planOperationsTone(action, evidence) {
  if (action.status === 'لم ينفذ' || evidence.missing) return 'missing';
  return p2Done(action.status) && evidence.exists ? 'complete' : 'neutral';
}

function planOperationsToday() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Riyadh' });
}

function planOperationsOptions(list, selected) {
  return list.map(([value, label]) => '<option value="' + esc(value) + '"' +
    (selected === value ? ' selected' : '') + '>' + esc(p2StatusLabel(label)) + '</option>').join('');
}

function planOperationsInput(key, title, value, type = 'text') {
  return '<input type="' + type + '" data-plan-field="' + key + '" aria-label="' + title +
    '" title="' + title + '" value="' + esc(value ?? '') + '" placeholder="' + title + '"' +
    (type === 'number' ? ' min="0" max="100" step="any"' : '') + '>';
}

function planOperationsSelect(key, title, list, value) {
  return '<select data-plan-field="' + key + '" aria-label="' + title + '">' +
    planOperationsOptions(list, value || '') + '</select>';
}

function planOperationsCheck(key, title, checked) {
  return '<label class="plan-ops-check"><input type="checkbox" data-plan-field="' + key + '"' +
    (checked ? ' checked' : '') + '> ' + title + '</label>';
}

function planOperationsText(key, title, value) {
  return '<textarea rows="2" data-plan-field="' + key + '" aria-label="' + title +
    '" placeholder="' + title + '">' + esc(value || '') + '</textarea>';
}

function planOperationsLinks(links, compact = false) {
  const unique = [...new Set(links.filter(Boolean))];
  return unique.map((url, index) => {
    const sequence = unique.length > 1 ? ' ' + p2Ar(index + 1) : '';
    const target = ' href="' + esc(url) + '" target="_blank" rel="noopener noreferrer"';
    if (!compact) return '<a' + target + '>فتح الشاهد' + sequence + '</a>';
    return '<a class="plan-ops-evidence-link"' + target + ' aria-label="افتح الشاهد' + sequence +
      '"><span class="plan-ops-evidence-icon" aria-hidden="true">🔗︎</span><span>اضغط هنا' + sequence + '</span></a>';
  }).join(' ');
}

function planOperationsEvidenceContent(evidence) {
  const links = planOperationsLinks([evidence.link, ...evidence.legacyLinks], true);
  const note = evidence.legacyNote ? '<small class="plan-ops-lines">' + esc(evidence.legacyNote) + '</small>' : '';
  return links + note;
}

function planOperationsScore(row) {
  const score = String(row.score ?? '').trim();
  const target = String(row.target ?? '').trim();
  return (score ? '<b class="plan-ops-score' + (p2Score(score) >= 90 ? ' is-excellent' : '') + '">' +
    esc(score) + '٪</b> ' + performanceBadge(score) : '—') +
    (target ? '<small class="plan-target">المستهدف ' + esc(target) + '٪</small>' : '');
}

function planOperationsImpactText(row, impact) {
  const difference = planOperationsImpact(row, impact);
  return difference === null ? '' : '<small class="plan-ops-difference">الفرق ' +
    (difference > 0 ? '+' : '') + esc(difference) + ' نقطة مئوية</small>';
}

function planOperationsImpactEditor(domain, row) {
  const impact = planOperationsRecord(domain, row).impact || {};
  return '<details class="plan-ops-impact" data-plan-impact><summary>قياس الأثر</summary>' +
    '<label>النسبة بعد التحسين' + planOperationsInput('score', 'النسبة بعد التحسين', impact.score, 'number') + '</label>' +
    '<label>تاريخ القياس' + planOperationsInput('date', 'تاريخ القياس', impact.date, 'date') + '</label>' +
    planOperationsInput('link', 'رابط شاهد القياس', impact.link, 'url') +
    planOperationsLinks([planOperationsLink(impact.link)]) +
    planOperationsCheck('comparable', 'القياسان للمؤشر نفسه وبأداة قابلة للمقارنة', impact.comparable) +
    '<span data-plan-difference>' + planOperationsImpactText(row, impact) + '</span></details>';
}

function planOperationsScheduleEditor(action) {
  const schedule = action.schedule || {};
  return '<label>الفترة التدريسية' + planOperationsSelect('period', 'الفترة التدريسية',
    [['', 'اختر الفترة'], ...planOperationsPeriods.map(period => [period, p2PeriodOptionLabel(period)])], schedule.period) +
    '</label><label data-plan-week-field '+(schedule.period===p2AnnualPeriod?'hidden':'')+'>الأسبوع' + planOperationsSelect('week', 'الأسبوع',
    [['', 'اختر الأسبوع'], ...p2Weeks.map(week => [String(week), p2Ar(week)])], String(schedule.week || '')) +
    '</label><label>تاريخ الاستحقاق' + planOperationsInput('due', 'تاريخ الاستحقاق', action.due, 'date') +
    '</label>' + (action.legacyDate ? '<small>' + esc(action.legacyDate) + '</small>' : '');
}

function planOperationsExecution(action, termStarts, context={}) {
  const owner = p2ExecutorStored(action).join('، ');
  const {schedule,legacyDate}=planOperationsActionSchedule(action,context.row,context.indicator);
  const scheduled = p2PlanDateCell({schedule,date:legacyDate});
  const due = planOperationsDue(action, termStarts);
  const extraDate = due && due !== action.legacyDate && due !== action.schedule?.date
    ? '<time datetime="' + esc(due) + '">' + esc(due) + '</time>' : '';
  return (owner ? '<b class="plan-ops-execution-owner">' + esc(owner) + '</b>' : '') +
    scheduled + extraDate || '—';
}

function planOperationsExecutionEditor(action, termStarts, context={}) {
  return '<div class="plan-ops-execution" data-plan-execution>' + planOperationsExecution(action, termStarts,context) + '</div>' +
    '<details class="plan-ops-execution-edit"><summary>تحرير التنفيذ</summary>' +
    '<div class="plan-ops-execution-fields">'+p2ExecutorEditor({...context,section:'plan',action},action,
      'plan:'+planOperationsKey(context.domain,context.row)+':'+action.id,'مسؤولو التنفيذ')+
    '<fieldset><legend>موعد التنفيذ</legend>' + planOperationsScheduleEditor(action) + '</fieldset></div></details>';
}

function planOperationsEvidenceEditor(domain, row, action) {
  const evidence = planOperationsEvidence(domain, row, action);
  return '<strong data-plan-evidence-label' + (evidence.label ? '' : ' hidden') + '>' + evidence.label + '</strong>' +
    '<div data-plan-evidence-links>' + planOperationsEvidenceContent(evidence) + '</div>' +
    '<details><summary>الشواهد الإلكترونية</summary>' + p2FileArea(evidence.owner) +
    (evidence.inheritedRefs.length ? '<details><summary>شواهد المؤشر السابقة</summary>' +
      p2FileArea(evidence.inheritedOwner) + '</details>' : '') + '</details>';
}

function planOperationsStatusBadge(status) {
  const done = p2Done(status);
  if (p2Status(status) === "نفذ جزئيًا") return planBoardBadge("running");
  if (!done && status !== 'لم ينفذ') return '';
  return '<span class="plan-ops-status-badge ' + (done ? 'is-done' : 'is-not-done') +
    '"><span aria-hidden="true">' + (done ? '✓' : '✕') + '</span> ' + esc(p2StatusLabel(status)) + '</span>';
}

function planOperationsProcessingMethodSelect(action) {
  return '<select data-plan-field="processingMethod" aria-label="طريقة المعالجة">' +
    '<option value=""' + (!action.processingMethod ? ' selected' : '') + '>طريقة المعالجة</option>' +
    planOperationsProcessingMethods.map(method => '<option value="' + esc(method) + '"' +
      (action.processingMethod === method ? ' selected' : '') + '>' + esc(method) + '</option>').join('') +
    '</select>';
}

function planOperationsEditorRows(entries) {
  const termStarts = planOperationsState().termStarts;
  return entries.map(({ domain, row, indicator, actions }, ordinalIndex) => {
    const suggest = row === indicator && String(indicator.indicator || '').trim()
      ? '<button type="button" data-plan-suggest>اقتراح برامج تحسينية</button>' : '';
    const targetSkill = planOperationsRecord(domain, row).targetSkill || actions[0]?.targetSkill || '';
    const cells = '<td class="plan-ops-ordinal">' + p2Ar(ordinalIndex + 1) + '</td><td><bdi>' + esc(indicator.code || '') + '</bdi><small>' + esc(p2DomainNames[domain]) +
      '</small></td><td>' + planOperationsScore(indicator) + '</td><td>' + esc(indicator.indicator || '') +
      (row !== indicator ? '' : planOperationsImpactEditor(domain, row) + suggest) + '</td><td>' +
      planOperationsText('targetSkill', 'المهارة المستهدفة', targetSkill) + '</td><td>' +
      p2PlanProposalTable(row) + '</td>';
    const add = '<button type="button" data-plan-add>إضافة إجراء</button>';
    return '<tbody data-plan-record="' + esc(planOperationsKey(domain, row)) + '">' +
      (actions.length ? actions.map((action, index) => {
        const evidence = planOperationsEvidence(domain, row, action);
        const number = planOperationsActions(domain, row).findIndex(item => item.id === action.id) + 1;
        return '<tr data-plan-action="' + esc(action.id) + '" data-plan-tone="' + planOperationsTone(action, evidence) +
          '">' + (index === 0 ? cells : '<td class="plan-ops-ordinal"></td><td><bdi>' + esc(indicator.code || '') + '</bdi></td><td>' +
            planOperationsScore(indicator) + '</td><td colspan="3">متابعة المؤشر نفسه</td>') +
          '<td><small>الإجراء ' + p2Ar(number) + '</small>' + planOperationsText('text', 'إجراء التحسين', action.text) +
          (index === actions.length - 1 ? add : '') + '</td><td>' +
          planOperationsExecutionEditor(action, termStarts,{domain,row,indicator,action}) + '</td><td><div data-plan-status-badge>' +
          planOperationsStatusBadge(action.status) + '</div>' + planOperationsSelect('status', 'حالة التنفيذ',
            [['', 'غير محدد'], ...planOperationsStatuses.map(status => [status, status])], action.status) +
          '<small data-plan-overdue></small></td><td><div class="plan-ops-method-select">' +
          planOperationsProcessingMethodSelect(action) + '</div>' + planOperationsEvidenceEditor(domain, row, action) +
          '</td><td>' + planOperationsText('notes', 'ملاحظات التنفيذ', action.notes) + '</td></tr>';
      }).join('') : '<tr>' + cells + '<td>' + add + '</td><td colspan="4">لا توجد إجراءات مسجلة</td></tr>') +
      '</tbody>';
  }).join('');
}

function planOperationsTableHead(compact = false) {
  const columns = planOperationsColumns.filter(([key]) => !(compact && key === 'evidence'));
  return '<colgroup>' + columns.map(([key, , width]) => '<col style="width:' +
    (compact && key === 'status' ? width + planOperationsEvidenceWidth : width) + '%">').join('') +
    '</colgroup><thead><tr>' + columns.map(([key, title]) => '<th scope="col"'+(key === 'notes' ? ' class="plan-ops-notes-heading"' : '')+'>' +
      (compact && key === 'status' ? 'المتابعة والشواهد' : title) + '</th>').join('') + '</tr></thead>';
}

function planOperationsPrint(domain, value, options = {}) {
  const { filters } = options;
  const entries = planOperationsEntries(domain, value, filters);
  const termStarts = planOperationsState().termStarts;
  const safe = text => esc(String(text ?? '')).replace(/\n/g, '<br>');
  const columns = [
    ['م', 3], ['المؤشر', 18], ['نسبة التحقق ومستوى الأداء', 8], ['المهارة المستهدفة', 10],
    ['إجراءات التحسين', 20], ['طريقة المعالجة', 8], ['مسؤول التنفيذ وتاريخه', 12],
    ['متابعة التنفيذ', 8], ['ملاحظات', 13],
  ];
  const head = '<colgroup>' + columns.map(([,width]) => '<col style="width:'+width+'%">').join('') +
    '</colgroup><thead><tr>' + columns.map(([title]) => '<th scope="col">'+title+'</th>').join('') + '</tr></thead>';
  const rows = entries.map(({domain,row,indicator,actions}, ordinalIndex) => {
    const records = actions.length ? actions : [{status:p2Status(row.status),...(p2ExecutorStored(row).length?row:{...row,owner:indicator.owner,owners:indicator.owners,ownerOther:indicator.ownerOther}),legacyDate:row.date,schedule:row.schedule,notes:row.notes,legacyEvidence:row.evidence,inherited:true}];
    const targetSkill = planOperationsRecord(domain, row).targetSkill || actions[0]?.targetSkill || '';
    return records.map((action,index)=>'<tr class="plan-matrix-row" data-plan-tone="'+planOperationsTone(action,planOperationsEvidence(domain,row,action))+'">'+
      (index === 0 ? '<td class="plan-ops-ordinal" rowspan="'+records.length+'">'+p2Ar(ordinalIndex+1)+'</td>' : '')+
      '<td><bdi>'+safe(indicator.code)+'</bdi><br>'+safe(indicator.indicator)+'</td>'+
      '<td>'+planOperationsScore(indicator)+'</td>'+
      (index === 0 ? '<td rowspan="'+records.length+'">'+safe(targetSkill)+'</td>' : '')+
      '<td>'+(action.text?'<strong>'+p2Ar(index+1)+'.</strong> '+safe(action.text):'—')+'</td>'+
      '<td>'+safe(action.processingMethod||'')+'</td>'+
      '<td><div class="plan-ops-execution">'+planOperationsExecution(action,termStarts,{section:'plan',domain,row,indicator})+'</div></td>'+
      '<td>'+ (planOperationsStatusBadge(action.status)||safe(action.status||'—')) +
        (planOperationsOverdue(action,termStarts,planOperationsToday())?'<br><strong>متأخر</strong>':'')+'</td>'+
      '<td>'+safe(action.notes||'')+planOperationsPrintEvidence(domain,row,action)+'</td></tr>').join('');
  }).join('');
  return rows ? '<div class="p2-plan-matrix-wrap"><table class="report-content-table p2-plan-matrix p2-plan-operations-matrix">'+
    head+'<tbody>'+rows+'</tbody></table></div>' : '<p class="print-empty-notice">لا توجد مؤشرات لعرضها.</p>';
}

function planOperationsPrintEvidence(domain,row,action){
  const evidence=planOperationsEvidence(domain,row,action);
  const urls=[...new Set([evidence.link,...evidence.legacyLinks].map(planOperationsLink).filter(Boolean))];
  const links=urls.map((url,index)=>'<a href="'+esc(url)+'">شاهد '+p2Ar(index+1)+'</a>');
  const note=esc(evidence.legacyNote).replace(/\n/g,'<br>');
  return note||links.length?'<div class="plan-print-evidence">'+[note,...links].filter(Boolean).join('<br>')+'</div>':'';
}

function planOperationsPendingRows(entries, manualPrograms, filters, state, includeDocumented=false) {
  const completed = status => p2Done(status) || String(status || '').trim() === 'تم';
  const legacyProof = (domain, row, includeOriginalLinks) =>
    p2FileOwnerRefs('followup:' + planOperationsKey(domain, row)).length > 0 ||
    p2EvidenceLinkRefs('followup:' + planOperationsKey(domain, row)).length > 0 ||
    (includeOriginalLinks && [row.evidence, row.evidenceUrl, row.evidenceLink].some(value =>
      String(value || '').split(/\s+/).some(planOperationsLink)));
  const pending = entries.flatMap(({ domain, row, indicator, actions }) => {
    const hasOwnActions = Array.isArray(state.records[planOperationsKey(domain, row)]?.actions);
    return actions.flatMap(action => {
      if (!String(action.text || '').trim()) return [];
      const status = hasOwnActions ? action.status : row.status || p2State().followup?.[planOperationsKey(domain, row)]?.status || action.status;
      const documented=completed(status)&&(planOperationsEvidence(domain,row,action).exists||
        (action.inherited&&legacyProof(domain,row,!hasOwnActions)));
      return !includeDocumented&&documented?[]:[{domain,row,indicator,action:{...action,status},documented}];
    });
  });
  for (const program of manualPrograms) {
    const { domain } = program;
    const override = p2State().followup?.[planOperationsKey(domain, program)] || {};
    const action = {
      text: program.title, owner: program.owner, owners:program.owners, ownerOther:program.ownerOther, status: program.status ?? override.status,
      schedule: program.schedule ?? override.schedule, legacyDate: program.date,
      legacyEvidence: program.evidence, link: program.link, inherited: true, manual: true, id: program.id,
    };
    if ((filters.domain && domain !== filters.domain) ||
        (filters.level && (p2Score(program.score) === null || schoolPerformanceLevel(program.score)?.key !== filters.level)) ||
        (filters.owner && !p2ExecutorDisplay(action,{section:'plan',domain,row:program,indicator:program,action}).join(' ').includes(filters.owner)) ||
        (filters.period && action.schedule?.period !== filters.period) ||
        (filters.status && (p2Status(action.status) || (completed(action.status) ? 'نفذ' : 'unset')) !== filters.status)) continue;
    if(!String(action.text||'').trim())continue;
    const documented=completed(action.status)&&
      (legacyProof(domain,program,true)||planOperationsEvidence(domain,program,action).exists);
    if(includeDocumented||!documented)pending.push({domain,row:program,indicator:program,action,documented});
  }
  return pending;
}

const planBoardStatuses={
 remaining:['◷','لم ينفذ'],
 running:['◐','جاري التنفيذ'],
 done:['✓','تم التنفيذ'],
};
function planBoardStatus(value) {
 const clean=String(value||'').trim();
 if(p2Done(clean)||clean==='تم')return 'done';
 if(p2Status(clean)==='نفذ جزئيًا'||/^(قيد التنفيذ|جار[ٍي]? التنفيذ|جاري التنفيذ)$/.test(clean))return 'running';
 return 'remaining';
}
function planBoardBadge(status,count=null) {
 const [icon,label]=planBoardStatuses[status];
 return '<span class="plan-board-badge" data-status="'+status+'"><i aria-hidden="true">'+icon+'</i>'+
   '<span>'+label+'</span>'+(count===null?'':'<b dir="ltr">'+p2Ar(count)+'</b>')+'</span>';
}
function planBoardOrder(items){
  const score=item=>p2Score(item.indicator.score)??Infinity;
  const key=item=>planOperationsKey(item.domain,item.indicator);
  return [...items].sort((a,b)=>score(a)-score(b)||key(a).localeCompare(key(b),'ar',{numeric:true}));
}
function planBoardEvidence(domain,row,action,editable=true){
  const evidence=planOperationsEvidence(domain,row,action);
  const legacyOwner='followup:'+planOperationsKey(domain,row);
  const owner=action.manual?legacyOwner:evidence.owner;
  const legacy=action.inherited?[
    ...p2EvidenceLinkRefs(legacyOwner).map(item=>item.url),
    ...[row.evidenceUrl,row.evidenceLink].flatMap(value=>String(value||'').split(/\s+/))
  ]:[];
  const links=[...new Set([evidence.link,...evidence.legacyLinks,...legacy].map(planOperationsLink).filter(Boolean))];
  const role=window.basmahCloud?.role();
  return links.length?links.map((url,i)=>'<a class="plan-board-evidence-icon" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" title="فتح الشاهد'+(links.length>1?' '+p2Ar(i+1):'')+'" aria-label="فتح الشاهد'+(links.length>1?' '+p2Ar(i+1):'')+'"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14 4h6v6M20 4l-9 9M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/></svg></a>').join(''):
    editable&&(role==='school'||role==='admin')?'<button class="plan-board-evidence-icon" type="button" data-board-evidence="'+esc(owner)+'" title="إضافة شاهد" aria-label="إضافة شاهد">+</button>':'—';
}



const planBoardColumns = [
  ['الترميز','code',10], ['المؤشر','indicator',25], ['نسبة التحقق','rate',9],
  ['المنفذ','owner',12], ['إجراءات التحسين','action',26],
  ['حالة التنفيذ','status',10], ['الشاهد','icon',8],
];
const planEditorColumns = planOperationsColumns.map(([key,title,width])=>{
  const kinds={ordinal:'ordinal',code:'code',score:'rate',indicator:'indicator',targetSkill:'text',proposals:'text',action:'action',
    execution:'execution',status:'status',evidence:'control',notes:'control'};
  return [title,kinds[key],width];
});
function planOperationsPendingBody(items,termStarts,opened=null) {
  return '<tbody>'+items.map(({domain,row,indicator,action},index)=>{
    const status=planBoardStatus(action.status),score=p2Score(indicator.score);
    const key=planOperationsKey(domain,row)+':'+(action.id||index);
    const expanded=opened?.has(key);
    const actionText=esc(action.text||'—').replace(/\n/g,'<br>');
    const owner=opened?esc(p2ExecutorStored(action).join('، ')||'—'):
     planOperationsExecution(action,termStarts,{domain,row,indicator});
    const details=opened?'<button type="button" data-program="'+esc(key)+'" data-program-index="'+index+'" aria-expanded="'+!!expanded+'">التفاصيل</button>':
     planOperationsEvidenceContent(planOperationsEvidence(domain,row,action));
    return '<tr data-board-status="'+status+'"><td><bdi>'+esc(indicator.code||'—')+'</bdi></td>'+
     '<td>'+esc(indicator.indicator||'—')+'</td><td>'+(score===null?'—':esc(score)+'٪')+'</td><td>'+owner+'</td>'+
     '<td class="plan-ops-pending-action">'+actionText+details+'</td>'+
     '<td><span class="plan-board-status-text">'+planBoardStatuses[status][1]+'</span></td><td>'+planBoardEvidence(domain,row,action,!!opened)+'</td></tr>'+
     (opened?'<tr data-program-detail-row'+(expanded?'':' hidden')+'><td colspan="7" data-program-detail></td></tr>':'');
  }).join('')+'</tbody>';
}

function planOperationsPrintPending(items, termStarts) {
  const title = 'لوحة متابعة خطة التحسين';
  const pages = Object.entries(p2DomainNames).map(([domain, name]) => {
    const rows = planBoardOrder(items.filter(item => item.domain === domain));
    if (!rows.length) return '';
    const year = school.basic?.academicYear || school.improvementTemplates?.[domain]?.year || '—';
    return '<section class="domain-print-section p2-plan-followup-print">' +
      p2PrintHeader(title, 'المجال: ' + esc(name) + ' · العام الدراسي: ' + esc(year)) +
      '<div class="p2-plan-matrix-wrap"><table class="report-content-table p2-plan-matrix p2-plan-operations-matrix plan-board-table"'+p2SmartTableAttrs(planBoardColumns)+'>' +
      p2SmartTableHead(planBoardColumns) + planOperationsPendingBody(rows, termStarts) +
      '</table></div></section>';
  }).join('');
  return p2ShowPrint(pages, false, { paper: 'A4', title, independent: true, identityKey:'followup' });
}

function p2BindPlanOperations() {
  const form = $('#improvementTemplateForm');
  const home = $('#p2HomeFollowup');
  const current = home ? '' : improvementTemplateKind;
  if (!home && (!form || !improvementDomains[current])) return;
  const state = planOperationsState();
  const filters = { domain: current };
  const host = document.createElement('section');
  host.className = 'panel plan-ops-board';
  host.dir = 'rtl';
  const selectFilter = (key, label, options) =>
    '<label>' + label + '<select data-plan-filter="' + key + '">' + planOperationsOptions(options, filters[key]) + '</select></label>';
  host.innerHTML = '<div class="plan-ops-heading"><div><h2>لوحة متابعة خطة التحسين</h2>' +
    '</div>' +
    '<div class="plan-board-print"><button type="button" data-plan-print="all-programs">طباعة كل البرامج</button><button type="button" data-plan-print="pending">طباعة نتائج التصفية</button></div></div>' +
    '<div class="plan-ops-filters">' +
    '<label>الترميز<input data-plan-filter="code" type="search" placeholder="رمز المؤشر"></label>'+
    selectFilter('level', 'مستوى الأداء', [['', 'الكل'], ['excellence', 'التميز'], ['progress', 'التقدم'],
      ['launch', 'الانطلاق'], ['preparation', 'التهيئة']]) +
    selectFilter('week','الأسبوع',[['','الكل'],...p2Weeks.map(week=>[String(week),p2Ar(week)])])+
    '<label>المنفذون<input data-plan-filter="owner" type="search" placeholder="اسم المسؤول"></label>' +
    selectFilter('period', 'الفترة التدريسية', [['', 'الكل'], ...planOperationsPeriods.map(period => [period, p2PeriodOptionLabel(period)])]) +
    '<label>الإجراء<input data-plan-filter="query" type="search" placeholder="ابحث في الإجراءات"></label>'+
    selectFilter('boardStatus', 'حالة التنفيذ', [['', 'الكل'], ...Object.entries(planBoardStatuses).map(([key,[,label]])=>[key,label])]) +
    '<label class="plan-board-hide"><input type="checkbox" data-plan-filter="hideDone"> إخفاء البرامج المنفذة</label></div>' +
    '<section class="plan-board-summary"><h3>إحصائيات تنفيذ برامج خطة التحسين</h3><div class="plan-board-totals" data-pending-total aria-live="polite"></div></section><div class="plan-pending-domains" data-plan-pending></div>' +

    '<details class="plan-ops-records"><summary>تحرير سجلات الإجراءات والشواهد</summary>' +
    '<div class="plan-ops-print-actions"><button type="button" data-plan-print="full">التقرير التشغيلي</button>' +
    '<button type="button" data-plan-print="compact">نسخة الاجتماعات</button></div>' +
    '<div class="plan-ops-stats" data-plan-stats aria-live="polite"></div>' +
    '<details class="plan-ops-calendar"><summary>تواريخ بداية الفترات لحساب التأخر</summary>' +
    '<p>يُحتسب التأخر من تاريخ الاستحقاق، أو من نهاية الأسبوع المحسوب من بداية الفترة. أدخل تاريخًا صريحًا عند وجود إجازات أو تغيّر في الجدول.</p><div>' +
    planOperationsTermPeriods.map(period => '<label>بداية الفترة ' + period + '<input type="date" data-plan-term="' + period +
      '" value="' + esc(state.termStarts[period] || '') + '"></label>').join('') + '</div></details>' +
    '<div class="plan-ops-scroll" tabindex="0" aria-label="جدول إجراءات خطة التحسين"><table class="plan-ops-grid p2-plan-matrix" data-plan-editor'+p2SmartTableAttrs(planEditorColumns)+'>' +
    p2SmartTableHead(planEditorColumns) + '</table></div><p data-plan-empty hidden>لا توجد إجراءات أو مؤشرات تطابق الفلاتر.</p></details>';
  if(home){
    host.querySelector(".plan-ops-records").remove();
    home.replaceWith(host);
  }else form.before(host);
  const table = host.querySelector('[data-plan-editor]');
  const pendingTable = host.querySelector('[data-plan-pending]');
  let visibleRecords = new Map();
  const limits=new Map();
  let detailRows=new Map();
  const normalize=value=>p2Digits(value).normalize('NFKC').replace(/[ً-ٰٟـ]/g,'').replace(/[أإآ]/g,'ا').toLowerCase();
  const includes=(value,query)=>normalize(value).includes(normalize(query));

  function entries(filter) {
    const domains = filter.domain ? [filter.domain] : Object.keys(p2DomainNames);
    return domains.flatMap(domain => planOperationsEntries(domain,
      domain === current ? collectTemplate() : { rows: p2Rows(domain) }, filter));
  }

  function pendingRows(applyFilters=true,source) {
    const scope={domain:current};
    const rows=source||planOperationsPendingRows(entries(scope),p2State().manualPrograms||[],scope,state,true);
    if(!applyFilters)return rows;
    return rows.filter(({indicator,action})=>{
      const status=planBoardStatus(action.status);
      return (!filters.boardStatus||status===filters.boardStatus)&&
       (!filters.hideDone||status!=='done')&&
       (!filters.level||(p2Score(indicator.score)!==null&&schoolPerformanceLevel(indicator.score)?.key===filters.level))&&
       (!filters.period||action.schedule?.period===filters.period)&&
       (!filters.week||String(action.schedule?.week)===filters.week)&&
       (!filters.code||includes(indicator.code,filters.code))&&
       (!filters.owner||includes(p2ExecutorStored(action).join('، '),filters.owner))&&
       (!filters.query||includes(action.text,filters.query));
    });
  }

  function renderPrograms(section) {
    const domain=section.dataset.domain;
    const rows=detailRows.get(domain)||[];
    const target=section.querySelector('[data-domain-programs]');
    const opened=new Set([...target.querySelectorAll('[data-program][aria-expanded="true"]')].map(item=>item.dataset.program));
    const limit=limits.get(domain)||5;
    target.innerHTML=(rows.length?'<div class="plan-ops-scroll" tabindex="0"><table class="plan-ops-grid plan-board-table"'+p2SmartTableAttrs(planBoardColumns)+'>'+
      p2SmartTableHead(planBoardColumns)+planOperationsPendingBody(rows.slice(0,limit),state.termStarts,opened)+'</table></div>':
      '<p>'+ (section.dataset.empty==='true'?'لا توجد برامج مضافة':'لا توجد برامج تطابق التصفية.') +'</p>')+
      (rows.length>limit?'<button type="button" data-pending-more>عرض المزيد ('+p2Ar(rows.length-limit)+')</button>':'');
    for(const button of target.querySelectorAll('[data-program][aria-expanded="true"]'))renderProgramDetail(button);
  }

  function renderProgramDetail(button){
    const section=button.closest('[data-domain]');
    const item=detailRows.get(section.dataset.domain)?.[Number(button.dataset.programIndex)];
    if(!item)return;
    const {domain,row,indicator,action}=item;
    const target=button.closest('tr').nextElementSibling.firstElementChild;
    target.innerHTML='<div class="plan-board-program-detail"><p><strong>الإجراء</strong><br>'+esc(action.text).replace(/\n/g,'<br>')+'</p>'+
     (indicator.indicator?'<p><strong>المؤشر</strong><br>'+esc(indicator.indicator)+'</p>':'')+
     '<p><strong>المسؤولون وموعد التنفيذ</strong><br>'+planOperationsExecution(action,state.termStarts,{domain,row,indicator})+'</p>'+
     (action.notes?'<p><strong>الملاحظات</strong><br>'+esc(action.notes).replace(/\n/g,'<br>')+'</p>':'')+
     planOperationsEvidenceContent(planOperationsEvidence(domain,row,action))+'</div>';
    p2BindFiles(target);
  }


  function updatePending() {
    const all=pendingRows(false);
    const items=pendingRows(true,all);
    const countByStatus=rows=>{
      const counts={remaining:0,running:0,done:0};
      for(const {action} of rows)counts[planBoardStatus(action.status)]++;
      return ['done','running','remaining'].map(status=>planBoardBadge(status,counts[status])).join('');
    };
    detailRows=new Map();
    const domains=Object.entries(p2DomainNames).filter(([domain])=>!current||current===domain);
    if (current) pendingTable.classList.add('plan-board-single-domain');
    if (!pendingTable.children.length) pendingTable.innerHTML=domains.map(([domain,name])=>
      '<details data-domain="'+domain+'" style="--board-accent:'+domainThemes[domain].color+';--board-tint:'+domainThemes[domain].tint+'">'+
      '<summary><span class="plan-board-domain-heading"><strong>'+esc(name)+'</strong><span data-domain-count></span></span>'+
      '<span class="plan-board-domain-totals"></span>'+
      '<span class="plan-board-domain-toggle"><span>عرض التفاصيل</span><span>إخفاء التفاصيل</span></span></summary>'+
      '<div data-domain-programs></div></details>').join('');
    for (const section of pendingTable.children) {
      const domain=section.dataset.domain;
      const total=all.filter(item=>item.domain===domain);
      detailRows.set(domain,planBoardOrder(items.filter(item=>item.domain===domain)));
      section.dataset.empty=String(!total.length);
      const percent=total.length ? Math.round(100*total.filter(item=>planBoardStatus(item.action.status)==='done').length/total.length) : 0;
      section.querySelector('[data-domain-count]').textContent=p2Ar(total.length)+' برنامجًا';
      section.querySelector('.plan-board-domain-totals').innerHTML=total.length ?
        countByStatus(total)+'<span class="plan-board-domain-progress"><progress max="100" value="'+percent+
        '" aria-label="نسبة تنفيذ البرامج"></progress><b dir="ltr">'+p2Ar(percent)+'٪</b></span>' :
        '<span>لا توجد برامج مضافة</span>';
      if (section.open) renderPrograms(section);
    }
    const overdue=items.filter(({action})=>planOperationsOverdue(action,state.termStarts,planOperationsToday())).length;
    const done=all.filter(({action})=>planBoardStatus(action.status)==='done').length;
    const metric=(label,value,icon,completion=false)=>'<span class="plan-board-badge'+(completion?' plan-board-badge--completion':'')+'"><i aria-hidden="true">'+icon+'</i><span>'+label+'</span><b dir="ltr">'+value+'</b>'+(completion?'<span class="plan-board-progress" role="progressbar" aria-label="نسبة الإنجاز" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+(all.length?Math.round(100*done/all.length):0)+'"><span style="width:'+(all.length?Math.round(100*done/all.length):0)+'%"></span></span>':'')+'</span>';
    host.querySelector('[data-pending-total]').innerHTML=metric('إجمالي البرامج',p2Ar(all.length),'▦')+countByStatus(all)+
      metric('نسبة الإنجاز',all.length?p2Ar(Math.round(100*done/all.length))+'٪':'—','◕',true)+
      (overdue?'<span class="plan-board-overdue"><b dir="ltr">'+p2Ar(overdue)+'</b> متأخر</span>':'');
    host.querySelector('[data-plan-print="pending"]').disabled=!items.length;
    host.querySelector('[data-plan-print="all-programs"]').disabled=!all.length;
  }

  function updateSummary() {
    updatePending();
    const today = planOperationsToday();
    const stats = planOperationsStats(entries(filters), state.termStarts, today);
    const values = [['المؤشرات', p2Ar(stats.indicators)], ['الإجراءات', p2Ar(stats.total)],
      ['التنفيذ المكتمل', stats.rate === null ? '—' : p2Ar(stats.rate) + '٪'],
      ['إجراءات متأخرة', p2Ar(stats.overdue)], ['شواهد ناقصة', p2Ar(stats.missing)]];
    host.querySelector('[data-plan-stats]').innerHTML = values.map(([label, value]) =>
      '<div><span>' + label + '</span><strong>' + value + '</strong></div>').join('');
    for (const tr of table.querySelectorAll('[data-plan-action]')) {
      const record = visibleRecords.get(tr.closest('[data-plan-record]').dataset.planRecord);
      const action = record && planOperationsActions(record.domain, record.row).find(item => item.id === tr.dataset.planAction);
      if (!action) continue;
      const proof = planOperationsEvidence(record.domain, record.row, action);
      tr.dataset.planTone = planOperationsTone(action, proof);
      const status = tr.querySelector('[data-plan-status-badge]');
      const statusHTML = planOperationsStatusBadge(action.status);
      if (status.innerHTML !== statusHTML) status.innerHTML = statusHTML;
      tr.querySelector('[data-plan-overdue]').textContent =
        planOperationsOverdue(action, state.termStarts, today) ? 'متأخر' : '';
      const evidenceLabel = tr.querySelector('[data-plan-evidence-label]');
      evidenceLabel.textContent = proof.label;
      evidenceLabel.hidden = !proof.label;
      const execution = tr.querySelector('[data-plan-execution]');
      const executionHTML = planOperationsExecution(action, state.termStarts,{section:'plan',domain:record.domain,row:record.row,indicator:record.indicator});
      if (execution.innerHTML !== executionHTML) execution.innerHTML = executionHTML;
      const links = tr.querySelector('[data-plan-evidence-links]');
      const html = planOperationsEvidenceContent(proof);
      if (links.innerHTML !== html) links.innerHTML = html;
    }
  }

  function renderRows() {
    if(home){updatePending();return}
    const shown = entries(filters);
    visibleRecords = new Map(shown.map(item => [planOperationsKey(item.domain, item.row), item]));
    for (const body of Array.from(table.tBodies)) body.remove();
    table.insertAdjacentHTML('beforeend', planOperationsEditorRows(shown));
    p2BindFiles(table);
    host.querySelector('[data-plan-empty]').hidden = shown.length > 0;
    updateSummary();
  }

  function storeRecord(key, patch, editing = false) {
    if(patch.actions)patch={...patch,actions:patch.actions.map(action=>{
      if(!action.rowOwnerFallback)return action;
      const {rowOwnerFallback,owner,owners,ownerOther,...saved}=action;
      return saved;
    })};
    state.records[key] = { ...state.records[key], ...patch };
    if (editing) p2QueueSave();
    else flushDraft();
  }

  function updateField(event) {
    const control = event.target;
    const editing = event.type === 'input';
    const ownerEditor=control.closest('[data-executor-editor]');
    if(ownerEditor&&(control.matches('[data-owner-role],[data-owner-other-toggle],[data-owner-other]'))){
      if(control.matches('[data-owner-other-toggle]'))ownerEditor.querySelector('[data-owner-other]').hidden=!control.checked;
      ownerEditor.dataset.ownerTouched='true';
      const key=control.closest('[data-plan-record]')?.dataset.planRecord,record=visibleRecords.get(key);
      const id=control.closest('[data-plan-action]')?.dataset.planAction;
      if(!record||!id)return;
      const value=p2ExecutorRead(ownerEditor);
      const actions=planOperationsActions(record.domain,record.row).map(item=>item.id===id?{...item,...value,ownerSelectionExplicit:true,rowOwnerFallback:false}:item);
      storeRecord(key,{actions},editing);
      if(!editing)updateSummary();
      return;
    }
    if (editing && !control.matches('[data-plan-filter][type=search]') && !control.matches('textarea[data-plan-field],input[data-plan-field]:not([type=checkbox])')) return;
    if (control.matches('[data-plan-filter]')) {
      limits.clear();
      pendingTable.querySelectorAll('[data-program][aria-expanded="true"]').forEach(button=>button.setAttribute('aria-expanded','false'));
      filters[control.dataset.planFilter] = control.type==='checkbox'?control.checked:control.value.trim();
      if(control.dataset.planFilter==='period'){const week=host.querySelector('[data-plan-filter="week"]'),weekLabel=week?.closest('label');if(filters.period===p2AnnualPeriod)filters.week='';if(weekLabel)weekLabel.hidden=filters.period===p2AnnualPeriod}
      renderRows();
      return;
    }
    if (control.matches('[data-plan-font]') && typeof reportSetSchoolFontDefault === 'function') {
      const settings = reportSettings().print;
      reportSetSchoolFontDefault({ ...settings, fontSize: Number(control.value) });
      return;
    }
    if (control.matches('[data-plan-term]')) {
      state.termStarts[control.dataset.planTerm] = control.value;
      flushDraft();
      persist();
      updateSummary();
      return;
    }
    const key = control.closest('[data-plan-record]')?.dataset.planRecord;
    const record = visibleRecords.get(key);
    const field = control.dataset.planField;
    if (!record || !field) return;
    if (!control.checkValidity() || (control.type === 'url' && control.value && !planOperationsLink(control.value))) {
      if (editing) return;
      control.reportValidity();
      toast('راجع القيمة المدخلة. روابط الشواهد تبدأ بـ https أو http.');
      return;
    }
    const value = control.type === 'checkbox' ? control.checked : control.value;
    if (field === 'targetSkill') {
      storeRecord(key, { targetSkill: value }, editing);
      if (!editing) updateSummary();
      return;
    }
    const impactBox = control.closest('[data-plan-impact]');
    if (impactBox) {
      const impact = { ...state.records[key]?.impact, [field]: value };
      storeRecord(key, { impact }, editing);
      impactBox.querySelector('[data-plan-difference]').innerHTML = planOperationsImpactText(record.row, impact);
      return;
    }
    const id = control.closest('[data-plan-action]')?.dataset.planAction;
    const actions = planOperationsActions(record.domain, record.row).map(item => {
      if (item.id !== id) return item;
      if (field === 'period' || field === 'week') {
        const schedule={ ...item.schedule, mode: 'week', [field]: value };
        if(field==='period'){const weekField=control.closest('[data-plan-action]')?.querySelector('[data-plan-week-field]');if(value===p2AnnualPeriod){schedule.week='';if(weekField){weekField.hidden=true;const weekSelect=weekField.querySelector('select');if(weekSelect)weekSelect.value=''}}else if(weekField)weekField.hidden=false}
        return { ...item, schedule, scheduleExplicit:true, legacyDate:'' };
      }
      const updated={ ...item, [field]: value };
      const editor=control.closest('[data-plan-action]')?.querySelector('[data-executor-editor]');
      if(field==='text'&&editor&&editor.dataset.ownerExplicit!=='true'){
        p2ExecutorSetSuggested(editor,{section:'plan',domain:record.domain,row:record.row,indicator:record.indicator,action:updated});
      }
      return updated;
    });
    storeRecord(key, { actions }, editing);
    if (editing) {
      if (field === 'link' || field === 'legacyEvidence') updatePending();
      return;
    }
    if ((field === 'status' && filters.status) || (field === 'owner' && filters.owner) ||
        (field === 'period' && filters.period)) renderRows();
    else updateSummary();
  }

  host.addEventListener('input', updateField);
  host.addEventListener('change', updateField);
  pendingTable.addEventListener('toggle',event=>{
    const detail=event.target;
    if(detail.matches('[data-domain]')){
      if(detail.open)renderPrograms(detail);
      else detail.querySelector('[data-domain-programs]').replaceChildren();

    }
  },true);
  host.addEventListener('click', async event => {
    const evidenceButton=event.target.closest('[data-board-evidence]');
    if(evidenceButton){
      if(!['admin','school'].includes(window.basmahCloud?.role()))return;
      flushDraft();
      const dialog=document.createElement('dialog');
      dialog.className='p2-dialog';
      dialog.innerHTML=p2FileArea(evidenceButton.dataset.boardEvidence)+'<form method="dialog"><button>إغلاق</button></form>';
      document.body.append(dialog);
      p2BindFiles(dialog);
      dialog.onclose=async()=>{
        dialog.remove();
        updatePending();
        try{await save()}catch(error){toast(error.message)}
      };
      p2OpenWorkPage(dialog);
      return;
    }

    const program=event.target.closest('[data-program]');
    if(program&&pendingTable.contains(program)){
      const open=program.getAttribute('aria-expanded')!=='true';
      program.setAttribute('aria-expanded',String(open));
      const row=program.closest('tr').nextElementSibling;
      row.hidden=!open;
      if(open)renderProgramDetail(program);
      else row.firstElementChild.replaceChildren();
      return;
    }
    const more=event.target.closest('[data-pending-more]');
    if(more){
      const section=more.closest('[data-domain]');
      limits.set(section.dataset.domain,(limits.get(section.dataset.domain)||5)+5);
      renderPrograms(section);
      (section.querySelector('[data-pending-more]')||section.querySelector('summary')).focus({preventScroll:true});
      return;
    }
    const suggest = event.target.closest('[data-plan-suggest]');
    if (suggest) {
      const key = suggest.closest('[data-plan-record]').dataset.planRecord;
      const { domain, indicator } = visibleRecords.get(key);
      const schoolId = school.id;
      const scope=p2AnalysisScope();
      const cloud=window.basmahCloud;
      const options=planProposalOptions(domain,indicator);
      const fingerprint=p2AnalysisFingerprint([indicator.code,indicator.indicator,indicator.score,indicator.target,options.authority]);
      const active=()=>host.isConnected&&school.id===schoolId&&p2AnalysisScope().key===scope.key;
      const hybrid=scope.key?{
        fingerprint,
        saved:state.programSuggestions?.[scope.key]?.[key],
        config:cloud?()=>cloud.api(p2PerformanceAiPath('proposals',schoolId)):null,
        generate:async()=>{
          if(!active())throw Error('أعد فتح المؤشر في سجل المدرسة الحالية.');
          flushDraft();
          await cloud.saveNow();
          if(!active())throw Error('أُغلق سجل المدرسة قبل إرسال الطلب.');
          return cloud.api(p2PerformanceAiPath('proposals',schoolId),{method:'POST',body:JSON.stringify({domain,rowId:indicator.id})});
        },
        save:async patch=>{
          if(!active())throw Error('أعد فتح المؤشر في سجل المدرسة الحالية.');
          const years=state.programSuggestions||={};
          const entries=years[scope.key]||={};
          entries[key]={...entries[key],...patch};
          flushDraft();
          if(cloud)await cloud.saveNow();
        },
      }:null;
      planProposalDialog(indicator.indicator, options, values => {
        if (!host.isConnected || school.id !== schoolId) return null;
        const rows = domain === current ? collectTemplate().rows : p2Rows(domain);
        const currentRow = rows.find(row => row.id === indicator.id);
        if (!currentRow) return null;
        const existing = planOperationsActions(domain, currentRow);
        const linked = rows.filter(row => row.linkedIndicatorId === currentRow.id)
          .flatMap(row => planOperationsActions(domain, row));
        const added = planProposalNewActions(values, [...existing, ...linked]);
        if (added.length) {
          storeRecord(key, { actions: [...existing, ...added] });
          renderRows();
        }
        return added.length;
      },hybrid);
      return;
    }
    const add = event.target.closest('[data-plan-add]');
    if (add) {
      const key = add.closest('[data-plan-record]').dataset.planRecord;
      const { domain, row } = visibleRecords.get(key);
      const id = crypto.randomUUID();
      storeRecord(key, { actions: [...planOperationsActions(domain, row), {
        id, text: '', schedule: { period: filters.period || '' },
        status: filters.status === 'unset' ? '' : filters.status || '',
      }] });
      renderRows();
      table.querySelector('[data-plan-action="' + id + '"] textarea')?.focus();
      return;
    }
    const print = event.target.closest('[data-plan-print]');
    if (print) {
      try {
        if (['pending','all-programs'].includes(print.dataset.planPrint)) {
          await planOperationsPrintPending(pendingRows(print.dataset.planPrint==='pending'), state.termStarts);
          return;
        }
        flushDraft();
        const domains = filters.domain ? [filters.domain] : Object.keys(p2DomainNames);
        const options = { compact: print.dataset.planPrint === 'compact', filters };
        await p2ShowPrint(domains.map(domain => p2GenericPrint(domain, options)).join(''), false);
      } catch (error) {
        toast(error.message);
      }
    }
  });

  if(home){renderRows();return}
  form.addEventListener('change', renderRows);
  form.addEventListener('input',event=>{if(event.target.matches('[data-template-cell="actions"]'))updatePending()});
  form.addEventListener('click', event => {
    if (event.target.closest('button')) queueMicrotask(renderRows);
  });
  const filesObserver = new MutationObserver(changes => {
    if (changes.some(change => change.target.closest?.('[data-file-list]'))) updateSummary();
  });
  filesObserver.observe(table, { childList: true, subtree: true });
  filesObserver.observe(form, { childList: true, subtree: true });
  renderRows();
}
