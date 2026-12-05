const p2ExecutorCatalog=[
 ['principal','مدير المدرسة'],['educationDeputy','وكيل الشؤون التعليمية'],['studentDeputy','وكيل شؤون الطلاب'],
 ['schoolDeputy','وكيل الشؤون المدرسية'],['guidance','الموجه الطلابي'],['activity','رائد النشاط'],
 ['subjectTeacher','معلم المادة'],['professionalCoordinator','منسق التطوير المهني'],
 ['safetyCoordinator','منسق الأمن والسلامة'],['healthMentor','الموجه الصحي'],
 ['excellenceTeam','فريق التميز المدرسي'],['communityPartnership','مسؤول الشراكة المجتمعية'],
];
const p2ExecutorRoleNames=Object.fromEntries(p2ExecutorCatalog);
const p2ExecutorDomainHints={
 management:['principal','educationDeputy','studentDeputy','schoolDeputy','excellenceTeam'],
 teaching:['educationDeputy','subjectTeacher','professionalCoordinator'],
 outcomes:['educationDeputy','subjectTeacher'],
 environment:['schoolDeputy','safetyCoordinator','healthMentor'],
 activities:['activity','studentDeputy'],
 guidance:['guidance','studentDeputy'],
 development:['principal','professionalCoordinator','educationDeputy'],
};
function p2ExecutorNormalize(value){
 return p2Digits(value).normalize('NFKC').replace(/[\u064B-\u065F\u0670ـ]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase();
}
function p2ExecutorRecommendationText(context={}){
 const row=context.row||{},action=context.action||{};
 return p2ExecutorNormalize([
  context.indicator?.indicator,context.indicator?.name,row.indicator,row.suggestion,row.authoritySuggestion,
  row.recommendation,Array.isArray(row.authoritySuggestions)?row.authoritySuggestions.join(' '):'',
  row.actions,context.actions,action.text,action.action,context.program,context.methods?.map?.(method=>
   typeof method==='string'?method:method?.label||method?.id).join(' ')
 ].filter(Boolean).join(' '));
}
function p2ExecutorRecommend(context={}){
 const text=p2ExecutorRecommendationText(context);
 const scores=new Map(p2ExecutorCatalog.map(([id])=>[id,0]));
 const add=(ids,weight)=>ids.forEach(id=>scores.set(id,(scores.get(id)||0)+weight));
 const domain=context.domain||context.area;
 // Domain is a weak tie-breaker only: the role must also match the recorded need or intervention.
 add(p2ExecutorDomainHints[domain]||[],1);
 const rules=[
  [/قياده|قيادي|حوكمه|سياسه|تخطيط|مساءله|اخلاقيات المهنه|قيم مهنه التعليم|اعتماد الخطة/,['principal','excellenceTeam'],3],
  [/تقويم ذاتي|تقويم خارجي|جوده|مؤشرات الاداء|خطه التحسين|تحسين مدرسي|فريق التميز|مراجعه المؤشرات/,['excellenceTeam','principal'],4],
  [/تدريس|تعليم|تعلم|ممارسات صفيه|اداره الصف|استراتيجي|تغذيه راجعه|تقويم تكويني|تطوير الممارسه|دروس نموذجيه/,['educationDeputy','subjectTeacher'],3],
  [/تحصيل|اتقان|اختبار|نتائج|فجوات التعلم|فاقد تعليمي|مهارات القراءه|مهارات الكتابه|مهارات الحساب|رياضيات|علوم|لغه عربيه|لغه انجليزيه|ماده دراسيه/,['educationDeputy','subjectTeacher'],4],
  [/تدريب|احتياجات تدريبيه|تطوير مهني|نمو مهني|رخصه مهنيه|مجتمع تعلم مهني|كفايات مهنيه|زيارات تبادليه/,['professionalCoordinator','educationDeputy'],4],
  [/سلوك|انضباط|غياب|مواظبه|تاخر صباحي|تنمر|ارشاد طلابي|توجيه طلابي|دعم نفسي|صحه نفسيه|علاقات ايجابيه|مشاركه الاسره|مشاركه الاسر|اولياء الامور/,['guidance','studentDeputy'],4],
  [/شراكه مجتمعيه|الشراكه المجتمعيه|التواصل مع الاسره|التواصل مع اولياء الامور|مؤسسات المجتمع|مشاركه الاسره|مشاركه الاسر|اولياء الامور|المجتمع المحلي|شركاء المجتمع/,['communityPartnership'],5],
  [/انشطه|نشاط طلابي|قيم|مسابقات|اذاعه|فعاليات|تطوع|اندية|موهوب|برامج اثرائيه/,['activity','studentDeputy'],4],
  [/مبنى|مرافق|صيان|تجهيزات|بيئه مدرسيه|مناخ امن|نظافه|تشغيل|تهيئه الفصول/,['schoolDeputy'],4],
  [/امن وسلامه|سلامه|اخطار|مخاطر|حريق|اخلاء|طوارئ|وقايه|حوادث|ادوات السلامه/,['safetyCoordinator','schoolDeputy'],5],
  [/صحه|صحي|تغذيه|غذاء|نظافه شخصيه|عياده|صحه عامه|تثقيف صحي|امراض|لقاح/,['healthMentor','schoolDeputy'],5],
  [/شؤون الطلاب|رعايه الطلاب|خدمات طلابيه|مشاركه الطلاب/,['studentDeputy'],3],
  [/شؤون مدرسيه|مرافق مدرسيه|سجلات مدرسيه|ممتلكات المدرسه/,['schoolDeputy'],3],
  [/مبادره مدرسية|برنامج مدرسي|خطه تنفيذيه|مسؤوليات الفريق/,['excellenceTeam','principal'],2],
 ];
 for(const [pattern,roles,weight] of rules)if(pattern.test(text))add(roles,weight);
 const methods=Array.isArray(context.methods)?context.methods.map(method=>typeof method==='string'?method:method?.id||method?.label).join(' '):'';
 const methodText=p2ExecutorNormalize(methods);
 if(/درس تطبيقي|زياره صفيه|نمذجه الممارسات|تبادل الزيارات|تدريب اثناء العمل/.test(methodText))add(['educationDeputy','subjectTeacher'],3);
 if(/برنامج تدريبي|مجتمع تعلم مهني|بحث اجرائي|تعلم ذاتي|قراءه موجهه/.test(methodText))add(['professionalCoordinator'],3);
 if(/تحليل نتائج|قياس اثر/.test(methodText))add(['educationDeputy','subjectTeacher'],2);
 const score=context.score??context.indicator?.score??context.row?.score;
 const n=Number(String(score??'').replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace('٪','').replace('%','').replace(',','.'));
 if(Number.isFinite(n)&&n<60)add(p2ExecutorDomainHints[domain]||[],.5);
 return [...scores.entries()].filter(([,score])=>score>=3)
  .sort((a,b)=>b[1]-a[1]||p2ExecutorCatalog.findIndex(role=>role[0]===a[0])-p2ExecutorCatalog.findIndex(role=>role[0]===b[0]))
  .slice(0,4).map(([id])=>p2ExecutorRoleNames[id]);
}
function p2ExecutorOwnerState(record={},context={},extra=[]){
 const names=[...Object.values(p2ExecutorRoleNames),...extra];
 if(Array.isArray(record.owners)&&(record.owners.length||record.ownerOther||!String(record.owner||'').trim())){
  const selected=record.owners.filter(value=>names.includes(value));
  const other=[...record.owners.filter(value=>!names.includes(value)),record.ownerOther].filter(Boolean).join('، ');
  return {selected,other,explicit:true};
 }
 const legacy=[record.owner,record.ownerOther].map(value=>String(value||'').trim()).filter(Boolean).join('، ');
 if(!legacy)return {selected:p2ExecutorRecommend(context),other:'',explicit:false};
 const parts=legacy.split(/[،,;\n]+/).map(value=>value.trim()).filter(Boolean);
 return {selected:parts.filter(value=>names.includes(value)),other:parts.filter(value=>!names.includes(value)).join('، '),explicit:true};
}
function p2ExecutorStored(record={}){
 const {selected,other,explicit}=p2ExecutorOwnerState(record);
 return explicit?[...new Set([...selected,...other.split(/[،,;\n]+/).map(value=>value.trim()).filter(Boolean)])]:[];
}
function p2ExecutorDisplay(record={},context={}){
 const state=p2ExecutorOwnerState(record,context);
 return state.explicit?[...state.selected,state.other].filter(Boolean):[];
}
function p2ExecutorChips(values,placeholder='اختر مسؤول التنفيذ'){
 return values.length?values.map(value=>'<span class="p2-owner-chip">'+esc(value)+'</span>').join(''):
  '<span class="p2-owner-placeholder">'+placeholder+'</span>';
}
function p2ExecutorEditor(context={},record={},prefix='executor',title='مسؤول التنفيذ',extra=[],exclude=[]){
 const beneficiaries=extra.length>0;
 const placeholder=beneficiaries?'اختر المستفيدين':'اختر مسؤول التنفيذ';
 const state=p2ExecutorOwnerState(record,context,extra);
 const legacyExcluded=state.selected.filter(name=>exclude.includes(name));
 state.selected=state.selected.filter(name=>!exclude.includes(name));
 state.other=[state.other,...legacyExcluded].filter(Boolean).join('، ');
 const roles=[...Object.values(p2ExecutorRoleNames),...extra].filter(name=>!exclude.includes(name)).map(name=>'<label data-owner-option><input type="checkbox" data-owner-role value="'+esc(name)+'" '+
  (state.explicit&&state.selected.includes(name)?'checked':'')+'> <span>'+esc(name)+'</span></label>').join('');
 return '<details class="p2-executor-editor" data-executor-editor data-owner-placeholder="'+placeholder+'" data-owner-prefix="'+esc(prefix)+'" data-owner-explicit="'+state.explicit+'">'+
  '<summary><span class="p2-owner-title">'+esc(title)+'</span><span class="p2-owner-chips" data-owner-chips>'+
  p2ExecutorChips(state.explicit?[...state.selected,state.other].filter(Boolean):[],placeholder)+'</span><small data-owner-recommendation '+(state.explicit||!state.selected.length?'hidden':'')+'>'+esc(state.explicit?'':'مقترح: '+state.selected.join('، '))+'</small></summary>'+
  '<fieldset><legend>'+(beneficiaries?'اختيار المستفيدين':'اختيار المسؤولين')+'</legend><input type="search" data-owner-search placeholder="'+(beneficiaries?'ابحث عن مستفيد':'ابحث عن مسؤول')+'" aria-label="'+placeholder+'">'+
  '<div class="p2-executor-options">'+roles+'</div>'+
  '<label class="p2-owner-other-label"><input type="checkbox" data-owner-other-toggle '+(state.other?'checked':'')+'> أخرى (إدخال يدوي)</label>'+
  '<input type="text" data-owner-other aria-label="'+(beneficiaries?'مستفيد آخر':'مسؤول آخر')+'" placeholder="'+(beneficiaries?'اكتب اسم المستفيد':'اكتب مسؤولًا آخر')+'" value="'+esc(state.other)+'" '+(state.other?'':'hidden')+'></fieldset></details>';
}
function p2ExecutorRead(editor){
 const owners=[...new Set([...editor.querySelectorAll('[data-owner-role]:checked')].map(input=>input.value))];
 const other=editor.querySelector('[data-owner-other-toggle]')?.checked?editor.querySelector('[data-owner-other]').value.trim():'';
 return {owners,ownerOther:other,owner:[...owners,other].filter(Boolean).join('، ')};
}
function p2ExecutorRefreshChips(editor){
 const {owners,ownerOther}=p2ExecutorRead(editor);
 editor.querySelector('[data-owner-chips]').innerHTML=p2ExecutorChips([...owners,ownerOther].filter(Boolean),editor.dataset.ownerPlaceholder);
 editor.querySelector('[data-owner-recommendation]').hidden=editor.dataset.ownerExplicit==='true'||!owners.length;
}
function p2ExecutorSetSuggested(editor,context){
 const suggestions=p2ExecutorRecommend(context);
 if(editor.dataset.ownerExplicit==='true')return;
 const hint=editor.querySelector('[data-owner-recommendation]');
 hint.hidden=!suggestions.length;
 hint.textContent='مقترح: '+suggestions.join('، ');
}
document.addEventListener('input',event=>{
 const control=event.target,editor=control.closest('[data-executor-editor]');
 if(!editor)return;
 if(control.matches('[data-owner-search]')){
  const query=p2ExecutorNormalize(control.value);
  editor.querySelectorAll('[data-owner-option]').forEach(option=>{
   option.hidden=!p2ExecutorNormalize(option.textContent).includes(query);
  });
  return;
 }
 if(!control.matches('[data-owner-role],[data-owner-other-toggle],[data-owner-other]'))return;
 editor.dataset.ownerExplicit='true';
 editor.dataset.ownerTouched='true';
 const other=editor.querySelector('[data-owner-other]');
 other.hidden=!editor.querySelector('[data-owner-other-toggle]').checked;
 if(control.matches('[data-owner-other-toggle]')&&!other.hidden)other.focus();
 p2ExecutorRefreshChips(editor);
});
document.addEventListener('keydown',event=>{
 if(event.key==='Enter'&&event.target.matches('[data-owner-search]'))event.preventDefault();
});
