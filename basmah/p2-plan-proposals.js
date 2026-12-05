const planProposalFields = [
  ['title', 'اسم البرنامج', 90], ['goal', 'الهدف', 180], ['steps', 'خطوات التنفيذ', 300],
  ['audience', 'الفئة المستهدفة', 90], ['evidence', 'الشاهد المقترح', 140], ['impact', 'قياس الأثر', 180],
];

function planProposalTitle(text) {
  return String(text ?? '').trim().split(/\r?\n/, 1)[0].normalize('NFKC')
    .replace(/^(?:[•◦▪–-]\s*|\p{Nd}+[.)-]\s+)/u, '').toLowerCase()
    .replace(/[أإآٱ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ـ/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
}

function planProposalNewActions(values, existing, newId = () => crypto.randomUUID()) {
  const known = new Set(existing.map(action => planProposalTitle(action.text)).filter(Boolean));
  const actions = [];
  for (const value of values) {
    const title = planProposalTitle(value.title);
    if (!title || known.has(title)) continue;
    known.add(title);
    actions.push({
      id: newId(), owner: '', schedule: {}, status: '', proposalSource: value.mode === 'ai' ? 'ai' : 'local',
      text: [value.title, ...planProposalFields.slice(1).map(([key, label]) =>
        label + ' — ' + value[key])].join('\n'),
    });
  }
  return actions;
}

function planProposalDialog(indicator, options, adopt, hybrid) {
  const dialog = document.createElement('dialog');
  dialog.className = 'p2-dialog plan-proposal-dialog';
  dialog.dir = 'rtl';
  dialog.setAttribute('aria-labelledby', 'plan-proposal-title');
  dialog.innerHTML = '<h2 id="plan-proposal-title">اقتراح برامج تحسينية</h2><p>' +
    esc(indicator) + '</p><form method="dialog"><button value="close">إغلاق</button> <button type="button" data-proposal-print>طباعة المقترحات / حفظ PDF</button></form>' +
    (options.authority.length ? '<details><summary>النص المرجعي من مقترحات الهيئة</summary><ol>' +
      options.authority.map(source => '<li>' + esc(source) + '</li>').join('') + '</ol></details>' : '') +
    '<h3>البرامج المجانية</h3><div class="plan-proposal-cards" data-proposal-list="local"></div>'+
    '<h3>برامج إضافية بالذكاء الاصطناعي</h3><div class="plan-proposal-cards" data-proposal-list="ai"></div>'+
    '<div class="plan-proposal-controls"><button type="button" data-proposal-ai disabled>اقتراح برامج إضافية بالذكاء الاصطناعي</button>'+
    '<span data-proposal-quota aria-live="polite"></span></div>'+
    '<div class="plan-proposal-controls">'+(hybrid?.save?'<button type="button" data-proposal-save>حفظ البطاقات</button>':'')+
    '<button type="button" data-proposal-bulk disabled>إضافة المحدد إلى إجراءات التحسين</button>'+
    '<p data-proposal-message role="status"></p></div>';
  const bulk = dialog.querySelector('[data-proposal-bulk]');
  const print = dialog.querySelector('[data-proposal-print]');
  const run = dialog.querySelector('[data-proposal-ai]');
  const quota = dialog.querySelector('[data-proposal-quota]');
  const message = dialog.querySelector('[data-proposal-message]');
  const selected = () => [...dialog.querySelectorAll('[data-proposal-select]:checked')].map(input => input.closest('fieldset'));
  const cardsFor = mode => [...dialog.querySelectorAll('fieldset[data-proposal-mode="'+mode+'"]')];
  const label = (mode, source) => mode==='ai'?'برنامج إضافي بالذكاء الاصطناعي':
    source?'برنامج مستنبط من مقترح الهيئة '+p2Ar(source):'برنامج مجاني يستند إلى المؤشر';
  let config=null,busy=false;
  function paintQuota(){
    run.disabled=busy||!config?.enabled||config.remaining===0;
    quota.textContent=config?.enabled?'المتبقي اليوم: '+p2Ar(config.remaining)+' من ٣.':'';
  }
  function renderCards(mode, proposals, stale=false){
    const list = dialog.querySelector('[data-proposal-list="'+mode+'"]');
    list.innerHTML = (stale?'<p>تغيّرت بيانات المؤشر منذ حفظ هذه البطاقات. راجعها قبل اعتمادها.</p>':'')+
      proposals.map((proposal,index)=>'<fieldset class="plan-proposal-card" data-proposal-mode="'+mode+
        '" data-proposal-source="'+(Number(proposal.source)||0)+'"><legend>المقترح '+p2Ar(index+1)+
        '</legend><p>'+esc(label(mode,proposal.source))+'</p><div class="plan-proposal-fields">'+
        planProposalFields.map(([key,name,limit])=>'<label>'+name+'<textarea rows="'+(key==='steps'?3:2)+
          '" maxlength="'+limit+'" data-proposal-field="'+key+'">'+esc(proposal[key])+'</textarea></label>').join('')+
        '</div><div class="plan-proposal-controls"><label><input type="checkbox" data-proposal-select> تحديد للإضافة</label>'+
        '<button type="button" data-proposal-add>إضافة إلى إجراءات التحسين</button></div></fieldset>').join('');
  }
  function valuesFrom(cards){
    const values=[];
    for(const card of cards){
      const fields=[...card.querySelectorAll('[data-proposal-field]')];
      values.push({mode:card.dataset.proposalMode,source:Number(card.dataset.proposalSource),
        ...Object.fromEntries(fields.map(field=>[field.dataset.proposalField,field.value.trim()]))});
    }
    return values;
  }
  const fingerprint=hybrid?.fingerprint;
  const saved={...hybrid?.saved};
  dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault()});
  dialog.querySelector('form').addEventListener('submit',event=>{if(busy)event.preventDefault()});
  renderCards('local',saved.local?.proposals||options.proposals,saved.local&&saved.local.fingerprint!==fingerprint);
  renderCards('ai',saved.ai?.proposals||[],saved.ai&&saved.ai.fingerprint!==fingerprint);
  // A saved reference index belongs to the original wording, so suppress it after a source change.
  if(saved.local&&saved.local.fingerprint!==fingerprint){
    for(const card of cardsFor('local')){
      card.dataset.proposalSource='0';
      card.querySelector('p').textContent='برنامج مجاني محفوظ';
    }
    const refresh=document.createElement('button');
    refresh.type='button';refresh.textContent='تحديث البرامج المجانية';
    refresh.onclick=()=>{delete saved.local;renderCards('local',options.proposals);bulk.disabled=selected().length===0;refresh.remove()};
    dialog.querySelector('[data-proposal-list="local"]').before(refresh);
  }
  dialog.addEventListener('change',()=>{bulk.disabled=selected().length===0});
  dialog.addEventListener('click',async event=>{
    if(busy)return;
    if(event.target===run){
      if(!config?.enabled||!config.remaining||!confirm('سيستهلك توليد البرامج الإضافية طلبًا مدفوعًا من الحصة اليومية للمدرسة. هل تتابع؟'))return;
      if(cardsFor('ai').length&&!confirm('سيستبدل التوليد بطاقات الذكاء الاصطناعي السابقة في هذا المؤشر. تبقى الإجراءات التي أضفتها للخطة محفوظة. هل تتابع؟'))return;
      busy=true;paintQuota();message.textContent='جارٍ اقتراح البرامج الإضافية…';
      try{
        const result=await hybrid.generate();
        config.remaining=result.remaining;
        if(!dialog.open)return;
        renderCards('ai',result.proposals);
        bulk.disabled=selected().length===0;
        const entry={proposals:result.proposals,createdAt:result.createdAt,fingerprint};
        await hybrid.save({ai:entry});
        saved.ai=entry;
        message.textContent='حُفظت البرامج الإضافية في سجل المؤشر. يمكنك تعديلها أو إضافتها للخطة.';
      }catch(error){
        if(Number.isInteger(error.data?.remaining))config.remaining=error.data.remaining;
        message.textContent=error.message||'تعذر توليد المقترحات أو حفظها.';
      }finally{busy=false;paintQuota()}
      return;
    }
    const single=event.target.closest('[data-proposal-add]');
    const printing=event.target===print;
    const saving=event.target.matches('[data-proposal-save]');
    if(!printing&&!saving&&!single&&event.target!==bulk)return;
    const cards=printing||saving?[...cardsFor('local'),...cardsFor('ai')]:single?[single.closest('fieldset')]:selected();
    const values=valuesFrom(cards);
    if(!values)return;
    if(printing){
      const title='مقترحات البرامج التحسينية';
      const references=options.authority.map(source=>'<li>'+esc(source)+'</li>').join('');
      const blocks=values.map(({title:name,mode,source,...value})=>
        '<section class="school-analysis-block"><h2>'+esc(name)+'</h2><p>'+esc(label(mode,source))+'</p><dl>'+
        planProposalFields.slice(1).map(([key,name])=>'<dt><b>'+name+'</b></dt><dd style="white-space:pre-line">'+
          esc(value[key])+'</dd>').join('')+'</dl></section>').join('');
      p2ShowPrint('<section class="p2-print-section school-analysis-report">'+p2PrintHeader(title,'','مكة المكرمة')+
        '<p>'+esc(indicator)+'</p>'+(references?'<h2>النص المرجعي من مقترحات الهيئة</h2><ol>'+references+'</ol>':'')+
        blocks+'</section>',false,{title,paper:'A4'}).catch(error=>toast(error.message));
      return;
    }
    if(saving){
      busy=true;paintQuota();
      try{
        const groups=Object.fromEntries(['local','ai'].flatMap(mode=>{
          const proposals=values.filter(value=>value.mode===mode);
          return proposals.length?[[mode,{proposals,fingerprint:saved[mode]?.fingerprint||fingerprint,
            createdAt:saved[mode]?.createdAt||new Date().toISOString()}]]:[];
        }));
        await hybrid.save(groups);
        Object.assign(saved,groups);
        message.textContent='حُفظت البطاقات في سجل المؤشر.';
      }catch(error){message.textContent=error.message||'تعذر حفظ البطاقات.'}
      finally{busy=false;paintQuota()}
      return;
    }
    const result=adopt(values);
    if(result===null){message.textContent='أُغلقت صفحة المؤشر. أعد فتحها لإضافة المقترحات.';return}
    cards.forEach(card=>{card.querySelector('[data-proposal-select]').checked=false});
    bulk.disabled=selected().length===0;
    const skipped=cards.length-result;
    message.textContent=(result?'أُضيفت إلى الخطة: '+p2Ar(result)+'. ':'')+
      (skipped?'تجاوزت المقترحات المكررة: '+p2Ar(skipped)+'.':'');
  });
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  p2OpenWorkPage(dialog);
  if(hybrid?.config)hybrid.config().then(value=>{config=value;paintQuota()}).catch(()=>{});
}

