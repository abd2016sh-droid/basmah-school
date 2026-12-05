function p2AnalysisPercent(value) {
  const text = String(value ?? '').trim().replace(/[٠-٩۰-۹]/g, digit =>
    String(digit.charCodeAt(0) - (digit <= '٩' ? 0x660 : 0x6f0))).replace('٫', '.');
  return /^\d+(?:\.\d+)?$/.test(text) && Number(text) <= 100 ? Number(text) : null;
}

function p2AnalysisFingerprint(value) {
  let hash = 0xcbf29ce484222325n;
  for (const character of JSON.stringify(value)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(character.codePointAt(0))) * 0x100000001b3n);
  }
  return hash.toString(16);
}

function p2AnalysisReference(domain, row) {
  if (String(row.authoritySuggestion || '').trim()) return row.authoritySuggestion;
  const code = p2NormalizePlanCode(row.code);
  return code ? improvementDomains[domain]?.indicators.find(item => p2NormalizePlanCode(item.code) === code)?.suggestion || '' : '';
}

function p2AnalysisSnapshot(current = school, performance = p2State().performance) {
  const assessments = Object.fromEntries(['external', 'self'].map(kind => [kind, {
    overall: p2AnalysisPercent(performance[kind]?.overall),
    domains: Object.entries(p2DomainNames).map(([id, name]) => ({
      id, name, percent: p2AnalysisPercent(performance[kind]?.domains?.[id]),
    })),
  }]));
  const indicators = Object.entries(p2DomainNames).flatMap(([id, domain]) =>
    (current.improvementTemplates?.[id]?.rows || []).flatMap(row => {
      const name = String(row.indicator || '').trim();
      if (row.linkedIndicatorId || !name) return [];
      return [{ id, domain, code: String(row.code || '').trim(), name,
        percent: p2AnalysisPercent(row.score), target: p2AnalysisPercent(row.target),
        authority: p2AnalysisReference(id, row) }];
    }));
  return { assessments, indicators };
}

