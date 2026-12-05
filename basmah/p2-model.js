const { maxSchoolWeek: p2MaxWeek, schoolWeeks: p2Weeks, isSchoolWeek: p2IsWeek } = window.basmahSchoolCalendar;
const p2Sections=[
 ['schoolData','بيانات المدرسة','⌂'],['vision','الرؤية والرسالة والقيم','◈'],['team','فريق التميز','♙'],['overall','الأداء العام','▥'],['stakeholders','آراء أصحاب المصلحة','☷'],['swot','تحليل SWOT','⊞'],['management','مجال الإدارة المدرسية','⌂'],['teaching','مجال التعليم والتعلم','▤'],['outcomes','مجال نواتج التعلم','▥'],['environment','مجال البيئة المدرسية','◈'],['diagnosis','تحليل واقع المدرسة وأولويات التطوير','◎'],['development','التطوير المهني المستمر','✧'],['followup','متابعة تنفيذ البرامج في المجالات الأربعة','✓'],['interventions','خطط التدخلات','◎'],['build','استمارة بناء خطة التحسين','▧'],['updated','خطة التحسين المحدثة','↻'],['evidenceReferences','شواهد خطة التحسين','▱']
];
const p2DomainNames={management:'الإدارة المدرسية',teaching:'التعليم والتعلم',outcomes:'نواتج التعلم',environment:'البيئة المدرسية'};
const p2Criteria={management:[['planning','التخطيط'],['leadership','قيادة العملية التعليمية'],['community','المجتمع المدرسي'],['institutional','التطوير المؤسسي']],teaching:[['experiences','بناء خبرات التعلم'],['assessment','تقويم التعلم']],outcomes:[['achievement','التحصيل التعليمي'],['personal','التطور الشخصي والصحي والاجتماعي']],environment:[['building','المبنى المدرسي'],['safety','الأمن والسلامة']]};
const p2Practices=[['outcomes','نواتج التعلم',100],['teaching','التدريس',83],['guidance','التوجيه الطلابي',56],['continuous','التطوير المهني المستمر',50],['activities','الأنشطة المدرسية',40]];
const p2Professional={training:{title:'التدريب والتطوير المستمر',icon:'✧'},plc:{title:'مجتمعات تعلم مهنية',icon:'♙'},exchange:{title:'الزيارات المتبادلة',icon:'⇄'}};
const p2ExecutionStatuses=['','نفذ','لم ينفذ','نفذ جزئيًا'];
const p2Statuses=['','نفذ','لم ينفذ','نفذ جزئيًا'];
function p2Ar(value){return p2Digits(value)}
function p2Num(route){return p2Sections.findIndex(s=>s[0]===route)+1}
function p2State(){school.workspaceV2||={version:2};const s=school.workspaceV2;s.performance||={};for(const type of ['external','self']){s.performance[type]||={overall:'',date:'',domains:{},criteria:{}};s.performance[type].domains||={};s.performance[type].criteria||={}}s.stakeholders||={learner:{},parent:{},teacher:{}};s.swot||={};for(const [key]of p2SwotGroups){if(!s.swot[key]){const legacy=school.improvementTemplates?.swot?.fields?.[key]||'';s.swot[key]={marker:'●',items:legacy?legacy.split(/\n+/).filter(Boolean):['']}}}s.professional||={training:[],plc:[],exchange:[]};s.professional.training||=[];s.professional.plc||=[];s.professional.exchange||=[];s.followup||={};s.manualPrograms||=[];s.practiceWeights||={};s.practiceLinks||={};s.extraDiagnosis||=[];s.attachmentRefs||={};s.evidenceLinks||={};s.chartSettings||={};s.recycle||=[];s.priorityActions||={};return s}
const p2SwotGroups=[['strengths','القوة','#18824d','#eef8f1'],['weaknesses','الضعف','#c53d49','#fff0f1'],['opportunities','الفرص','#3268c5','#eef4ff'],['threats','التحديات','#a97800','#fff8dd']];
function p2DefaultTemplate(domain,basic={}){const d=improvementDomains[domain];return {year:basic?.academicYear||'',semester:'الأول',preparedBy:'',fields:{},rows:d.indicators.map(r=>({...structuredClone(r),id:r.id||crypto.randomUUID(),score:'',target:'',actions:'',owner:'',date:'',status:'',evidence:'',notes:''}))}}
function p2InitializeSchoolTemplates(target){target.improvementTemplates||={};if(target.workspaceV2?.resetMode==='blank')return target;for(const domain of Object.keys(improvementDomains))if(!target.improvementTemplates[domain])target.improvementTemplates[domain]=p2DefaultTemplate(domain,target.basic);return target}
function p2Rows(domain){school.improvementTemplates||={};if(!school.improvementTemplates[domain])school.improvementTemplates[domain]=school.workspaceV2?.resetMode==='blank'?{rows:[],fields:{}}:p2DefaultTemplate(domain,school.basic);const rows=school.improvementTemplates[domain].rows||=[];rows.forEach(row=>row.id||=(crypto.randomUUID()));return rows}
function p2Score(value){if(value===undefined||value===null||String(value).trim()==='')return null;const n=Number(p2NumericText(value));return Number.isFinite(n)&&n>=0&&n<=100?n:null}
function p2Color(value){const level=schoolPerformanceLevel(value);return {excellence:'#38b85f',progress:'#3268c5',launch:'#ff974c',preparation:'#ed1933'}[level?.key]||'#cbd5ce'}
function p2Done(value){return ['نفذ','نُفّذ','تم التنفيذ','مكتمل'].includes(String(value||'').trim())}
function p2StatusLabel(value){return typeof value==='string'?value.replace(/(?:نفذ|نُفّذ) جزئي[ًّ]*[اى][ًّ]*/g,"جاري التنفيذ"):value}
function p2Status(value){const text=String(value||'').trim();if(!text)return '';if(p2Done(text))return 'نفذ';if(['نفذ جزئيًا','نُفّذ جزئيًا','جاري التنفيذ','قيد التنفيذ'].includes(text))return 'نفذ جزئيًا';if(['لم ينفذ','لم يُنفّذ','لم يُنفذ','لم يبدأ','مؤجل'].includes(text))return 'لم ينفذ';return ''}
function p2PriorityCodeCompare(a,b){const clean=value=>p2Digits(value).replace(/[.‐‑‒–—−]/g,'-').toLowerCase();return clean(a.row.code).localeCompare(clean(b.row.code),'en',{numeric:true})||String(a.row.indicator||'').localeCompare(String(b.row.indicator||''),'ar')}
function p2PriorityKey(item){return item.domain+':'+item.row.id}
const p2PriorityLimit=10;
const p2PriorityDomainRank={teaching:0,management:1,environment:2,outcomes:3};
function p2PriorityCompare(a,b){
  return a.score-b.score||p2PriorityDomainRank[a.domain]-p2PriorityDomainRank[b.domain]||p2PriorityCodeCompare(a,b);
}
function p2PriorityCandidates(){
  const candidates=[];
  for(const domain of Object.keys(p2DomainNames)){
    for(const row of p2Rows(domain)){
      const score=p2Score(row.score);
      if(score===null||row.linkedIndicatorId)continue;
      candidates.push({domain,row,score,key:p2PriorityKey({domain,row})});
    }
  }
  const seen=new Set();
  return candidates.sort(p2PriorityCompare).filter(item=>{
    const code=authorityCode(item.row.code), title=authorityText(item.row.indicator);
    const key=code&&title?JSON.stringify([item.domain,code,title]):item.key;
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
function p2PriorityAutomatic(){
  const candidates=p2PriorityCandidates();
  const outcomes=candidates.filter(item=>item.domain==='outcomes').slice(0,4);
  const others=candidates.filter(item=>item.domain!=='outcomes').slice(0,6);
  const selected=new Set([...outcomes,...others]);
  const fallback=candidates.filter(item=>!selected.has(item)).slice(0,p2PriorityLimit-selected.size);
  return [...outcomes,...others,...fallback].map(item=>({...item,reason:outcomes.includes(item)?'نواتج التعلم':'من الأقل تحققًا'}));
}
function p2Priorities(){const state=p2State(),automatic=p2PriorityAutomatic(),selection=Array.isArray(state.prioritySelection)?state.prioritySelection:null;if(!selection)return automatic;const all=p2PriorityCandidates(),chosen=new Set(selection),order=Array.isArray(state.priorityOrder)?state.priorityOrder:[],rank=new Map(order.map((key,index)=>[key,index]));return all.filter(item=>chosen.has(item.key)).sort((a,b)=>(rank.get(a.key)??9999)-(rank.get(b.key)??9999)||p2PriorityCodeCompare(a,b)).slice(0,p2PriorityLimit)}
function p2ScheduleText(s={}){if(s.period===p2AnnualPeriod)return 'طوال العام الدراسي';if(s.mode==='hijri')return s.year&&s.month&&s.day?p2DateParts(s.day,s.month,s.year,'هـ')+(s.period?' · '+p2PeriodLabel(s.period):''):'';if(s.mode==='gregorian')return p2GregorianDate(s.date);return s.week?'الأسبوع '+p2Ar(s.week)+(s.period?' · '+p2PeriodLabel(s.period):''):''}
function p2Schedule(value={},prefix='schedule',compact=false){const s=typeof value==='object'&&value?value:{};return '<div class="p2-schedule'+(compact?' p2-schedule-compact':'')+'" data-schedule="'+esc(prefix)+'"><label class="p2-schedule-mode"><span>نوع الموعد</span><select aria-label="نوع الموعد" data-sched="mode">'+[['week',compact?'حسب الفترة والأسبوع':'الأسبوع الدراسي'],['hijri','تاريخ هجري'],['gregorian','تاريخ ميلادي']].map(([v,l])=>'<option value="'+v+'" '+((s.mode||'week')===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label><div class="p2-schedule-fields">'+p2ScheduleFields(s,compact)+'</div></div>'}
function p2ScheduleFields(s,compact=false){const period='<label>'+(compact?'الفترة':'الفترة التدريسية')+'<select aria-label="الفترة التدريسية" data-sched="period"><option value="">'+(compact?'اختر':'اختر الفترة التدريسية')+'</option>'+p2TeachingPeriods.map(v=>'<option value="'+v+'" '+(String(s.period||'')===v?'selected':'')+'>'+esc(compact?v:p2PeriodOptionLabel(v))+'</option>').join('')+'</select></label>';if(s.mode==='hijri')return period+'<label>اليوم<input data-sched="day" type="number" min="1" max="30" step="1" value="'+esc(s.day||'')+'" placeholder="١–٣٠"></label><label>الشهر<select data-sched="month"><option value="">اختر الشهر</option>'+Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'" '+(p2Digits(s.month)===String(i+1)?'selected':'')+'>'+p2Ar(i+1)+'</option>').join('')+'</select></label><label>السنة الهجرية<input data-sched="year" type="number" min="1350" max="1600" step="1" value="'+esc(s.year||'')+'" placeholder="١٤٤٨"></label>';if(s.mode==='gregorian')return period+'<label>التاريخ<input type="date" data-sched="date" value="'+esc(s.date||'')+'"></label>';return period+'<label data-sched-week-wrap>'+(compact?'الأسبوع':'الأسبوع الدراسي')+'<select aria-label="الأسبوع الدراسي" data-sched="week"><option value="">'+(compact?'اختر':'اختر الأسبوع')+'</option>'+p2Weeks.map(week=>'<option value="'+week+'" '+(p2Digits(s.week)===String(week)?'selected':'')+'>'+p2Ar(week)+'</option>').join('')+'</select></label>'}
function p2ReadSchedule(box){return Object.fromEntries([...box.querySelectorAll('[data-sched]')].map(el=>[el.dataset.sched,el.value]))}
function p2BindSchedules(root=document){(root.matches?.('[data-schedule]')?[root]:root.querySelectorAll('[data-schedule]')).forEach(box=>{const sync=clear=>{const period=box.querySelector('[data-sched="period"]')?.value,weekWrap=box.querySelector('[data-sched-week-wrap]'),week=box.querySelector('[data-sched="week"]');if(period===p2AnnualPeriod&&week){if(clear)week.value='';if(weekWrap)weekWrap.hidden=true}else if(weekWrap)weekWrap.hidden=false};sync(true);const mode=box.querySelector('[data-sched="mode"]');if(mode)mode.onchange=()=>{const old=p2ReadSchedule(box);box.querySelector('.p2-schedule-fields').innerHTML=p2ScheduleFields(old,box.classList.contains('p2-schedule-compact'));p2BindSchedules(box);box.dispatchEvent(new Event('input',{bubbles:true}))};const period=box.querySelector('[data-sched="period"]');if(period)period.onchange=()=>{sync(true);box.dispatchEvent(new Event('input',{bubbles:true}))}})}
function p2ValidScores(form){for(const el of form.querySelectorAll('input[type="number"][max="100"]')){if(el.value!==''&&p2Score(el.value)===null){el.reportValidity();throw Error('أدخل درجة صحيحة من صفر إلى ١٠٠')}}}
