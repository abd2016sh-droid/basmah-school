const p2ListTypes = [
  ['none','بدون تعداد',''], ['dot','نقطة (•)','•'], ['circle','دائرة فارغة (◦)','◦'],
  ['square','مربع (▪)','▪'], ['dash','شرطة (–)','–'], ['number','ترقيم (1، 2، 3)',''],
  ['letter','حروف (أ، ب، ج)',''], ['check','علامة صح (✓)','✓']
];
const p2ListToken = /\[\[basmah-list-v1:([a-zA-Z0-9%_.!~*()'-]+)\]\]/g;
function p2DecodeList(value) {
  const token = [...value.matchAll(p2ListToken)][0];
  if (!token || token[0] !== value) return null;
  try {
    const list = JSON.parse(decodeURIComponent(token[1]));
    const valid = type => p2ListTypes.some(([key]) => key === type);
    return list && valid(list.type) && Array.isArray(list.items) && list.items.every(item =>
      item && typeof item.text === 'string' && (!item.type || valid(item.type))) ? list : null;
  } catch { return null; }
}
function p2PlainVisionText(value) {
  const list = p2DecodeList(String(value ?? ''));
  return list ? list.items.map(item => item.text).join('\n') : String(value ?? '');
}
function p2ListElement(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}
function p2ListMark(type,index) {
  if (type === 'number') return (index+1)+'.';
  if (type !== 'letter') return p2ListTypes.find(([key]) => key === type)[2];
  const letters = Array.from('أبجدهوزحطيكلمنسعفصقرشتثخذضظغ');
  let n = index+1, letter = '';
  while (n > 0) { n--; letter = letters[n%letters.length]+letter; n = Math.floor(n/letters.length); }
  return letter+'.';
}
function p2FormatLists(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.data.includes('[[basmah-list-v1:') && !node.parentElement.closest('textarea,script,style,option,[contenteditable],[data-basmah-rendered-list]')) nodes.push(node);
  }
  for (const node of nodes) {
    const output = document.createDocumentFragment();
    let end = 0;
    for (const token of node.data.matchAll(p2ListToken)) {
      const list = p2DecodeList(token[0]);
      if (!list) continue;
      output.append(node.data.slice(end, token.index));
      const group = p2ListElement('span');
      group.setAttribute('role','list');
      group.dir = 'rtl';
      group.dataset.basmahRenderedList = '';
      group.style.cssText = 'display:block;text-align:start;max-width:100%';
      list.items.filter(item => item.text.trim()).forEach((item,index) => {
        const mark = p2ListMark(item.type || list.type,index);
        const row = p2ListElement('span');
        row.setAttribute('role','listitem');
        row.style.cssText = 'display:flex;gap:.4em;margin-block:.18em;white-space:pre-wrap;overflow-wrap:anywhere';
        if (mark) row.append(p2ListElement('span',mark));
        const content = p2ListElement('span',item.text);
        content.style.minWidth = '0';
        row.append(content);
        group.append(row);
      });
      output.append(group);
      end = token.index+token[0].length;
    }
    if (end) { output.append(node.data.slice(end)); node.replaceWith(output); }
  }
}
function p2MountPlanActionList(field) {
  const domain=improvementTemplateKind;
  const box=field.closest('.template-edit-row');
  const editor=p2ListElement('div');
  editor.className='p2-action-list';
  field.hidden=true;
  field.after(editor);
  const readRow=()=>{
    const draft=Object.fromEntries([...box.querySelectorAll('[data-template-cell]')].map(input=>[input.dataset.templateCell,input.value]));
    const previous=p2Rows(domain).find(row=>row.id===draft.id);
    const legacyOwner=box.dataset.legacyExecutor?JSON.parse(box.dataset.legacyExecutor):{};
    return {...previous,...draft,...legacyOwner};
  };
  let updating=false;
  const sync=(row,actions)=>{
    planOperationsSaveActions(domain,row,actions);
    field.value=actions.map(action=>action.text).filter(Boolean).join('\n');
    updating=true;
    try{field.dispatchEvent(new Event('input',{bubbles:true}));}
    finally{updating=false;}
    p2QueueSave();
  };
  const getActions=()=>{
    const row=readRow();
    return planOperationsActions(domain,row,p2LinkedIndicator(row,p2Rows(domain))||row);
  };
  function draw(focusId){
    editor.replaceChildren();
    const actions=getActions();
    const button=(title,run,disabled=false)=>{
      const control=p2ListElement('button',title);
      control.type='button';control.disabled=disabled;control.onclick=run;
      return control;
    };
    for(const [index,action] of actions.entries()){
      const line=p2ListElement('div');
      line.className='p2-action-list-row';
      const input=p2ListElement('textarea');
      input.rows=2;input.value=action.text;
      input.setAttribute('aria-label','نص البند '+(index+1));
      const ownerSlot=p2ListElement('div');
      const context=()=>({domain,action:{text:input.value}});
      ownerSlot.innerHTML=p2ExecutorEditor(context(),action.ownerSuggested||action.ownerSelectionExplicit&&!p2ExecutorStored(action).length&&!action.ownerEdited?{}:action,'action:'+action.id);
      const owner=ownerSlot.firstElementChild;
      owner.dataset.actionOwner='';
      const modify=(patch)=>{
        const current=getActions();
        sync(readRow(),current.map(item=>item.id===action.id?{...item,...patch}:item));
      };
      input.addEventListener('input',()=>{
        if(owner.dataset.ownerExplicit==='true'){
          modify({text:input.value});
          return;
        }
        p2ExecutorSetSuggested(owner,context());
        modify({text:input.value,...p2ExecutorRead(owner),ownerSuggested:true,ownerSelectionExplicit:true});
      });
      owner.addEventListener('input',event=>{
        if(!event.target.matches('[data-owner-role],[data-owner-other-toggle],[data-owner-other]'))return;
        modify({...p2ExecutorRead(owner),ownerSelectionExplicit:true,ownerEdited:true,ownerSuggested:false});
      });
      const followup=p2ListElement('div');
      followup.className='p2-action-followup';
      const addField=(title,control)=>{
        const label=p2ListElement('label',title);
        label.append(control);
        followup.append(label);
      };
      const status=p2ListElement('select');
      const currentStatus=p2Status(action.status);
      for(const value of new Set([...p2ExecutionStatuses,currentStatus])){
        const option=p2ListElement('option',p2StatusLabel(value)||'اختر الحالة');
        option.value=value;status.append(option);
      }
      status.value=currentStatus;
      status.addEventListener('change',()=>modify({status:status.value}));
      addField('متابعة التنفيذ',status);
      const link=p2ListElement('input');
      link.type='url';link.dir='ltr';link.placeholder='https://';
      link.value=action.link||'';
      link.addEventListener('input',()=>modify({link:link.value.trim()}));
      addField('رابط الشاهد',link);
      const notes=p2ListElement('textarea');
      notes.rows=2;notes.value=action.notes||'';
      notes.addEventListener('input',()=>modify({notes:notes.value}));
      addField('ملاحظات التنفيذ',notes);
      const appointment=p2ListElement('div');
      appointment.className='p2-action-appointment';
      appointment.append(p2ListElement('b','موعد التنفيذ'));
      appointment.insertAdjacentHTML('beforeend',p2Schedule(action.schedule||{},'action-date:'+action.id));
      p2BindSchedules(appointment);
      const scheduleBox=appointment.querySelector('[data-schedule]');
      if(action.legacyDate&&!p2ScheduleText(action.schedule||{})){
        appointment.append(p2ListElement('small','الموعد السابق: '+action.legacyDate));
      }
      const saveSchedule=()=>modify({schedule:p2ReadSchedule(scheduleBox),scheduleExplicit:true,legacyDate:''});
      appointment.addEventListener('input',event=>{
        if(!event.target.matches('[data-sched="mode"]'))saveSchedule();
      });
      const change=(offset)=>{
        const current=getActions(),from=current.findIndex(item=>item.id===action.id);
        if(from<0)return;
        const [item]=current.splice(from,1);
        if(offset)current.splice(from+offset,0,item);
        sync(readRow(),current);draw();
      };
      const controls=p2ListElement('div');
      controls.className='p2-action-list-controls';
      controls.append(button('أعلى',()=>change(-1),!index),button('أسفل',()=>change(1),index===actions.length-1),button('حذف البند',()=>change(0)));
      line.append(input,ownerSlot,appointment,followup,controls);
      editor.append(line);
      if(action.id===focusId)input.focus();
    }
    editor.append(button('+ إضافة بند',()=>{
      const action={id:crypto.randomUUID(),text:'',status:'',notes:'',schedule:{mode:'week'},scheduleExplicit:true,owners:[],ownerSelectionExplicit:true};
      sync(readRow(),[...getActions(),action]);draw(action.id);
    }));
  }
  field.addEventListener('input',()=>{
    if(updating)return;
    const row=readRow(), remaining=[...getActions()];
    const actions=p2PlanProposalLines(field.value).map(text=>{
      const index=remaining.findIndex(action=>action.text===text);
      return index>=0?remaining.splice(index,1)[0]:{id:crypto.randomUUID(),text,status:'',notes:'',schedule:{mode:'week'},scheduleExplicit:true,owners:[],ownerSelectionExplicit:true};
    });
    sync(row,actions);draw();
  });
  draw();
}

function p2MountListField(field) {
  if (field.dataset.listMounted) return;
  field.dataset.listMounted = 'true';
  if(field.matches('#improvementTemplateForm [data-template-cell="actions"]')&&Object.hasOwn(improvementDomains,improvementTemplateKind)){
    p2MountPlanActionList(field);
    return;
  }
  const valuesField = field.dataset.templateField === 'values';
  let list = p2DecodeList(field.value);
  if (valuesField && !list) {
    list = {type:'dot',items:field.value ? [{text:field.value,type:'none'}] : []};
  }
  const editor = p2ListElement('div');
  editor.dir = 'rtl';
  editor.style.cssText = 'width:100%;min-width:0;display:grid;gap:.45rem;margin-block:.35rem;text-align:start';
  field.after(editor);
  function save() {
    field.value = list.items.some(item => item.text.trim())
      ? '[[basmah-list-v1:'+encodeURIComponent(JSON.stringify(list))+']]' : '';
    field.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function select(value, label, inherited) {
    const menu = p2ListElement('select');
    menu.setAttribute('aria-label',label);
    for (const [key,title] of (inherited ? [['','مثل الحقل'],...p2ListTypes] : p2ListTypes)) {
      const option = p2ListElement('option',title);
      option.value = key;
      menu.append(option);
    }
    menu.value = value;
    return menu;
  }
  function draw(focusIndex) {
    editor.replaceChildren();
    const markers = [];
    const refreshMarkers = () => markers.forEach((marker,index) => {
      marker.textContent = p2ListMark(list.items[index].type || list.type,index);
    });
    const button = (label, action, disabled=false) => {
      const control = p2ListElement('button',label);
      control.type = 'button';
      control.disabled = disabled;
      control.onclick = event => { event.preventDefault(); action(); };
      return control;
    };
    if (list) {
      field.hidden = true;
      field.style.display = 'none';
      const head = p2ListElement('div','نوع التعداد ');
      const menu = select(list.type,'نوع التعداد',false);
      menu.onchange = event => { event.stopPropagation(); list.type = menu.value; save(); refreshMarkers(); };
      head.append(menu);
      editor.append(head);
      list.items.forEach((item,index) => {
        const row = p2ListElement('div');
        const input = p2ListElement('textarea');
        input.rows = valuesField ? 1 : 2;
        input.dir = 'rtl';
        input.value = item.text;
        input.setAttribute('aria-label','نص البند '+(index+1));
        input.oninput = event => { event.stopPropagation(); item.text = input.value; save(); };
        input.onchange = event => event.stopPropagation();
        const options = p2ListElement('div');
        options.style.cssText = 'display:flex;flex-wrap:wrap;gap:.35rem;align-items:center';
        const menu = select(item.type || '','نوع تعداد البند '+(index+1),true);
        menu.onchange = event => { event.stopPropagation(); item.type = menu.value; save(); refreshMarkers(); };
        const move = offset => {
          const other = index+offset;
          [list.items[index],list.items[other]] = [list.items[other],list.items[index]];
          save(); draw(other);
        };
        options.append(menu,button('أعلى',()=>move(-1),index===0),
          button('أسفل',()=>move(1),index===list.items.length-1),
          button('حذف البند',()=>{ list.items.splice(index,1); save(); draw(); }));
        const line = p2ListElement('div');
        line.style.cssText = 'display:grid;grid-template-columns:1.6em minmax(0,1fr);align-items:center;gap:.35em';
        const marker = p2ListElement('span');
        marker.setAttribute('aria-hidden','true');
        markers.push(marker);
        line.append(marker,input);
        row.append(line,options);
        editor.append(row);
      });
    }
    refreshMarkers();
    editor.append(button(valuesField ? '+ إضافة قيمة' : '+ إضافة بند',()=>{
      if (!list) list = {type:'dot',items:field.value ? [{text:field.value,type:'none'}] : []};
      list.items.push({text:'',type:''});
      save(); draw(list.items.length-1);
    }));
    if (focusIndex !== undefined) editor.querySelectorAll('textarea')[focusIndex]?.focus();
  }
  draw();
}
function p2RefreshListFields() {
  const root = document.querySelector('#app');
  if (!root) return;
  const keys = new Set(['values','objectives','goals','actions','action','recommendations','recommendation','notes','strengths','opportunities','weaknesses','improvements','evidenceNotes','profileNotes']);
  root.querySelectorAll('textarea[data-template-field="vision"],textarea[data-template-field="mission"]').forEach(field => {
    const plain = p2PlainVisionText(field.value);
    if (plain !== field.value) field.value = plain;
  });
  root.querySelectorAll('textarea').forEach(field => {
    if (field.matches('[data-follow-notes],[data-priority-action],#p2AuthorityText') ||
        keys.has(field.dataset.templateField || field.dataset.templateCell || field.dataset.proField || field.dataset.publicBasic)) p2MountListField(field);
  });
  p2FormatLists(root);
}
// The embedded module creates its app root only when a school is opened.
const p2ObservedListRoots = new WeakSet();
function p2StartListFields() {
  const root = document.querySelector('#app');
  if (!root) return;
  if (!p2ObservedListRoots.has(root)) {
    p2ObservedListRoots.add(root);
    new MutationObserver(p2RefreshListFields).observe(root,{childList:true,subtree:true});
  }
  p2RefreshListFields();
}
const p2RenderWithLists = render;
render = function (...args) {
  const result = p2RenderWithLists.apply(this,args);
  p2StartListFields();
  return result;
};
p2StartListFields();