function p2LocalPerformance(snapshot) {
  const { assessments, indicators } = snapshot;
  const domains = Object.fromEntries(Object.entries(assessments).map(([kind, data]) => [kind, data.domains]));
  const overall = Object.fromEntries(Object.entries(assessments).map(([kind, data]) => [kind, data.overall]));
  const measured = indicators.filter(row => row.percent !== null);
  const ranked = measured.slice().sort((a, b) => a.percent - b.percent || a.name.localeCompare(b.name, 'ar'));
  const label = value => schoolPerformanceLevel(value)?.label || 'غير مقاس';
  const percent = value => p2Ar(value) + '٪';
  const reference = row => (row.code ? '[' + row.code + '] ' : '') + row.name + ' (' + percent(row.percent) + ')';
  const named = row => row.name + ' (' + percent(row.percent) + '، ' + label(row.percent) + ')';
  const strongest = ranked.filter(row => row.percent >= 90).slice(-3).reverse();
  const gap = row => (row.target ?? 75) - row.percent;
  const weak = ranked.filter(row => row.percent < 75 || gap(row) > 0)
    .sort((a, b) => gap(b) - gap(a) || Number(b.id === 'outcomes') - Number(a.id === 'outcomes') || a.percent - b.percent);
  const gaps = weak.slice(0, 3);
  const evaluatedDomains = domains.external.some(row => row.percent !== null) ? domains.external : domains.self;
  const measuredDomains = evaluatedDomains.filter(row => row.percent !== null).sort((a, b) => a.percent - b.percent);
  const suitable = (rows, domainRows) => rows.length ? rows.map(reference).join('\n') :
    domainRows.length ? domainRows.map(named).join('\n') : '';
  const comparison = ['external', 'self'].flatMap(kind => overall[kind] === null ? [] :
    [(kind === 'external' ? 'التقويم الخارجي' : 'التقويم الذاتي') + ' عند مستوى ' + label(overall[kind])]);
  const summary = comparison.length ? comparison.join('، ') + '.' :
    measuredDomains.length ? 'تتوفر نتائج لبعض المجالات دون نسبة عامة معتمدة.' : 'لا توجد نسبة عامة معتمدة في السجل.';
  const covered = ' تتوفر قياسات لـ ' + p2Ar(measured.length) + ' من ' + p2Ar(indicators.length) + ' مؤشرًا.';
  const interpretation = measuredDomains.length > 1
    ? 'في ' + (evaluatedDomains === domains.external ? 'التقويم الخارجي' : 'التقويم الذاتي') +
      ' تتراوح درجات المجالات من ' + named(measuredDomains[0]) + ' إلى ' + named(measuredDomains.at(-1)) +
      '. راجع المؤشرات التي تقف وراء الفارق قبل اختيار تدخل.'
    : 'النتائج المتاحة لا تكفي للمقارنة بين المجالات. راجع المؤشرات المقاسة والبيانات التي تحتاج إلى استكمال.';
  const priorityPlan = (gaps.length ? gaps : strongest.slice(0, 1)).map(row => {
    const program = planProposalOptions(row.id, { indicator:row.name, score:row.percent, authoritySuggestion:row.authority }).proposals[0];
    return { priority:reference(row), action:program.title + '\n' + program.steps,
      owner:planProposalProfiles[row.id][1], evidence:program.evidence, impact:program.impact };
  });
  if (!priorityPlan.length && measuredDomains.length) {
    const focus = measuredDomains[0];
    const program = planProposalProfiles[focus.id];
    priorityPlan.push({priority:named(focus), action:program[2]+'، ثم '+program[3]+'.',
      owner:program[1], evidence:program[4], impact:program[5]});
  }
  const analysis = { summary:summary + (indicators.length ? covered : ''), interpretation,
    strengths:suitable(strongest, measuredDomains.filter(row=>row.percent>=90).slice(-2).reverse()) ||
      'لا تظهر في القياسات المتاحة نتائج في مستوى التميز.',
    gaps:suitable(gaps, measuredDomains.filter(row=>row.percent<75).slice(0,2)) ||
      'لا تظهر فجوات وفق الحدود المستخدمة في القياسات المتاحة.' ,
    priorities:priorityPlan.map(item=>item.priority).join('\n') || 'استكمل قياس المؤشرات ذات الصلة قبل ترتيب الأولويات.',
    interventions:priorityPlan.map(item=>item.action).join('\n') || 'وثّق خط الأساس أولًا، ثم حدّد التدخل المناسب.',
    conclusion:'اربط كل تدخل بشاهد محدد وطريقة قياس، ثم قارن النتيجة بخط الأساس بأداة مماثلة.',
    priorityPlan,
  };
  if (indicators.length > measured.length) analysis.gaps += '\nالمؤشرات غير المقاسة تحتاج إلى استكمال القياس.';
  for (const [id, field] of Object.entries(p2AnalysisDomains)) {
    const rows = ranked.filter(row => row.id === id);
    const scores = ['external', 'self'].flatMap(kind => domains[kind].find(domain => domain.id === id && domain.percent !== null) || []);
    if (!rows.length && !scores.length) continue;
    const weakest = rows[0], strongestInDomain = rows.at(-1);
    analysis[field] = (rows.length ? 'من المؤشرات المقاسة: ' + reference(weakest) +
      (rows.length > 1 ? '، وأعلى نتيجة للمؤشر ' + reference(strongestInDomain) : '') + '. ' :
      'تتوفر درجة للمجال، والمؤشرات التفصيلية بحاجة إلى قياس. ') + planProposalProfiles[id][2] + '.';
  }
  const evidence = [...new Set([...gaps,...strongest,...Object.keys(p2DomainNames)
    .flatMap(id=>ranked.find(row=>row.id===id)||[])])].map(({ code, name, domain, percent })=>({code,name,domain,percent}));
  return {source:'local', fingerprint:p2AnalysisFingerprint(snapshot), createdAt:new Date().toISOString(),
    analysis, domains, overall, evidence, hasMeasurements:Boolean(measured.length || measuredDomains.length ||
      Object.values(overall).some(Number.isFinite))};
}

function p2PerformanceAiPath(resource, schoolId) {
  return 'performance/' + resource + '?schoolId=' + encodeURIComponent(schoolId);
}

function p2StrategicSnapshot() {
  const swot = p2State().swot;
  const groups = Object.fromEntries(p2SwotGroups.map(([key]) => [
    key, [...new Set((swot[key]?.items || []).map(item => String(item ?? '').trim()).filter(Boolean))]
  ]));
  const indicators = p2PriorityCandidates().filter(({row}) => String(row.indicator || '').trim())
    .map(({key, domain, row, score}) => ({
      key, domain, code: String(row.code || '').trim(), name: row.indicator.trim(), percent: score
    }));
  const measuredKeys = new Set(indicators.map(row => row.key));
  const priorities = p2Priorities().map(item => item.key).filter(key => measuredKeys.has(key));
  return {year: String(school.basic?.academicYear || '').trim(), groups, indicators, priorities};
}