const planProposalProfiles = {
  management: ['تحسين إجراءات العمل المدرسي', 'قيادة المدرسة وفريق التميز',
    'راجع عينة من السجلات وحدد إجراءً يحتاج إلى تحسين', 'جرّب آلية عمل قصيرة وحدد المسؤول وموعد المراجعة',
    'نسخة الإجراء وسجل متابعة تطبيقه', 'قارن نسبة السجلات المستوفية لمعيار المؤشر قبل التطبيق وبعده'],
  teaching: ['تطوير الممارسة الصفية', 'المعلمون ومنسقو المواد',
    'راجع عينة من الخطط أو الزيارات الصفية وحدد ممارسة تحتاج إلى تطوير', 'خطط درسًا تطبيقيًا وجرب الممارسة مع تغذية راجعة للمعلم',
    'خطة الدرس وبطاقة ملاحظة صفية', 'قارن تحقق الممارسة في زيارتين باستخدام بطاقة الملاحظة نفسها'],
  environment: ['تحسين البيئة المدرسية', 'الفريق المسؤول عن البيئة المدرسية والمستفيدون',
    'نفّذ جولة ميدانية واحصر الملاحظات المرتبطة بالمؤشر', 'عالج الملاحظات ذات الأولوية وأعد الجولة للتحقق من المعالجة',
    'قائمة تحقق ميدانية وسجل إغلاق الملاحظات', 'قارن نسبة عناصر القائمة المستوفاة في الجولتين'],
  outcomes: ['رفع إتقان المهارة المستهدفة', 'الطلاب المعنيون ومعلمو المواد',
    'حلل نتائج عينة من أعمال الطلاب وحدد مهارة أولوية', 'نفّذ أنشطة علاجية أو إثرائية قصيرة حسب مستوى الإتقان',
    'نماذج أعمال الطلاب وسجل التقييم القبلي والبعدي', 'قارن نسبة الطلاب المتقنين للمهارة بأداتين متكافئتين'],
};

