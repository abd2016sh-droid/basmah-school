// Presentation and numeric input share the same digit alphabet.
var p2TeachingPeriods=Object.freeze(['الأولى','الثانية','العام الدراسي']);
var p2AnnualPeriod='العام الدراسي';
function p2PeriodLabel(value){const period=String(value||'').trim();if(period===p2AnnualPeriod)return 'طوال العام الدراسي';if(period==='الأولى'||period==='الثانية')return 'الفترة '+period;return period}
function p2PeriodOptionLabel(value){return String(value||'').trim()===p2AnnualPeriod?p2AnnualPeriod:p2PeriodLabel(value)}
function p2Digits(value){
 return String(value??'').replace(/[٠-٩۰-۹]/g,digit=>
  String(digit.charCodeAt(0)-(digit<='٩'?0x660:0x6f0)));
}
function p2NumericText(value){return p2Digits(value).replace(/٫/g,'.')}
function p2DisplayDigits(value){
 // A URL or e-mail address can contain significant Unicode characters.
 return String(value??'').replace(/(?:https?:\/\/|www\.)[^\s<>"']+|[^\s@]+@[^\s@]+|[٠-٩۰-۹]+/giu,
  part=>/^[٠-٩۰-۹]+$/.test(part)?p2Digits(part):part);
}
function p2DigitField(field){
 return field.matches?.('textarea,input:not([type]),input:is([type=text],[type=search],[type=tel],[type=number])')&&
  !field.matches('[readonly],[data-preserve-digits],#cloudTokenInput')&&
  !/(?:url|link|token|password|secret|credential|^id$)/i.test(field.name||field.dataset.templateCell||'')&&
  !field.closest('[data-preserve-digits]');
}
function p2NormalizeDigitField(field,initial=false){
 const raw=initial&&field.type==='number'&&!field.value&&!field.validity.badInput&&field.defaultValue&&/[٠-٩۰-۹]/.test(field.defaultValue)?field.defaultValue:field.value;
 const value=field.type==='number'?p2NumericText(raw):p2DisplayDigits(raw);
 if(initial&&raw!==field.value)field.defaultValue=value;
 if(value===field.value)return;
 const {selectionStart,selectionEnd,selectionDirection}=field;
 field.value=value;
 if(selectionStart!==null&&selectionEnd!==null)field.setSelectionRange(selectionStart,selectionEnd,selectionDirection);
}
function p2RenderDigits(root){
 const doc=root.ownerDocument||root;
 const skip='script,style,textarea,[contenteditable],[data-preserve-digits]';
 const walk=doc.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walk.nextNode()){
  const node=walk.currentNode,parent=node.parentElement;
  if(!parent||parent.closest(skip))continue;
  const value=p2DisplayDates(p2DisplayDigits(node.data));
  if(value===node.data)continue;
  const option=parent.closest('option');
  if(option&&!option.hasAttribute('value'))option.value=option.value;
  node.data=value;
 }
 const selector='[placeholder],[aria-label],[title],input,textarea';
 const elements=[...(root.matches?.(selector)?[root]:[]),...(root.querySelectorAll?.(selector)||[])];
 for(const field of elements){
  if(field.type==='date')p2RenderDateInput(field);
  if(p2DigitField(field))p2NormalizeDigitField(field,true);
  if(field.closest('[data-preserve-digits]'))continue;
  for(const name of ['placeholder','aria-label','title']){
   const old=field.getAttribute(name);
   if(old!==null&&p2DisplayDigits(old)!==old)field.setAttribute(name,p2DisplayDigits(old));
  }
 }
}
function p2RenderDateInput(field){
 if(field.closest('[data-preserve-digits]'))return;
 let display=field.nextElementSibling;
 if(!display?.classList.contains('p2-date-input-value')){
  display=field.ownerDocument.createElement('span');display.className='p2-date-input-value';
  display.setAttribute('aria-hidden','true');field.after(display);
 }
 const text=field.value?p2GregorianDate(field.value):'يوم / شهر / سنة';
 if(display.textContent!==text)display.textContent=text;
}
function p2InstallDigits(){
 function normalizeInput(event){
  if(event.target.type==='date')p2RenderDateInput(event.target);
  if(p2DigitField(event.target)&&!event.isComposing)p2NormalizeDigitField(event.target);
 }
 for(const name of ['input','change','compositionend'])document.addEventListener(name,normalizeInput,true);
 function insertNumber(event,value){
  const field=event.target;
  if(field.type!=='number'||field.readOnly||!p2DigitField(field)||!value||p2NumericText(value)===value)return;
  const text=p2NumericText(value);
  if(!/^[+-]?[\d.]+$/.test(text))return;
  event.preventDefault();
  // Use native insertion so the caret and selected digits are respected.
  const inserted=document.execCommand('insertText',false,text);
  if(!inserted&&event.type==='paste'&&/^[+-]?\d+(?:\.\d+)?$/.test(text)){
   field.value=text;
   field.dispatchEvent(new Event('input',{bubbles:true}));
  }
 }
 document.addEventListener('beforeinput',event=>insertNumber(event,event.data),true);
 document.addEventListener('paste',event=>insertNumber(event,event.clipboardData?.getData('text/plain')),true);
 const observer=new MutationObserver(changes=>{
  const roots=new Set();
  for(const change of changes){
   if(change.type==='characterData'&&change.target.parentElement)roots.add(change.target.parentElement);
   for(const node of change.addedNodes){
    if(node.nodeType===1)roots.add(node);
    else if(node.nodeType===3&&node.parentElement)roots.add(node.parentElement);
   }
  }
  for(const root of roots)if(root.isConnected)p2RenderDigits(root);
 });
 observer.observe(document.body,{childList:true,subtree:true,characterData:true});
 p2RenderDigits(document.body);
}

function p2DateParts(day,month,year,era='م'){
 const date=[day,month,year].map((value,index)=>p2Digits(value).padStart(index===2?4:2,'0')).join(' / ');
 return '\u2066'+date+'\u2069 '+era;
}
function p2GregorianDate(value){
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(p2Digits(value));
 return match?p2DateParts(match[3],match[2],match[1]):String(value??'');
}
const p2HijriCalendar=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{
 day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC',
});
function p2HijriDate(iso){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return '';
 const date=new Date(iso+'T12:00:00Z');
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==iso)return '';
 const parts=Object.fromEntries(p2HijriCalendar.formatToParts(date).map(part=>[part.type,part.value]));
 return p2DateParts(parts.day,parts.month,parts.year,'هـ');
}
function p2DisplayDates(text){
 return text.replace(/(?:https?:\/\/|www\.)[^\s<>"']+|(?<![\p{L}\d-])\d{4}-\d{2}-\d{2}(?![\p{L}\d-])/gu,
  value=>/^\d/.test(value)?p2GregorianDate(value):value);
}

p2InstallDigits();