function p2LocalStrategicReading({groups, indicators, priorities}) {
  if (!indicators.length || Object.values(groups).some(items => !items.length)) return '';
  const measured = indicators.slice().sort((a, b) => a.percent-b.percent);
  const candidates = priorities.map(key => indicators.find(row => row.key === key)).filter(Boolean);
  const focus = candidates[0] || measured[0];
  const high = measured.at(-1);
  const tokens = value => new Set((value.normalize('NFKC').replace(/[أإآ]/g,'ا')
    .replace(/[\u064b-\u065f]/g,'').match(/[\p{L}]{4,}/gu) || []).map(word => word.replace(/^ال/, '')));
  function relevance(item, ...context) {
    const terms = tokens(context.join(' '));
    return [...tokens(item)].filter(word => terms.has(word)).length;
  }
  function closest(items, ...context) {
    return items.reduce((best, item) => relevance(item,...context) > relevance(best,...context) ? item : best);
  }
  const point = value => '«'+value.replace(/\s+/g,' ')+'»';
  const measure = row => point(row.name)+' ('+p2Ar(row.percent)+'٪)';
  const strength = closest(groups.strengths, high.name);
  const weakness = closest(groups.weaknesses, focus.name);
  const opportunity = closest(groups.opportunities, high.name, strength);
  const recovery = closest(groups.opportunities, focus.name, weakness);
  const challenge = closest(groups.threats, focus.name, weakness);
  const next = candidates.find(row => row.name !== focus.name);
  const hasSpread=high.percent>focus.percent;
  const benchmark = high.key===focus.key ? '' :
    hasSpread ? ' يسجّل '+measure(high)+' أعلى نسبة بين المؤشرات المقاسة، بفارق '+
      p2Ar(Number((high.percent-focus.percent).toFixed(2)))+' نقطة مئوية عن مؤشر الأولوية.':
      ' يتساوى أعلى قياس وقياس مؤشر الأولوية، لذلك يفيد الرجوع إلى تفاصيل الممارسة عند تحديد ما يصلح للتوسّع.';
  const extension = relevance(opportunity,strength,high.name)
    ? 'يُقترح اختبار توظيف هذه الفرصة في توسيع الممارسة المرتبطة بجانب القوة، على نطاق محدود أولًا.'
    : 'تبدأ الاستفادة بفحص ما يمكن أن توفره الفرصة لدعم جانب القوة، ثم تجربة ما يثبت ارتباطه بالممارسة.';
  const mitigation = relevance(challenge,focus.name,weakness)
    ? 'ضع إجراءً احتياطيًا مرتبطًا بتعثر هذا المؤشر، واستخدم جانب القوة المذكور للمحافظة على استمرارية العمل.'
    : 'حدّد أولًا موضع تأثير التحدي في سير العمل. إذا طال التنفيذ، فاستفد من جانب القوة لحماية استمرارية الإجراء، وخفّف أثر الضعف بخطوة بديلة قابلة للمتابعة.';
  const firstStep = {
    outcomes:'حلّل نتائج مهمة قصيرة لرصد المهارة الأكثر تعثرًا، ثم أعد قياسها بعد التدخل',
    teaching:'راجع عينة من أعمال المتعلمين والممارسات الصفية، وجرّب تعديلًا واحدًا قابلًا للملاحظة',
    management:'راجع خطوات الإجراء القائم، وحدّد موضع التعثر، ثم اختبر تبسيط خطوة واحدة',
    environment:'نفّذ جولة حصر مركزة، ورتّب الملاحظات بحسب أثرها، ثم تحقّق من إغلاق الأعلى أولوية'
  }[focus.domain];
  const support = opportunity === recovery ? 'الفرصة نفسها' : 'فرصة '+point(recovery);

  return [
    'يورد تحليل المدرسة '+point(strength)+' ضمن جوانب القوة، و'+point(opportunity)+' ضمن الفرص.'+
      benchmark+' '+extension,
    'تسجّل المدرسة '+point(weakness)+' ضمن جوانب الضعف، ويظهر '+measure(focus)+
      ' ضمن المؤشرات التي تستحق المتابعة. يُقترح فحص مدى ملاءمة '+support+
      ' لمعالجة سبب التعثر. ويذكر السجل '+point(challenge)+' ضمن التحديات. '+mitigation,
    'تبدأ المتابعة بالمؤشر السابق. '+firstStep+
      '، مع تحديد مسؤول التنفيذ وموعد المراجعة. '+
      (next ? 'ويُراجع بعده مؤشر '+measure(next)+' عند تحويل قائمة الأولويات إلى إجراءات. ' : 'وتُحدد التدخلات التالية بعد استكمال القياس. ')+
      'تُراجع النتائج بالطريقة نفسها لتقرير ما يُوسَّع من الممارسات الناجحة وما يحتاج إلى تعديل.'
  ].join('\n\n');
}