const planProposalTopics = [
  [/الأسرة|أولياء|شراكة|المجتمع|تواصل/, ['تعزيز مشاركة الأسرة والمجتمع', 'الأسر وفريق الشراكة المدرسية',
    'حدد الفئة المستهدفة واحتياجها وقناة التواصل المناسبة', 'نفّذ نشاطًا محددًا واجمع التغذية الراجعة من المشاركين',
    'سجل المشاركة وملخص التغذية الراجعة', 'تابع نسبة الاستجابة والمشاركة مقارنة بالنشاط السابق المماثل']],
  [/قراء|إملاء|كتاب[ةي]|تعبير|فهم المقروء/, ['تنمية مهارات القراءة والكتابة', 'الطلاب المعنيون ومعلمو اللغة',
    'شخّص المهارة بعينة قراءة أو كتابة وحدد نمط الخطأ', 'درّب الطلاب في مجموعات صغيرة ثم قدّم مهمة مكافئة',
    'عينات أداء قبل التدريب وبعده', 'قارن نسبة إتقان المهارة وفق معيار تصحيح موحد']],
  [/حساب|رياضي|حل المسائل|تفكير/, ['تدريب الطلاب على حل المسائل', 'الطلاب المعنيون ومعلمو المواد',
    'استخدم مهمة قصيرة لتحديد مرحلة التعثر في الحل', 'درّب الطلاب على شرح خطوات الحل ثم حل مسألة مشابهة باستقلال',
    'أوراق عمل ونماذج حلول الطلاب', 'قارن نسبة الحلول الصحيحة مع تفسير الخطوات قبل التدريب وبعده']],
  [/خطة|تخطيط|أهداف|مؤشرات أداء|مراجعة.*الأداء/, ['متابعة الخطة المدرسية', 'قيادة المدرسة وفريق التخطيط',
    'راجع الأهداف وحدد ما يفتقر إلى مسؤول أو موعد أو مقياس', 'حدّث بطاقة المتابعة وراجع التقدم في اجتماع دوري قصير',
    'بطاقات متابعة ومحضر المراجعة', 'قارن نسبة الأهداف المكتملة العناصر قبل المراجعة وبعدها']],
  [/تدريس|صف[ية]|استراتيج|تعلم نشط|تنويع|تمايز/, ['تطبيق ممارسة صفية موجهة', 'معلمو المواد والطلاب المستفيدون',
    'حدد ممارسة مرتبطة بالمؤشر بالاستناد إلى ملاحظة صفية', 'نفّذ درسًا تطبيقيًا وتبادل الملاحظات ثم أعد التطبيق',
    'نموذج درس وبطاقتا زيارة صفية', 'قارن تحقق الممارسة ومشاركة الطلاب باستخدام البنود نفسها']],
  [/سلامة|صيانة|مرافق|مخاطر|إخلاء|أمن/, ['جولة تحقق من سلامة البيئة', 'فريق الأمن والسلامة والإدارة',
    'احصر المخاطر في المنطقة ذات الصلة ورتّبها حسب الأولوية', 'حدد مسؤول المعالجة وتحقق من إغلاق كل ملاحظة ميدانيًا',
    'قائمة المخاطر وسجل إغلاق الملاحظات', 'قارن عدد المخاطر المفتوحة والمتكررة في جولتين']],
  [/غياب|مواظبة|انضباط|حضور/, ['دعم الانتظام المدرسي', 'الطلاب المعنيون وفريق التوجيه الطلابي',
    'حلل تكرار الغياب وحدد الفئة التي تحتاج إلى متابعة', 'تابع الحالات أسبوعيًا ونفّذ تدخلًا ملائمًا بالتعاون مع الأسرة',
    'سجل متابعة الحالات والحضور', 'قارن معدل الغياب في فترتين متساويتين للفئة نفسها']],
];

