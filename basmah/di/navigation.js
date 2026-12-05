const diTitle = 'المبادرات التطويرية';
const diIcons = {
  index: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  urgent: '<path d="M13 2 4 14h7l-1 8 10-12h-7l1-8z"/>',
  competitors: '<path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',
  values: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  compliance: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-4-11 3 3 5-5"/>',
  school: '<path d="m3 10 9-6 9 6M5 10v10h14V10M10 20v-6h4v6M3 20h18"/><path d="M12 7v3"/>',
  student: '<path d="m2 9 10-5 10 5-10 5-10-5Zm4 2v6c4 4 8 4 12 0v-6m4-2v7"/>',
  family: '<circle cx="8" cy="7" r="3"/><circle cx="16" cy="7" r="3"/><path d="M3 20v-3a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v3m8 0v-3a4 4 0 0 0-4-4h-2"/>',
  etqan: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 8-8"/>',
};
const diIcon = key => '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+diIcons[key]+'</svg>';
const diCatalog = () => import('/basmah/di/catalog.mjs?v=school-code-policy');
const diHomeCard = ['diInitiatives', diTitle, diIcon('index'), 'management'];
let diCurrent = null;
let diPortal = null;
let diNextTab = '';
function diOpenTreatmentEvidence(){
  diCurrent='urgent';
  diPortal='school';
  diNextTab='treatment-evidence';
  page='diInitiatives';
  render();
}

function diOpenIndex() {
  diNextTab='';
  diCurrent = null;
  diPortal = null;
  p2OpenRoute('diInitiatives');
}

function diPage() {
  return '<section id="diRoot" dir="rtl" aria-busy="true"><p role="status">جارٍ تحميل المبادرات…</p></section>';
}

async function diBindPage() {
  const host = document.querySelector('#diRoot');
  const schoolId = school.id;
  const current = diCurrent;
  const portal = diPortal;
  const catalog = await diCatalog();
  if (!host?.isConnected || school.id !== schoolId) return;
  const enabled = catalog.enabledInitiatives(school.basic);
  const initiative = enabled.includes(current) ? catalog.initiatives[current] : null;
  const initiativePortals = initiative ? catalog.initiativePortals(current) : [];
  const validPortal = initiativePortals.includes(portal) ? portal : '';
  const button = (text, action) => '<button type="button" data-di-action="'+action+'">'+text+'</button>';
  const crumbs = '<nav class="di-crumbs" aria-label="مسار التنقل">'+
    button('الرئيسية','home')+(initiative ? button(diTitle,'index') : '')+
    (validPortal ? button(initiative.title,'initiative') : '')+'</nav>';
  const grid = cards => '<div class="p2-core-grid di-grid">'+cards.map((card,index)=>p2HomeCard(card,index+1)).join('')+'</div>';
  const title = validPortal ? catalog.portals[validPortal] : initiative?.title || diTitle;
  let content = '';
  if (validPortal) {
    content = '<div id="diPortalContent"></div>';
  } else if (initiative) {
    const themes = ['management','teaching','outcomes','environment','management'];
    content = grid(initiativePortals.map((key,index)=>['diInitiatives',catalog.portals[key],diIcon(key),themes[index],'portal:'+key]));
  } else if (enabled.length) {
    content = grid(enabled.map(key=>['diInitiatives',catalog.initiatives[key].title,diIcon(key),catalog.initiatives[key].theme,'kind:'+key]));
  } else {
    content = '<p role="status" class="panel">لم تُحدَّد مبادرة لهذه المدرسة. حدّد المبادرة من صفحة البيانات الأساسية.</p>' +
      button('فتح البيانات الأساسية','schoolData');
  }
  if (validPortal === 'family') {
    const charter = catalog.cooperationCharterUrl(school.basic,school.basic?.ministry);
    try {
      const link = new URL(charter);
      if (link.protocol === 'https:' && !link.username && !link.password) {
        const href = esc(link.href);
        content = '<section class="panel"><a href="'+href+'" target="_blank" rel="noopener noreferrer">فتح الميثاق في تبويب مستقل</a>'+
          '<details><summary>عرض الميثاق داخل بصمة</summary><p>إذا لم يسمح الموقع بالعرض هنا، افتح الميثاق في تبويب مستقل.</p><iframe title="ميثاق التعاون بين المدرسة والأسرة" src="'+href+
          '" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-forms" style="width:100%;height:65vh"></iframe></details></section>'+content;
      }
    } catch {}
  }
  host.innerHTML = crumbs+pageHeader(title,school.name)+content;
  host.removeAttribute('aria-busy');
  host.addEventListener('click', event => {
    const action = event.target.closest('[data-di-action]')?.dataset.diAction;
    if (action === 'home') p2OpenRoute('improvementTemplates');
    if (action === 'schoolData') p2OpenRoute('schoolData');
    if (action === 'index') diOpenIndex();
    if (action === 'initiative') { diPortal = null; p2OpenRoute('diInitiatives'); }
    if (action?.startsWith('kind:') && enabled.includes(action.slice(5))) {
      diCurrent = action.slice(5);
      diPortal = null;
      p2OpenRoute('diInitiatives');
    }
    if (action?.startsWith('portal:') && initiativePortals.includes(action.slice(7))) {
      diPortal = action.slice(7);
      p2OpenRoute('diInitiatives');
    }
  });
  if (validPortal && typeof diMountPortal === 'function') {
    const initialTab=diNextTab;
    diNextTab='';
    await diMountPortal(host.querySelector('#diPortalContent'), schoolId, current, validPortal, initialTab);
  }
}

window.diPrintReport = (markup,title,{official=false,...options}={}) => p2ShowPrint(official?p2PrintWrap(title,markup):markup,false,{title,paper:'A4',orientation:'landscape',...(official?{independent:true}:{}),...options});
async function diMountPortal(host,schoolId,kind,portal,initialTab){
  const {mountManager}=await import('/basmah/di/workspace.mjs?v=urgent-treatment-drive-1');
  if (host?.isConnected && school.id===schoolId) await mountManager(host,schoolId,kind,portal,{ministry:school.basic?.ministry,initialTab});
}
