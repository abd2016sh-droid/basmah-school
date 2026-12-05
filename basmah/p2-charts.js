function p2ChartSelector(key,current='bars'){return '<label class="p2-chart-choice">شكل الرسم<select data-chart-style="'+key+'">'+[['bars','أعمدة'],['horizontal','أشرطة أفقية'],['donut','دوائر / حلقات']].map(([v,l])=>'<option value="'+v+'" '+(v===current?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'}
function p2Chart(items,style='bars',title='رسم الدرجات'){const valid=items.map(item=>({...item,n:p2Score(item.value)}));if(style==='donut')return '<div class="p2-donuts" role="group" aria-label="'+esc(title)+'">'+valid.map(item=>{const n=item.n??0,c=p2Color(item.value),dash=n*2.63894;return '<figure><svg viewBox="0 0 130 130" role="img" aria-label="'+esc(item.label)+' '+(item.n===null?'لم تدخل درجة':n+' بالمئة')+'"><circle cx="65" cy="65" r="42" fill="none" stroke="#e8eeea" stroke-width="13"/><circle cx="65" cy="65" r="42" fill="none" stroke="'+c+'" stroke-width="13" stroke-dasharray="'+dash+' 264" transform="rotate(-90 65 65)"/><text x="65" y="70" text-anchor="middle" fill="#203d35" font-size="22" font-weight="800">'+(item.n===null?'—':esc(n)+'٪')+'</text></svg><figcaption>'+esc(item.label)+'</figcaption>'+performanceBadge(item.value)+'</figure>'}).join('')+'</div>';if(style==='horizontal')return '<div class="p2-horizontal-chart" role="img" aria-label="'+esc(title)+'">'+valid.map(item=>'<div class="p2-h-row"><b>'+esc(item.label)+'</b><div class="p2-h-track"><span style="width:'+(item.n??0)+'%;background:'+p2Color(item.value)+'"></span></div><strong>'+(item.n===null?'—':esc(item.n)+'٪')+'</strong>'+performanceBadge(item.value)+'</div>').join('')+'</div>';const w=Math.max(500,valid.length*120),h=270,gap=(w-50)/Math.max(1,valid.length);return '<div class="p2-svg-chart"><svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(title)+'">'+[0,25,50,75,100].map(n=>'<line x1="32" y1="'+(215-n*1.7)+'" x2="'+(w-8)+'" y2="'+(215-n*1.7)+'" stroke="#d9e2dc" stroke-dasharray="4 4"/><text x="24" y="'+(220-n*1.7)+'" text-anchor="end" font-size="11" fill="#75857b">'+n+'</text>').join('')+valid.map((item,i)=>{const x=45+i*gap+gap*.15,width=gap*.58,y=215-(item.n??0)*1.7;return '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+((item.n??0)*1.7)+'" rx="4" fill="'+p2Color(item.value)+'"/><text x="'+(x+width/2)+'" y="'+(y-8)+'" text-anchor="middle" font-size="14" font-weight="800" fill="#29463a">'+(item.n===null?'—':esc(item.n)+'٪')+'</text><text x="'+(x+width/2)+'" y="239" text-anchor="middle" font-size="12" fill="#4f655a">'+esc(item.label.length>22?item.label.slice(0,22):item.label)+'</text>'}).join('')+'</svg><div class="p2-chart-legend">'+valid.map(item=>'<span>'+esc(item.label)+' '+performanceBadge(item.value)+'</span>').join('')+'</div></div>'}
function p2PerformanceCard(value,title=''){const n=p2Score(value),level=schoolPerformanceLevel(value),color=n===null?'#a7b3ac':p2Color(value),progress=n===null?0:n;return '<article class="p2-performance-card '+(n===null?'is-unmeasured':'')+'" style="--performance-color:'+color+'"><h3>'+esc(title)+'</h3><div class="p2-performance-ring" style="--performance-progress:'+progress+'%" role="img" aria-label="'+esc(title)+' '+(n===null?'لم يُقَس بعد':esc(p2Ar(n))+' بالمئة')+'"><div class="p2-performance-ring-center">'+(n===null?'<span class="p2-unmeasured">—</span>':'<strong>'+esc(p2Ar(n))+'<small>٪</small></strong>')+'</div></div><div class="p2-performance-level '+(n===null?'is-unmeasured':'')+'">'+(level?.label||'لم يُقَس بعد')+'</div></article>'}
function p2Gauge(value){return '<div class="p2-gauge">'+p2PerformanceCard(value,'')+'</div>'}
function p2Grade(key,title,value='',attrs=''){return '<label class="p2-grade"><span>'+esc(title)+'</span><input type="number" min="0" max="100" step="any" inputmode="decimal" data-p2-grade="'+key+'" '+attrs+' value="'+esc(value??'')+'" placeholder="أدخل الدرجة من ١٠٠"><output>'+performanceBadge(value)+'</output></label>'}
function p2SchoolSummary(){return '<div class="p2-school-summary">'+(school.basic?.logoUrl?'<img src="'+esc(school.basic.logoUrl)+'" alt="شعار المدرسة">':'')+'<div><h2>'+esc(school.name)+'</h2><p>الرقم الوزاري: '+esc(school.basic?.ministry||'—')+' · المرحلة: '+esc(school.basic?.stage||'—')+' · العام الدراسي: '+esc(school.basic?.academicYear||'—')+'</p><p>مدير المدرسة: '+esc(school.basic?.principal||'—')+' · الطلاب: '+esc(school.basic?.totalStudents||'—')+' · المعلمون: '+esc(school.basic?.totalTeachers||'—')+' · الفصول: '+esc(school.basic?.totalClasses||'—')+'</p></div></div>'}
function p2PerformancePage(){const state=p2State(),type=state.activePerformanceType||'external',v=state.performance[type],style=state.chartSettings.overall||'bars';return pageHeader('٤. الأداء العام','درجات يدوية للتقويم الخارجي والذاتي وفق المجالات والمعايير في النموذج المرجعي.')+p2SchoolSummary()+'<form id="p2PerformanceForm" class="p2-custom-form"><section class="panel"><div class="p2-section-tools"><label>نوع التقويم<select id="p2PerformanceType"><option value="external" '+(type==='external'?'selected':'')+'>التقويم الخارجي</option><option value="self" '+(type==='self'?'selected':'')+'>التقويم الذاتي</option></select></label><label>تاريخ التقويم<input type="date" id="p2PerformanceDate" value="'+esc(v.date||'')+'"></label>'+p2ChartSelector('overall',style)+'</div><div class="p2-overall-score">'+p2Grade('overall','النتيجة الإجمالية',v.overall)+'<div id="p2OverallGauge">'+p2Gauge(v.overall)+'</div></div><p class="small">النتيجة الإجمالية والمجالات تدخل يدويًا. لا تُحسب أوزان رسمية أو متوسطات تلقائية.</p><h2>أداء المدرسة وفق المجالات</h2><div class="p2-grades-grid">'+Object.entries(p2DomainNames).map(([key,title])=>p2Grade('domain:'+key,title,v.domains[key])).join('')+'</div><div id="p2OverallDomainsChart">'+p2Chart(Object.entries(p2DomainNames).map(([key,label])=>({label,value:v.domains[key]})),style)+'</div></section><h2>أداء المدرسة وفق المعايير</h2><div class="p2-criteria-panels">'+Object.entries(p2Criteria).map(([domain,items])=>'<section class="panel" style="border-top:4px solid '+domainThemes[domain].color+'"><h2>'+p2DomainNames[domain]+'</h2><div class="p2-grades-grid">'+items.map(([key,label])=>p2Grade('criterion:'+key,label,v.criteria[key])).join('')+'</div><div data-criteria-chart="'+domain+'">'+p2Chart(items.map(([key,label])=>({label,value:v.criteria[key]})),style)+'</div></section>').join('')+'</div><section class="panel"><label class="field"><span>ملاحظات قراءة النتائج وأولويات التحسين</span><textarea id="p2PerformanceNotes">'+esc(v.notes||'')+'</textarea></label></section>'+p2AnalysisPanel()+p2SavePrintButtons()+'</form><section id="templatePrintable" class="template-document" hidden></section>'}
function p2StakeholdersPage(){const state=p2State(),style=state.chartSettings.stakeholders||'horizontal';return pageHeader('٥. آراء أصحاب المصلحة','إدخال يدوي لاستبانات المتعلم وولي الأمر والمعلم مع المحافظة على المجالات الأربعة في كل استبانة.')+'<form id="p2StakeholdersForm" class="p2-custom-form"><div class="panel">'+p2ChartSelector('stakeholders',style)+'</div>'+[['learner','استبانة المتعلم'],['parent','استبانة ولي الأمر'],['teacher','استبانة المعلم']].map(([group,title])=>'<section class="panel p2-stakeholder-group"><h2>'+title+'</h2><div class="p2-grades-grid">'+Object.entries(p2DomainNames).map(([key,label])=>p2Grade(group+':'+key,label,state.stakeholders[group]?.[key])).join('')+'</div><div data-stakeholder-chart="'+group+'">'+p2Chart(Object.entries(p2DomainNames).map(([key,label])=>({label,value:state.stakeholders[group]?.[key]})),style,title)+'</div></section>').join('')+p2SavePrintButtons()+'</form><section id="templatePrintable" class="template-document" hidden></section>'}
function p2CollectPerformance(){const state=p2State(),v=state.performance[state.activePerformanceType||'external'];$('#p2PerformanceForm').querySelectorAll('[data-p2-grade]').forEach(el=>{const [type,key]=el.dataset.p2Grade.split(':');if(type==='overall')v.overall=el.value;else if(type==='domain')v.domains[key]=el.value;else v.criteria[key]=el.value});v.date=$('#p2PerformanceDate').value;v.notes=$('#p2PerformanceNotes')?.value||'';state.chartSettings.overall=$('[data-chart-style="overall"]').value;school.basic||={};school.basic[state.activePerformanceType==='self'?'selfEvaluationScore':'externalEvaluationScore']=v.overall}
function p2RefreshPerformance(){p2CollectPerformance();const state=p2State(),v=state.performance[state.activePerformanceType||'external'],style=state.chartSettings.overall;$('#p2OverallGauge').innerHTML=p2Gauge(v.overall);$('#p2OverallDomainsChart').innerHTML=p2Chart(Object.entries(p2DomainNames).map(([key,label])=>({label,value:v.domains[key]})),style);for(const [domain,items]of Object.entries(p2Criteria))$('[data-criteria-chart="'+domain+'"]').innerHTML=p2Chart(items.map(([key,label])=>({label,value:v.criteria[key]})),style)}
function p2CollectStakeholders(){const state=p2State();$('#p2StakeholdersForm').querySelectorAll('[data-p2-grade]').forEach(el=>{const [group,key]=el.dataset.p2Grade.split(':');state.stakeholders[group]||={};state.stakeholders[group][key]=el.value});state.chartSettings.stakeholders=$('[data-chart-style="stakeholders"]').value}
function p2RefreshStakeholders(){p2CollectStakeholders();const state=p2State();for(const group of ['learner','parent','teacher'])$('[data-stakeholder-chart="'+group+'"]').innerHTML=p2Chart(Object.entries(p2DomainNames).map(([key,label])=>({label,value:state.stakeholders[group][key]})),state.chartSettings.stakeholders)}

const p2AnalysisTitle='التحليل التربوي للأداء المدرسي وأولويات التحسين';
const p2AnalysisSourceLabel=record=>record.source==='local'?'تحليل مجاني مبني على قواعد تربوية':'تحليل متقدم بالذكاء الاصطناعي';
const p2AnalysisLabels={
  summary:'الملخص التنفيذي', interpretation:'دلالات المؤشرات والنتائج', strengths:'نقاط القوة',
  gaps:'فجوات الأداء وفرص التحسين', priorities:'أولويات التحسين', interventions:'التدخلات التربوية وقياس الأثر', conclusion:'الخلاصة والتوصيات النهائية'
};
function p2AnalysisScope(current=school){
  const year=String(current.basic?.academicYear||'').trim();
  const ministry=String(current.basic?.ministry||current.code||'').trim();
  return {year,ministry, schoolId:current.id,key:year&&ministry?JSON.stringify([current.id,ministry,year]):null};
}
function p2AnalysisSlot(scope){
  return scope.key?p2State().performanceAnalyses?.[scope.key]:null;
}
function p2AnalysisText(value){return esc(value||'').replace(/\n/g,'<br>')}
function p2AnalysisTable(headers,rows){
  return rows.length?'<table class="report-content-table"><thead><tr>'+headers.map(label=>'<th scope="col">'+
    esc(label)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+
    row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'';
}
const p2AnalysisPlanFields={
  priority:'الأولوية',action:'الإجراء التحسيني',owner:'المسؤول المقترح',
  evidence:'شاهد التنفيذ المقترح',impact:'طريقة قياس الأثر'
};
const p2AnalysisDomains={
  management:'domainManagement',teaching:'domainTeaching',
  environment:'domainEnvironment',outcomes:'domainOutcomes'
};
function p2AnalysisDomainResults(record,id){
  return ['external','self'].map(kind=>(record.domains?.[kind]||[]).find(item=>item.id===id)?.percent);
}
function p2AnalysisSections(record,summaryOnly=false){
  const analysis=record?.analysis;
  if(!analysis)return '';
  const block=(title,body,keep=true)=>body?'<section class="school-analysis-block'+
    (keep?' school-analysis-keep':'')+'"><h2>'+esc(title)+'</h2>'+body+'</section>':'';
  const paragraph=value=>String(value||'').trim()?'<p>'+p2AnalysisText(value)+'</p>':'';
  const items=(value,ordered)=> {
    const lines=String(value||'').split(/\n/).map(line=>line.trim()).filter(Boolean);
    const tag=ordered?'ol':'ul';
    return lines.length?'<'+tag+'>'+lines.map(line=>'<li>'+esc(line)+'</li>').join('')+'</'+tag+'>':'';
  };
  const level=value=>Number.isFinite(value)?esc(value)+'٪ '+performanceBadge(value):'غير مقاس';
  const assessment=['external','self'].flatMap((kind,i)=>Number.isFinite(record.overall?.[kind])?
    [(i?'التقويم الذاتي':'التقويم الخارجي')+' '+level(record.overall[kind])]:[]);
  let summary=block(p2AnalysisLabels.summary,(assessment.length?'<p>'+assessment.join(' · ')+'</p>':'')+paragraph(analysis.summary));
  summary+=block(p2AnalysisLabels.strengths,paragraph(analysis.strengths))+block(p2AnalysisLabels.gaps,paragraph(analysis.gaps));
  const plan=Array.isArray(analysis.priorityPlan)?analysis.priorityPlan:null;
  const priorityTitles=plan?.length?plan.map(item=>item.priority).join('\n'):analysis.priorities;
  if(summaryOnly)return summary+block(p2AnalysisLabels.priorities,items(priorityTitles,true));
  const rows=Object.entries(p2DomainNames).map(([id,label])=>[esc(label),...p2AnalysisDomainResults(record,id).map(level)]);
  const keepInterpretation=String(analysis.interpretation||"").length<=1400;
  const readings=Object.entries(p2DomainNames).map(([id,label])=>{
    const value=analysis[p2AnalysisDomains[id]];
    if(!String(value||'').trim())return '';
    const scores=p2AnalysisDomainResults(record,id).flatMap((percent,i)=>Number.isFinite(percent)?
      [(i?'ذاتي':'خارجي')+' '+level(percent)]:[]);
    if(!scores.length&&!(record.evidence||[]).some(row=>row.domain===label&&Number.isFinite(row.percent)))return '';
    return block(label,(scores.length?'<p>'+scores.join(' · ')+'</p>':'')+paragraph(value));
  }).join('');
  const evidence=(record.evidence||[]).map(row=>[esc(row.code),esc(row.name),level(row.percent)]);
  const priorityCards=plan?.length?plan.map((item,index)=>block(
    'الأولوية '+(index+1)+' — '+item.priority,
    '<dl class="school-analysis-priority">'+Object.entries(p2AnalysisPlanFields).filter(([key])=>key!=='priority')
      .map(([key,label])=>'<div><dt>'+esc(label)+'</dt><dd>'+p2AnalysisText(item[key])+'</dd></div>').join('')+'</dl>'
  )).join(''):'';
  return summary+block('أداء المجالات الأربعة',p2AnalysisTable(['المجال','خارجي','ذاتي'],rows))+
    block(p2AnalysisLabels.interpretation,paragraph(analysis.interpretation),keepInterpretation)+readings+
    block('المؤشرات المرجعية',p2AnalysisTable(['الترميز','المؤشر','نسبة التحقق'],evidence),false)+
    (priorityCards||block(p2AnalysisLabels.priorities,items(analysis.priorities,true))+
      block(p2AnalysisLabels.interventions,items(analysis.interventions,false)))+
    block(p2AnalysisLabels.conclusion,paragraph(analysis.conclusion));
}
function p2AnalysisReport(record,scope,summaryOnly){
  const title=p2AnalysisTitle+(summaryOnly?' — الملخص التنفيذي':'');
  const meta=p2AnalysisTable(['المدرسة','الرقم الوزاري','العام الدراسي','تاريخ التحليل','تاريخ الاعتماد','مصدر التحليل'],[[
    esc(school.name),esc(scope.ministry),esc(scope.year),esc(String(record.createdAt||'').slice(0,10)),
    esc(String(record.approvedAt||'').slice(0,10)||'مسودة'),esc(p2AnalysisSourceLabel(record))
  ]]);
  return {title,html:'<section class="domain-print-section p2-print-section school-analysis-report">'+
    p2PrintHeader(title,'','مكة المكرمة')+meta+p2AnalysisSections(record,summaryOnly)+'</section>'};
}
function p2AnalysisPanel(mode="free"){
  if(mode==='archive'){
    const saved=p2AnalysisSlot(p2AnalysisScope());
    if(!saved?.draft&&!saved?.approved)return '';
  }
  const title=mode==='archive'?'القراءات السابقة المحفوظة':'قراءة عامة للمؤشرات';
  return '<section class="panel p2-hybrid-analysis" id="p2AnalysisPanel" data-mode="'+mode+'"><h2>'+title+'</h2>'+
    '<p role="status" data-analysis-status></p>'+
    '<div data-analysis-content></div><div data-analysis-draft></div>'+
    (mode==='free'?'<div data-ufi-audit-result role="status"></div>':'')+'</section>';
}
function p2BindPerformanceAnalysis(form){
  const panel=form.querySelector('#p2AnalysisPanel');
  if(!panel)return;
  const scope=p2AnalysisScope(),status=panel.querySelector('[data-analysis-status]');
  const draft=panel.querySelector('[data-analysis-draft]'),content=panel.querySelector('[data-analysis-content]');
  const sameSchool=()=>school.id===scope.schoolId&&p2AnalysisScope().key===scope.key;
  const active=()=>panel.isConnected&&sameSchool();
  const cloud=()=>window.basmahCloud;
  const mode=panel.dataset.mode||'free';
  let busy=false,preview=null,dirtyEdit=false;
  const localResult=()=>p2LocalPerformance(p2AnalysisSnapshot());
  const records=()=>mode==='free'?p2AnalysisSlot(scope)?.free:p2AnalysisSlot(scope);
  const shownRecord=()=>preview||records()?.draft||records()?.approved||(mode==='free'?localResult():null);
  const sourceIsStale=record=>record?.fingerprint&&record.fingerprint!==p2AnalysisFingerprint(p2AnalysisSnapshot());
  async function store(next,approve=false){
    const state=p2State();
    state.performanceAnalyses||={};
    const prior=p2AnalysisSlot(scope)||{};
    const entry=mode==='free'?(prior.free||{}):prior;
    const updated=approve?{...entry,approved:{...next,approvedAt:next.updatedAt},draft:undefined}:{...entry,draft:next};
    state.performanceAnalyses[scope.key]=mode==='free'?{...prior,free:updated}:updated;
    persist();
    if(cloud())await cloud().saveNow();
  }
  function show(){
    const record=shownRecord();
    const approved=records()?.approved;
    content.innerHTML=(!scope.key?'<p>سجّل الرقم الوزاري والعام الدراسي لحفظ التحليل في سجل المدرسة.</p>':'')+
      (mode==='free'?'<p>قراءة محلية لدرجات المجالات والمؤشرات من سجل المدرسة.</p>':
        '<p>تُعرض هنا القراءات التي حُفظت سابقًا لهذا العام الدراسي.</p>')+
      (record?'<p><b>'+esc(p2AnalysisSourceLabel(record))+'</b> · '+
        (record.approvedAt?'معتمد بتاريخ '+esc(String(record.approvedAt).slice(0,10)):'مسودة')+'</p>'+
        (approved&&approved!==record?'<p>توجد نسخة معتمدة سابقة. <button type="button" data-analysis-approved>عرض النسخة المعتمدة</button></p>':'')+
        '<p data-analysis-stale role="status"></p>'+p2AnalysisSections(record):'')+
      '<div class="actions">'+(scope.key&&mode==='free'?
        '<button type="button" data-analysis-refresh>تحديث القراءة العامة</button>': '')+
      (mode==='free'&&cloud()?'<button type="button" data-ufi-audit>تدقيق القياسات المحفوظة</button>':'')+
      (record&&scope.key&&record.hasMeasurements!==false?'<button type="button" data-analysis-edit>تحرير وحفظ التحليل</button>':'')+
      (record?'<label>محتوى الطباعة <select data-analysis-print-scope><option value="full">التقرير الكامل</option><option value="summary">الملخص التنفيذي</option></select></label>'+
        '<button type="button" data-analysis-print>طباعة التقرير / حفظ PDF</button>':'')+'</div>';
    updateStale();
  }
  function updateStale(){
    const notice=content.querySelector('[data-analysis-stale]');
    if(!notice)return;
    const record=shownRecord();
    notice.textContent=sourceIsStale(record)?'تغيّرت نتائج المجالات أو المؤشرات منذ إعداد هذا التحليل. قد يحتاج إلى تحديث.':
      mode==='archive'&&record&&!record.fingerprint?'أُعدّ هذا التحليل قبل تسجيل نسخة بياناته. راجع مطابقته للنتائج الحالية.':'';
  }
  function edit(record){
    dirtyEdit=false;
    const plan=Array.isArray(record.analysis.priorityPlan)?record.analysis.priorityPlan:null;
    draft.innerHTML=[...Object.entries(p2AnalysisLabels).filter(([key])=>!plan?.length||!['priorities','interventions'].includes(key)),...Object.entries(p2AnalysisDomains)
      .filter(([id,key])=>String(record.analysis[key]||'').trim()||p2AnalysisDomainResults(record,id).some(Number.isFinite))
      .map(([id,key])=>[key,p2DomainNames[id]])].map(([key,label])=>
      '<label class="field"><span>'+label+'</span><textarea data-analysis-field="'+key+'" maxlength="3500" rows="3">'+
      esc(record.analysis[key]||'')+'</textarea></label>').join('')+
      (plan?.length?plan.map((item,index)=>'<fieldset><legend>الأولوية '+(index+1)+'</legend>'+
        Object.entries(p2AnalysisPlanFields).map(([key,label])=>'<label class="field"><span>'+label+
          '</span><textarea rows="2" maxlength="700" data-analysis-priority="'+index+'" data-plan-field="'+key+'">'+
          esc(item[key]||'')+'</textarea></label>').join('')+'</fieldset>').join(''):'')+
      '<div class="actions"><button type="button" data-analysis-save>حفظ التحليل</button>'+
      '<button type="button" data-analysis-approve>اعتماد التحليل</button></div>';
    async function save(approve){
      if(busy||!active()||!scope.key)return;
      const analysis=Object.fromEntries([...draft.querySelectorAll('[data-analysis-field]')].map(el=>[el.dataset.analysisField,el.value.trim()]));
      if(plan){
        analysis.priorityPlan=plan.map((item,index)=>Object.fromEntries(
          [...draft.querySelectorAll('[data-analysis-priority="'+index+'"]')].map(el=>[el.dataset.planField,el.value.trim()])
        ));
        if(plan.length){
          analysis.priorities=analysis.priorityPlan.map(item=>item.priority).join('\n');
          analysis.interventions=analysis.priorityPlan.map(item=>[item.action,item.owner,item.evidence,item.impact].join(' · ')).join('\n');
        }
      }
      busy=true;
      try{
        const next={...record,analysis,updatedAt:new Date().toISOString()};
        delete next.approvedAt;
        await store(next,approve);
        if(active()){preview=null;dirtyEdit=false;draft.replaceChildren();show();status.textContent=approve?'تم اعتماد التحليل وحفظه.':'تم حفظ المسودة.'}
      }catch{if(active())status.textContent='تعذر تأكيد الحفظ. راجع الاتصال وأعد المحاولة.'}
      finally{busy=false}
    }
    draft.querySelector('[data-analysis-save]').onclick=()=>save(false);
    draft.querySelector('[data-analysis-approve]').onclick=()=>save(true);
  }
  panel.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if(!button||busy||!active())return;
    if(button.matches('[data-ufi-audit]')){
      const result=panel.querySelector('[data-ufi-audit-result]');
      if(!result||!cloud())return;
      busy=true;
      button.disabled=true;
      result.textContent='جارٍ تدقيق القياسات المحفوظة…';
      try{
        const audit=await cloud().api(p2PerformanceAiPath('ufi-audit',scope.schoolId));
        if(!active())return;
        if(audit.status==='limit'){result.textContent='عدد المؤشرات يتجاوز نطاق التدقيق.';return}
        result.innerHTML='<h3>تدقيق قياسات خطة التحسين</h3><p>قراءة إرشادية من السجل المحفوظ.</p>'+
          (audit.domains.length?'<ul>'+audit.domains.map(row=>'<li>'+esc(row.domain)+' · '+p2Ar(row.available)+' مقاس من '+p2Ar(row.count)+'</li>').join('')+'</ul>':'')+
          '<p>ترميز غير صالح: '+p2Ar(audit.invalidCode)+' · رموز مكررة: '+p2Ar(audit.duplicates)+'</p>'+
          '<ul>'+audit.findings.map(finding=>'<li>'+esc(finding)+'</li>').join('')+'</ul>'+
          '<details><summary>بصمة نتيجة التدقيق</summary><bdi dir="ltr" style="overflow-wrap:anywhere">'+esc(audit.sha256)+'</bdi></details>';
      }catch{if(active())result.textContent='تعذر تدقيق القياسات المحفوظة. جرّب مرة أخرى.'}
      finally{busy=false;button.disabled=false}
    }else if(button.matches('[data-analysis-edit]')){
      const record=shownRecord();
      if(record)edit(record);
    }else if(button.matches('[data-analysis-approved]')){
      if(dirtyEdit&&!confirm('توجد تعديلات غير محفوظة في التحليل. هل تتابع؟'))return;
      dirtyEdit=false;
      preview=records()?.approved;
      draft.replaceChildren();
      show();
    }else if(button.matches('[data-analysis-print]')){
      const record=shownRecord();
      if(!record)return;
      const report=p2AnalysisReport(record,scope,content.querySelector('[data-analysis-print-scope]').value==='summary');
      p2ShowPrint(report.html,false,{title:report.title,paper:'A4',identityKey:'analysis'}).catch(error=>toast(error.message));
    }else if(mode==='free'&&button.matches('[data-analysis-refresh]')){
      if(!scope.key||!form.reportValidity())return;
      if((records()?.draft||draft.children.length)&&
        !confirm('سيحل التحليل الجديد محل المسودة الحالية. تبقى النسخة المعتمدة محفوظة. هل تتابع؟'))return;
      busy=true;
      button.disabled=true;
      status.textContent='جارٍ إعداد التحليل…';
      try{
        flushDraft();
        const next=localResult();
        if(!next.hasMeasurements){status.textContent='أدخل نتيجة واحدة على الأقل قبل حفظ التحليل.';return}
        if(!sameSchool())return;
        preview=next;
        await store(next);
        if(active()){
          preview=null;show();edit(next);
          status.textContent='حُفظت مسودة التحليل. يمكنك تحريرها ثم اعتمادها.';
        }
      }catch(error){
        if(active())status.textContent=error.message||'تعذر إكمال التحليل أو حفظه.';
      }finally{busy=false;button.disabled=false}
    }
  });
  draft.addEventListener('input',()=>{dirtyEdit=true});
  form.addEventListener('input',event=>{
    if(event.target.matches('[data-p2-grade]'))queueMicrotask(()=>{
      if(mode==='free'&&!preview&&!records()?.draft&&!records()?.approved)show();else updateStale();
    });
  });
  show();
}