function planProposalOptions(domain, indicator) {
  const unique = values => [...new Map(values.map(value => [planProposalTitle(value), value])
    .filter(([key]) => key)).values()];
  const authority = unique(p2PlanProposalLines(indicator.authoritySuggestion || p2AnalysisReference(domain,indicator)));
  const name = String(indicator.indicator || '').trim().replace(/\s+/g, ' ');
  const shorten = (text, limit) => text.length > limit ? text.slice(0, limit - 1).trimEnd() + '…' : text;
  const topicFor = text => planProposalTopics.find(([match]) => match.test(text))?.[1];
  const score = p2Score(indicator.score);
  const intent = score === null ? 'تحقق من مستوى الممارسة ثم حسّن تنفيذها' :
    score >= 90 ? 'حافظ على الأداء وتابع استمراره' : 'حسّن الممارسة وتحقق من أثرها';
  const build = (reference, source) => {
    const [label, audience, first, second, evidence, impact] =
      topicFor(reference) || topicFor(name) || planProposalProfiles[domain];
    return {
      source,
      title: source ? shorten(reference.replace(/^[\s•◦▪–\d٠-٩.)-]+/u, '').split(/\n/)[0], 90) || label : label,
      goal: shorten(intent + ' في المؤشر «' + shorten(name, 115) + '».', 180),
      steps: '١. ' + first + '.\n٢. ' + second + (source ? '، وحدد كيف يحقق ذلك المقترح المرجعي.' : '.') + '\n٣. سجّل النتيجة وحدد الإجراء التالي.',
      audience, evidence, impact,
    };
  };
  const proposals = authority.length ? authority.map((reference, index) => build(reference, index + 1)) :
    [build('', 0)];
  return { authority, proposals };
}
