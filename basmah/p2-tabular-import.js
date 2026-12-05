(()=>{
const elements=(parent,name)=>Array.from(parent.getElementsByTagNameNS('*',name));
const rounded=x=>Math.round(x*100)/100;
const headerKey=value=>p2NumericText(value).trim().replace(/\s+/g,' ').replace(/[أإآ]/g,'ا').replace(/[ىي]/g,'ي').toLowerCase().replace(/[:：]$/,'');
const identityHeaders=new Set(Object.values({
 school:['الرقم الوزاري','رمز المدرسة','رقم المدرسة'],schoolName:['المدرسة','اسم المدرسة'],
 grade:['الصف','الصف الدراسي'],subject:['المادة','المقرر'],
 teacher:['المعلم','اسم المعلم','معلم المادة'],student:['اسم الطالب','اسم الطالبة','اسم الطالب/ـة','الطالب','الطالبة','اسم الطالب الرباعي','الاسم','أسماء الطلاب'],studentRef:['رمز الطالب','رمز الطالب داخل المدرسة','كود الطالب','معرف الطالب'],
}).flat().map(headerKey));

let zipReady;
async function loadWorkbookZip(){
 if(!window.fflate)await (zipReady||=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='/basmah/fflate.min.js';
  script.onload=resolve;script.onerror=()=>{zipReady=null;reject(Error('تعذر تحميل قارئ Excel.'))};document.head.append(script);
 }));
}
async function excelRows(file){
 if(!file||file.size>5_000_000||!/\.xlsx$/i.test(file.name))throw Error('اختر ملف Excel بصيغة XLSX حتى ٥ ميجابايت.');
 await loadWorkbookZip();
 const zip=window.fflate;
 let size=0;
 const content=new Uint8Array(await file.arrayBuffer());
 let entries;
 try { entries=zip.unzipSync(content,{filter:entry=>{
  if(!/^xl\/(?:workbook\.xml|styles\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/sheet\d+\.xml)$/.test(entry.name))return false;
  size+=entry.originalSize;if(size>16_000_000)throw Error('بيانات ملف Excel أكبر من الحد المتاح.');
  return true;
 }}); } catch(error) {
  if(size>16_000_000) throw error;
  throw Error('تعذرت قراءة ملف Excel. تأكد من سلامته وأعد حفظه بصيغة XLSX.');
 }
 const xml=path=>{
  const doc=new DOMParser().parseFromString(entries[path]?zip.strFromU8(entries[path]):'<empty/>','application/xml');
  if(elements(doc,'parsererror').length) throw Error('تعذرت قراءة بنية إحدى أوراق Excel.');
  return doc;
 };
 const workbook=xml('xl/workbook.xml'), styleSheet=xml('xl/styles.xml');
 const sheetNames=Object.keys(entries).filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 if(!sheetNames.length)throw Error('لم توجد ورقة بيانات في الملف.');
 const strings=elements(xml('xl/sharedStrings.xml'),'si').map(item=>elements(item,'t').map(text=>text.textContent).join(''));
 const formats=new Map(elements(styleSheet,'numFmt').map(x=>[x.getAttribute('numFmtId'),x.getAttribute('formatCode')]));
 const date1904=elements(workbook,'workbookPr')[0]?.getAttribute('date1904');
 const styles=[...(elements(styleSheet,'cellXfs')[0]?.children||[])];
 const paths=new Map(elements(xml('xl/_rels/workbook.xml.rels'),'Relationship').filter(rel=>
  rel.getAttribute('Type')?.endsWith('/worksheet') && rel.getAttribute('TargetMode')!=='External'
 ).map(rel=>[rel.getAttribute('Id'),(rel.getAttribute('Target')||'').replace(/^\//,'').replace(/^(?:\.\/)?worksheets\//,'xl/worksheets/')]));
 const titles=new Map(elements(workbook,'sheet').map(sheet=>[paths.get(
  Array.from(sheet.attributes).find(attribute=>attribute.localName==='id')?.value
 ),sheet.getAttribute('name')]).filter(([path])=>sheetNames.includes(path)));
 const hiddenPaths=new Set(elements(workbook,'sheet').filter(sheet=>
  sheet.getAttribute('name')==='_lists'||['hidden','veryHidden'].includes(sheet.getAttribute('state'))
 ).map(sheet=>paths.get(Array.from(sheet.attributes).find(attribute=>attribute.localName==='id')?.value)));
 const sheets=[...new Set([...titles.keys(),...sheetNames])].filter(path=>!hiddenPaths.has(path)).map(sheetName=>{
 const doc=xml(sheetName);
 const rowNodes=elements(doc,'row');
 const rows=rowNodes.map(row=>{
  const result=[];
  for(const cell of elements(row,'c')){
   const col=(cell.getAttribute('r')||'').replace(/\d/g,'');
   if(!/^[A-Z]{1,3}$/.test(col))continue;
   const index=[...col].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
   const val=elements(cell,'v')[0]?.textContent??elements(cell,'t').map(text=>text.textContent).join('');
   const format=styles[Number(cell.getAttribute('s'))]?.getAttribute('numFmtId');
   const percentage=['9','10'].includes(format)||formats.get(format)?.includes('%');
   const dateFormat=Number(format)>=14&&Number(format)<=17||Number(format)===22||/[dy]/i.test(formats.get(format)||'')&&/m/i.test(formats.get(format)||'');
   const timeFormat=[18,19,20,21].includes(Number(format))||/[h]/i.test(formats.get(format)||'');
   if(!dateFormat&&timeFormat&&/^\d+(?:\.\d+)?$/.test(val)&&Number(val)<1&&(!cell.getAttribute('t')||cell.getAttribute('t')==='n')){
    const minutes=Math.min(1439,Math.round(Number(val)*1440));
    result[index]=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
    continue;
   }
   if(dateFormat&&val!==''&&/^\d+(?:\.\d+)?$/.test(val)&&(!cell.getAttribute('t')||cell.getAttribute('t')==='n')){
    const date=new Date(Date.UTC(date1904==='1'||date1904==='true'?1904:1899,date1904==='1'||date1904==='true'?0:11,date1904==='1'||date1904==='true'?1:30)+Math.trunc(Number(val))*86400000);
    result[index]=Number.isFinite(+date)?date.toISOString().slice(0,10):val;
    continue;
   }
   result[index]=cell.getAttribute('t')==='s'?strings[Number(val)]||'':percentage&&val!==''&&(!cell.getAttribute('t')||cell.getAttribute('t')==='n')?rounded(Number(val)*100)+'%':val;
  }
  return result;
 });
 const identityColumns=new Set();
 const rowNumber=new Map(rowNodes.map((row,i)=>[Number(row.getAttribute('r')),i]));
 const colNumber=letters=>[...letters].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
 rows.forEach(row=>row.forEach((v,c)=>{if(identityHeaders.has(headerKey(v)))identityColumns.add(c)}));
 for(const merged of elements(doc,'mergeCell')){
  const m=merged.getAttribute('ref')?.match(/^([A-Z]{1,3})(\d+):([A-Z]{1,3})(\d+)$/);
  if(!m||m[1]!==m[3])continue;
  const c=colNumber(m[1]),first=rowNumber.get(Number(m[2]));
  if(first==null||!identityColumns.has(c))continue;
  const value=rows[first][c];
  for(let i=first+1;i<rows.length&&Number(rowNodes[i].getAttribute('r'))<=Number(m[4]);i++)if(!rows[i][c])rows[i][c]=value;
 }
 const rowNumbers=rowNodes.flatMap((node,i)=>rows[i].some(x=>String(x||'').trim())?[Number(node.getAttribute('r'))]:[]);
 const nonempty=rows.filter(r=>r.some(x=>String(x||'').trim()));
 const head=nonempty.shift()||[];
 return {sheet:titles.get(sheetName)||sheetName.split('/').at(-1),head,rows:nonempty,rowNumbers};
 });
 if(!sheets.some(sheet=>sheet.rows.length))throw Error('لم توجد صفوف بيانات قابلة للقراءة في أوراق Excel.');
 if(sheets.reduce((n,sheet)=>n+sheet.rows.length,0)>10000)throw Error('قسّم الملف إلى دفعات لا تتجاوز ١٠٬٠٠٠ صف.');
 return sheets;
}

function tabularRows(text){
 const counts=new Map([[',',0],['\t',0],[';',0]]);
 let inQuotes=false;
 for(const char of text.trimStart()){
  if(char==='"') inQuotes=!inQuotes;
  if(inQuotes)continue;
  if(char==='\n')break;
  if(counts.has(char))counts.set(char,counts.get(char)+1);
 }
 const separator=[...counts].sort((a,b)=>b[1]-a[1])[0][0];
 const output=[];
 let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){
   if(quoted&&text[i+1]==='"'){cell+='"';i++}
   else quoted=!quoted;
  }else if(!quoted&&c===separator){row.push(cell);cell=''}
  else if(!quoted&&c==='\n'){row.push(cell.replace(/\r$/,''));output.push(row);row=[];cell=''}
  else cell+=c;
 }
 if(quoted)throw Error('تحقق من علامات التنصيص في الملف.');
 if(row.length||cell){row.push(cell.replace(/\r$/,''));output.push(row)}
 const nonempty=output.filter(cells=>cells.some(value=>value.trim()));
 const head=(nonempty.shift()||[]).map(value=>value.replace(/^\uFEFF/,''));
 return {sheet:'بيانات الجدول',head,rows:nonempty};
}

window.p2LoadWorkbookZip=loadWorkbookZip;
window.p2ReadWorkbook=excelRows;
window.p2ReadDelimited=tabularRows;
})();
