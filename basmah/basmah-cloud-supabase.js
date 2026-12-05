/**
 * basmah-cloud-supabase.js
 * طبقة API لبصمة المدرسة المتكاملة — تعمل مع Supabase بدلاً من /api/
 *
 * الاستخدام: أضف هذا الملف في الصفحة قبل cloud-runtime.js
 * سيُعيّن window._supabaseApi ثم cloud-runtime-patch.js يستبدل api()
 *
 * يجب أن تتطابق الاستجابات بالضبط مع ما تتوقعه:
 *   - materialize(payload)  — قراءة المدرسة
 *   - cloudEntries()        — حفظ البيانات
 */

(function () {
  'use strict';

  // ============================================================
  // إعدادات Supabase
  // ============================================================
  // مسار أساسي متوافق مع GitHub Pages (مثل /basmah-school)
  const _basePath = (() => {
    const p = location.pathname;
    const m = p.match(/^(\/[^/]+)/);
    return (m && m[1] !== '/') ? m[1] : '';
  })();

  const SUPABASE_URL = 'https://ojhuefajgkiirwyfzdvt.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_U7by4WQ0Y2OGphQ-huxYgA_yP5drm8D';

  // توكن المشرف — يمكن تغييره دون إعادة نشر الكود
  // بوضعه في window._basmahAdminToken قبل تحميل هذا الملف
  const DEFAULT_ADMIN_TOKEN = 'admin2026';

  // ============================================================
  // دالة مساعدة: طلب Supabase REST API
  // ============================================================
  async function sbFetch(path, options = {}) {
    const url = `${SUPABASE_URL}/rest/v1/${path}`;
    const preferHeader = options.prefer || 'return=representation';
    const res = await fetch(url, {
      method: options.method || 'GET',
      body: options.body || undefined,
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Prefer': preferHeader,
        ...(options.headers || {})
      }
    });
    const text = await res.text();
    let data;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!res.ok) {
      const msg = (typeof data === 'object' && data !== null)
        ? (data.message || data.error || text)
        : (text || 'خطأ من Supabase');
      throw Object.assign(new Error(msg), { status: res.status, data });
    }
    return data;
  }

  // ============================================================
  // GET admin/schools — قائمة المدارس للوحة المشرف
  // ============================================================
  async function handleGetAllSchools() {
    const schools = await sbFetch(
      'schools?select=id,name,ministerial_number,profile_revision,updated_at&order=name'
    );
    const schoolList = (schools || []).map(s => ({
      id: s.id,
      name: s.name,
      ministerialNumber: s.ministerial_number || '',
      code: s.ministerial_number || '',
      profileRevision: s.profile_revision || 1,
      updatedAt: s.updated_at,
      updated_at: s.updated_at ? new Date(s.updated_at).toLocaleDateString('ar-SA') : '—',
      // إحصاءات الإنجاز: تُحسب من workspace entries إن وُجدت
      completion: 0, total: 0, done: 0, notDone: 0,
      levels: { excellence: 0, progress: 0, launch: 0, preparation: 0 }
    }));
    const totals = {
      schools: schoolList.length,
      total: 0, done: 0, notDone: 0, completion: 0
    };
    return { schools: schoolList, totals };
  }

  // ============================================================
  // GET admin/schools/{id}  أو  GET school/data?ministerialNumber=...
  //
  // يُعيد البيانات بالشكل الذي تتوقعه materialize():
  // { school:{id,name,ministerialNumber,code,profileRevision,basic},
  //   entries:[{section,record_key,content,revision}], attachments:[] }
  // ============================================================
  async function handleGetSchool(schoolId, ministerialNumber) {
    let schoolRow;
    if (schoolId) {
      const rows = await sbFetch(
        `schools?id=eq.${encodeURIComponent(schoolId)}&select=*&limit=1`
      );
      if (!rows || rows.length === 0)
        throw Object.assign(new Error('المدرسة غير موجودة'), { status: 404 });
      schoolRow = rows[0];
    } else if (ministerialNumber) {
      const rows = await sbFetch(
        `schools?ministerial_number=eq.${encodeURIComponent(ministerialNumber)}&select=*&limit=1`
      );
      if (!rows || rows.length === 0)
        throw Object.assign(new Error('رقم المدرسة الوزاري غير موجود'), { status: 404 });
      schoolRow = rows[0];
    } else {
      throw Object.assign(new Error('يجب تحديد معرّف المدرسة أو رقمها الوزاري'), { status: 400 });
    }

    const entriesRows = await sbFetch(
      `school_entries?school_id=eq.${encodeURIComponent(schoolRow.id)}&select=section,record_key,content,revision`
    );

    return {
      school: {
        id: schoolRow.id,
        name: schoolRow.name,
        ministerialNumber: schoolRow.ministerial_number || '',
        code: schoolRow.ministerial_number || schoolRow.code || '',
        profileRevision: schoolRow.profile_revision || 1,
        basic: schoolRow.basic || {}
      },
      entries: (entriesRows || []).map(row => ({
        section: row.section,
        record_key: row.record_key,
        content: row.content,
        revision: row.revision || 1
      })),
      attachments: []
    };
  }

  // ============================================================
  // PUT admin/schools/{id}/save  أو  PUT school/save
  //
  // يستقبل body من saveNow():
  // { entries:[{section,record_key,title,status,content,expected_revision}],
  //   schoolId:'uuid', profileRevision:N }
  // ============================================================
  async function handleSaveSchool(body) {
    const { entries, schoolId, profileRevision } = body || {};
    if (!schoolId)
      throw Object.assign(new Error('schoolId مطلوب'), { status: 400 });
    if (!entries || !entries.length)
      return { saved: true, profileRevision, updatedAt: new Date().toISOString() };

    const newRevision = (profileRevision || 1) + 1;
    const updatedAt = new Date().toISOString();

    // استخرج بيانات المدرسة الأساسية من مدخل section='school' إن وُجد
    const schoolEntry = entries.find(e => e.section === 'school' && e.record_key === 'main');
    const schoolPatch = { profile_revision: newRevision, updated_at: updatedAt };
    if (schoolEntry && schoolEntry.content && typeof schoolEntry.content === 'object') {
      const c = schoolEntry.content;
      if (c.name) schoolPatch.name = c.name;
      if (c.basic) schoolPatch.basic = c.basic;
      if (c.basic?.ministry) schoolPatch.ministerial_number = c.basic.ministry;
    }

    // تحديث revision وحقول المدرسة الأساسية
    await sbFetch(
      `schools?id=eq.${encodeURIComponent(schoolId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(schoolPatch),
        prefer: 'return=minimal'
      }
    );

    // فصل المدخلات: حذف (content===null) مقابل upsert
    const toDelete = entries.filter(e => e.content === null || e.content === undefined);
    const toUpsert = entries.filter(e => e.content !== null && e.content !== undefined);

    // حذف الصفوف المطلوب إزالتها
    for (const entry of toDelete) {
      await sbFetch(
        `school_entries?school_id=eq.${encodeURIComponent(schoolId)}` +
        `&section=eq.${encodeURIComponent(entry.section)}` +
        `&record_key=eq.${encodeURIComponent(entry.record_key || 'main')}`,
        { method: 'DELETE', prefer: 'return=minimal' }
      );
    }

    // UPSERT المدخلات المتبقية
    if (toUpsert.length) {
      const upsertRows = toUpsert.map(entry => ({
        school_id: schoolId,
        section: entry.section,
        record_key: entry.record_key || 'main',
        title: entry.title || '',
        content: typeof entry.content === 'string' ? JSON.parse(entry.content) : entry.content,
        revision: (entry.expected_revision || 0) + 1,
        updated_at: updatedAt
      }));
      await sbFetch('school_entries', {
        method: 'POST',
        body: JSON.stringify(upsertRows),
        prefer: 'resolution=merge-duplicates,return=minimal'
      });
    }

    return { saved: true, profileRevision: newRevision, updatedAt };
  }

  // ============================================================
  // supabaseApi — بديل دالة api() في cloud-runtime.js
  // ============================================================
  async function supabaseApi(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    let body = null;
    if (options.body) {
      try {
        body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
      } catch {
        body = options.body;
      }
    }

    // --------------------------------------------------------
    // GET session
    // cloud-runtime.init() يستدعي هذا أولاً لاستعادة جلسة محفوظة.
    // في GitHub Pages: نعتمد على URL مباشرة.
    //   /school/{number} → role:'school'  (بدون حاجة توكن)
    //   /admin           → 401 (يظهر نموذج إدخال التوكن)
    // --------------------------------------------------------
    if (method === 'GET' && path === 'session') {
      const ministerialMatch = location.pathname.match(/\/school\/([^/?#]+)/);
      if (ministerialMatch) {
        return { role: 'school' };
      }
      throw Object.assign(new Error('لا توجد جلسة نشطة'), { status: 401 });
    }

    // --------------------------------------------------------
    // POST access — التحقق من التوكن المُدخَل يدوياً
    // --------------------------------------------------------
    if (method === 'POST' && path === 'access') {
      const { token, ministerialNumber, expectedRole } = body || {};

      if (expectedRole === 'school' && ministerialNumber) {
        // التحقق من أن المستخدم أدخل الرقم الوزاري كرمز وصول
        if (!token || token !== ministerialNumber)
          throw Object.assign(new Error('رمز الوصول غير صحيح. أدخل الرقم الوزاري للمدرسة.'), { status: 401 });
        // تحقق من وجود المدرسة في قاعدة البيانات
        const rows = await sbFetch(
          `schools?ministerial_number=eq.${encodeURIComponent(ministerialNumber)}&select=id&limit=1`
        );
        if (!rows || rows.length === 0)
          throw Object.assign(new Error('الرقم الوزاري غير موجود في النظام'), { status: 401 });
        return { role: 'school' };
      }

      if (expectedRole === 'admin') {
        const adminToken = window._basmahAdminToken || DEFAULT_ADMIN_TOKEN;
        if (token !== adminToken)
          throw Object.assign(new Error('الرمز غير صالح أو أُلغي. تحقّق من الرمز لدى المسؤول.'), { status: 401 });
        return { role: 'admin' };
      }

      throw Object.assign(new Error('نوع الوصول غير مدعوم'), { status: 400 });
    }

    // --------------------------------------------------------
    // GET admin/schools — قائمة المدارس
    // --------------------------------------------------------
    if (method === 'GET' && path === 'admin/schools') {
      return handleGetAllSchools();
    }

    // --------------------------------------------------------
    // POST admin/schools — إنشاء مدرسة جديدة
    // يستخدمها installAdminBar(): made.existing, made.school.id, made.school.code
    // إن كان الرقم الوزاري مسجلاً مسبقاً: نرجع existing:true بدل إنشاء نسخة مكررة
    // --------------------------------------------------------
    if (method === 'POST' && path === 'admin/schools') {
      const { name, ministerialNumber } = body || {};
      const minNum = (ministerialNumber || '').trim();

      if (minNum) {
        const existingRows = await sbFetch(
          `schools?ministerial_number=eq.${encodeURIComponent(minNum)}&select=id,name,ministerial_number&limit=1`
        );
        if (existingRows && existingRows.length) {
          const ex = existingRows[0];
          return {
            existing: true,
            school: {
              id: ex.id,
              name: ex.name,
              ministerialNumber: ex.ministerial_number || '',
              code: ex.ministerial_number || ''
            }
          };
        }
      }

      const newSchool = await sbFetch('schools', {
        method: 'POST',
        body: JSON.stringify({
          name: (name || '').trim() || 'مدرسة جديدة',
          ministerial_number: minNum || null,
          profile_revision: 1,
          basic: {}
        }),
        prefer: 'return=representation'
      });
      const s = Array.isArray(newSchool) ? newSchool[0] : newSchool;
      return {
        existing: false,
        school: {
          id: s.id,
          name: s.name,
          ministerialNumber: s.ministerial_number || '',
          code: s.ministerial_number || '',
          profileRevision: 1
        }
      };
    }

    // --------------------------------------------------------
    // PUT admin/schools/{id}/ministerial-number — ربط رقم وزاري بمدرسة موجودة
    // --------------------------------------------------------
    const ministryLink = path.match(/^admin\/schools\/([^/]+)\/ministerial-number$/);
    if (method === 'PUT' && ministryLink) {
      const schoolId = decodeURIComponent(ministryLink[1]);
      const { ministerialNumber } = body || {};
      if (!ministerialNumber || !ministerialNumber.trim())
        throw Object.assign(new Error('الرقم الوزاري مطلوب'), { status: 400 });
      await sbFetch(
        `schools?id=eq.${encodeURIComponent(schoolId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ ministerial_number: ministerialNumber.trim() }),
          prefer: 'return=minimal'
        }
      );
      return { saved: true };
    }

    // --------------------------------------------------------
    // GET admin/schools/{id} — بيانات مدرسة واحدة
    // --------------------------------------------------------
    const adminSchoolGet = path.match(/^admin\/schools\/([^/]+)$/);
    if (method === 'GET' && adminSchoolGet) {
      return handleGetSchool(decodeURIComponent(adminSchoolGet[1]), null);
    }

    // --------------------------------------------------------
    // PUT admin/schools/{id}/save — حفظ بيانات مدرسة (من المشرف)
    // --------------------------------------------------------
    const adminSchoolSave = path.match(/^admin\/schools\/([^/]+)\/save$/);
    if (method === 'PUT' && adminSchoolSave) {
      return handleSaveSchool(body);
    }

    // --------------------------------------------------------
    // POST admin/links — توليد/تجديد رابط دخول
    // يستخدمها showSchoolCredentials(): link.ministerialNumber||schoolRow.code,
    //   link.accessCode || new URL(link.url).hash.slice('#access='.length)
    // يستخدمها showCreatedLink(): url فقط (لرابط مدير النظام)
    //
    // بما أن وصول المدرسة في GitHub Pages لا يحتاج توكناً (الرقم الوزاري وحده
    // كافٍ)، نُعيد رمزاً وصفياً فقط ليظهر للمشرف، دون أن يكون مطلوباً فعلياً.
    // لرابط مدير النظام: نُعيد رابط /admin مع رمز المدير الحالي (ثابت).
    // --------------------------------------------------------
    if (method === 'POST' && path === 'admin/links') {
      const { schoolId, role: linkRole } = body || {};

      if (linkRole === 'admin') {
        const adminToken = window._basmahAdminToken || DEFAULT_ADMIN_TOKEN;
        return { url: `${location.origin}${_basePath}/admin#access=${encodeURIComponent(adminToken)}` };
      }

      if (schoolId) {
        const rows = await sbFetch(
          `schools?id=eq.${encodeURIComponent(schoolId)}&select=ministerial_number&limit=1`
        );
        const minNum = rows?.[0]?.ministerial_number;
        if (minNum) {
          return {
            url: `${location.origin}${_basePath}/school/${encodeURIComponent(minNum)}`,
            ministerialNumber: minNum,
            accessCode: 'لا يلزم رمز — الدخول بالرابط مباشرة'
          };
        }
      }
      throw Object.assign(new Error('لا يمكن إصدار رابط قبل تسجيل الرقم الوزاري للمدرسة'), { status: 400 });
    }

    // --------------------------------------------------------
    // POST logout — لا توجد جلسة فعلية على Supabase؛ ننجح فوراً
    // --------------------------------------------------------
    if (method === 'POST' && path === 'logout') {
      return { ok: true };
    }

    // --------------------------------------------------------
    // GET school/data?ministerialNumber={n}
    // --------------------------------------------------------
    if (method === 'GET' && path.startsWith('school/data')) {
      const qPart = path.includes('?') ? path.split('?')[1] : '';
      const params = new URLSearchParams(qPart);
      const minNum = params.get('ministerialNumber') || '';
      return handleGetSchool(null, minNum);
    }

    // --------------------------------------------------------
    // PUT school/save — حفظ البيانات من المدرسة
    // --------------------------------------------------------
    if (method === 'PUT' && path === 'school/save') {
      return handleSaveSchool(body);
    }

    // مسار غير معروف
    console.warn(`[باسمة-supabase] مسار غير مدعوم: ${method} ${path}`);
    throw Object.assign(
      new Error(`مسار API غير مدعوم: ${method} ${path}`),
      { status: 404 }
    );
  }

  // ============================================================
  // تثبيت في window
  // ============================================================
  window._supabaseApi = supabaseApi;
  window._supabaseConfig = { url: SUPABASE_URL };

  console.log('[باسمة] supabaseApi جاهز — سيتم تطبيقه بعد تهيئة basmahCloud');

})();
