import { openDriverOperations } from './driver-operations-v2.js?v=7-r36';
window.__halaBooted = true;
import { supabase, isSupabaseConfigured, checkAdminAccess } from './supabase.js';
import { APP_CONFIG } from './config.js';
import { openDriverConfiguration } from './driver-config-v2.js?v=7-r36';
import { openDriverReports } from './driver-reports-v2.js?v=7-r36';

const app = document.getElementById('app');
const ADMIN_PUSH_FUNCTION_URL = `${APP_CONFIG.supabaseUrl}/functions/v1/admin-onesignal-push`;

async function callAdminPushDeviceApi(action, subscriptionId, extra = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw new Error('انتهت جلسة الإدارة. سجّل الدخول من جديد.');

  const response = await fetch(ADMIN_PUSH_FUNCTION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ action, subscription_id: subscriptionId, ...extra }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.ok !== true) {
    throw new Error(payload?.error || `تعذر تسجيل جهاز الإدارة (${response.status}).`);
  }
  return payload;
}

function adminPushPlatform() {
  if (/iPad/i.test(navigator.userAgent)) return 'iPadOS';
  if (/iPhone|iPod/i.test(navigator.userAgent)) return 'iOS';
  if (/Android/i.test(navigator.userAgent)) return 'Android';
  return 'Web';
}

async function registerAdminPushDevice(subscriptionId) {
  if (!subscriptionId) throw new Error('لم يتم إنشاء Subscription ID بعد.');
  return callAdminPushDeviceApi('register_device', subscriptionId, {
    platform: adminPushPlatform(),
    user_agent: navigator.userAgent || '',
  });
}

async function unregisterAdminPushDevice(subscriptionId) {
  if (!subscriptionId) return { ok: true };
  return callAdminPushDeviceApi('unregister_device', subscriptionId);
}

async function deactivateCurrentPushDevice() {
  return new Promise((resolve) => {
    let finished = false;
    const done = () => { if (!finished) { finished = true; resolve(); } };
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function(OneSignal) {
      try {
        const id = String(OneSignal?.User?.PushSubscription?.id || '').trim();
        if (id) await unregisterAdminPushDevice(id);
      } catch (e) {
        console.warn('Push device unregister failed:', e);
      } finally { done(); }
    });
    setTimeout(done, 1800);
  });
}

const icons = {
  dashboard: '▦', orders: '🧾', stores: '🏪', zones: '🗺️', drivers: '🚚', users: '👥',
  reports: '📊', monitor: '📡', system: '⚙', settings: '🛡️', logout: '↪', menu: '☰', bell: '🔔'
};


const adminNavPaths = {
 orders:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
 storeStatus:'<rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="15.5" cy="12" r="2.5"/>',
 stores:'<path d="M3 10l2-6h14l2 6M3 10v2a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0v-2M5 15v5h14v-5M10 20v-5h4v5"/>',
 zones:'<path d="M12 21s7-5 7-12a7 7 0 1 0-14 0c0 7 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>',
 drivers:'<path d="M3 6h12v11H3zM15 10h4l2 4v3h-6"/><circle cx="7" cy="18" r="2" fill="white"/><circle cx="18" cy="18" r="2" fill="white"/>',
 users:'<circle cx="10" cy="7" r="3"/><path d="M3 20v-2a7 7 0 0 1 14 0v2M17 4a3 3 0 0 1 0 6M19 14a5 5 0 0 1 3 5"/>',
 reports:'<path d="M4 20h16M6 17V9M12 17V4M18 17v-6"/>',
 monitor:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M6 11h3l2-3 3 5 2-2h2"/>',
 system:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="7"/>',
 settings:'<path d="M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
 marketing:'<path d="M3 10v4h4l10 4V6L7 10H3ZM7 14l2 6h3l-2-5M20 9l2-2M20 15l2 2"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 logout:'<path d="M10 4H4v16h6M9 12h12m-4-4 4 4-4 4"/>',
 arrow:'<path d="m14 6-6 6 6 6"/>', back:'<path d="m10 6 6 6-6 6M16 12H3"/>',
 refresh:'<path d="M20 10a8 8 0 1 0-2 8M20 4v6h-6"/>',
 gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8C3 8 6 1 10 4l2 4Zm0 0c9 0 6-7 2-4l-2 4Z"/>',
 video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3Z"/>',
 bell:'<path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3ZM10 20h4"/>',
 link:'<path d="m10 14 4-4M8 16l-2 2a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0M14 8l2-2a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
 deviceOn:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m7 12 3 3 7-7"/>',
 deviceOff:'<path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3ZM10 20h4M3 3l18 18"/>',
 devicePending:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 deviceError:'<path d="M12 3 2 20h20L12 3ZM12 9v4M12 17h.01"/>',
 phone:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17h2"/>',
 support:'<path d="M4 14v-3a8 8 0 0 1 16 0v3M4 12h3v6H4a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2ZM20 12h-3v6h3a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2ZM17 18c0 2-2 3-5 3"/>',
 finance:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M7 15h4"/>',
 list:'<path d="M8 5h12M8 12h12M8 19h12M3 5h1M3 12h1M3 19h1"/>',
 update:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
 season:'<path d="m12 3 2.6 5.5 6 .8-4.3 4.2 1 6-5.3-2.8-5.3 2.8 1-6L3.4 9.3l6-.8L12 3Z"/>'
};
function adminNavIcon(name){return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${adminNavPaths[name]||adminNavPaths.grid}</svg>`;}

const navItems = [
  ['orders', 'إدارة الطلبات والمتابعة'],
  ['stores', 'المتاجر / المطاعم'],
  ['storeStatus', 'فتح وإغلاق المتاجر'],
  ['zones', 'رسم حدود الزونات'],
  ['drivers', 'السائقون'],
  ['users', 'المستخدمون'],
  ['reports', 'التقارير والتحليلات'],
  ['monitor', 'مراقبة الاتصالات'],
  ['system', 'إدارة النظام'],
  ['settings', 'الأمان والصلاحيات'],
];

function escapeHtml(value = '') {
  return String(value).replace(/[&<>'"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
}
function fmtNumber(v) { const n = Number(v ?? 0); return n === 0 ? '0' : n.toLocaleString('ar-IQ'); }
function fmtMoney(v) { return `${Number(v || 0).toLocaleString('ar-IQ', { maximumFractionDigits: 2 })} د.ع`; }
function fmtDate(v) {
  if (!v) return '—';
  const d = new Date(v); if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('ar-IQ', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
}
function todayStartIso() { const d = new Date(); d.setHours(0,0,0,0); return d.toISOString(); }

function renderSetup() {
  app.innerHTML = `<main class="auth-shell"><section class="brand-panel"><div class="brand-mark">هـ</div><div><span class="eyebrow">Hala Talab Admin</span><h1>لوحة إدارة هلا طلب</h1><p>أدخل بيانات Supabase العامة في js/config.js لتفعيل الدخول.</p></div></section><section class="auth-card setup-card"><div class="auth-card-head"><span class="pill">إدارة هلا طلب</span><h2>إعداد الاتصال</h2><p>ضع Project URL و Publishable key فقط.</p></div><div class="security-note"><strong>أمان مهم</strong><span>لا تستخدم service_role أو أي Secret key داخل الويب.</span></div></section></main>`;
}
function renderLogin(message = '') {
  document.getElementById('phoneVerificationCodeModal')?.remove();
  app.innerHTML = `<main class="auth-shell"><section class="brand-panel"><div class="brand-mark">هـ</div><div><span class="eyebrow">Hala Talab Admin</span><h1>إدارة المنظومة من مكان واحد</h1><p>لوحة ويب مخصصة لحسابات الإدارة فقط، مرتبطة بنفس Supabase الخاص بهلا طلب.</p></div><div class="brand-points"><div><b>01</b><span>متابعة الطلبات والمنصة</span></div><div><b>02</b><span>إدارة المتاجر والسائقين</span></div><div><b>03</b><span>تقارير وصلاحيات الإدارة</span></div></div></section><section class="auth-card"><div class="auth-card-head"><span class="pill">بوابة الإدارة</span><h2>تسجيل الدخول</h2><p>استخدم حساب الإدارة المخوّل في Supabase.</p></div>${message ? `<div class="alert error">${escapeHtml(message)}</div>` : ''}<form id="loginForm" class="form-stack"><label>البريد الإلكتروني<input id="email" type="email" autocomplete="email" required /></label><label>كلمة المرور<input id="password" type="password" autocomplete="current-password" required minlength="6" /></label><button id="loginBtn" class="primary-btn" type="submit">دخول لوحة الإدارة</button></form><p class="auth-foot">الدخول مقيد بصلاحية <b>admin</b>.</p></section></main>`;
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
}
async function handleLogin(event) {
  event.preventDefault(); const button = document.getElementById('loginBtn'); button.disabled = true; button.textContent = 'جارٍ التحقق...';
  const email = document.getElementById('email').value.trim(); const password = document.getElementById('password').value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return renderLogin(error?.message || 'تعذر تسجيل الدخول.');
  return openVerifiedAdmin(data.user);
}
let adminPageReadGeneration=0;
function beginAdminPageRead(page) {
  const generation=++adminPageReadGeneration;
  const node=document.getElementById('content');
  return ()=>generation===adminPageReadGeneration && node===document.getElementById('content') && document.querySelector('.nav-item[data-page].active')?.dataset.page===page;
}
function renderDashboard(user) {
  app.innerHTML = `<div class="dashboard-shell"><aside class="sidebar" id="sidebar"><div class="sidebar-brand"><div class="brand-mark small">هـ</div><div><strong>هلا طلب</strong><span>لوحة الإدارة</span></div></div><nav class="sidebar-nav">${navItems.map(([id,label],i)=>`<button class="nav-item ${i===0?'active':''}" data-page="${id}"><span>${adminNavIcon(id)}</span>${label}</button>`).join('')}</nav><button id="logoutBtn" class="nav-item logout"><span>${adminNavIcon("logout")}</span>تسجيل الخروج</button></aside><div class="main-area"><header class="topbar"><button id="menuBtn" class="icon-btn mobile-only">${adminNavIcon("menu")}</button><div class="page-title"><span>الإدارة</span><h1 id="pageTitle">إدارة الطلبات والمتابعة</h1></div><div class="top-actions"><button id="pushEnableBtn" class="icon-btn notification-bell" aria-label="تفعيل إشعارات الهاتف" title="إشعارات هذا الجهاز" data-push-state="pending">${adminNavIcon("devicePending")}</button><button id="phoneVerifyBellBtn" class="icon-btn notification-bell pin-bell" aria-label="طلبات تأكيد الهاتف" title="طلبات تأكيد الهاتف">${adminNavIcon("phone")}<span id="phoneVerifyBellBadge" class="notification-badge hidden">0</span></button><button id="pinBellBtn" class="icon-btn notification-bell pin-bell" aria-label="طلبات استرجاع PIN" title="طلبات استرجاع PIN">${adminNavIcon("lock")}<span id="pinBellBadge" class="notification-badge hidden">0</span></button><button id="supportBellBtn" class="icon-btn notification-bell" aria-label="رسائل الدعم" title="رسائل الدعم">${adminNavIcon("support")}<span id="supportBellBadge" class="notification-badge hidden" aria-live="polite">0</span></button><div class="admin-chip"><div class="avatar">${escapeHtml((user.email||'A')[0].toUpperCase())}</div><div><strong>مدير النظام</strong><span>${escapeHtml(user.email||'')}</span></div></div></div></header><main class="content" id="content"></main></div><div class="sidebar-overlay" id="sidebarOverlay"></div></div>`;
  wireDashboard(); wireAdminNotifications(); wirePhonePush(user);
  const initialUrl=new URL(window.location.href);
  const initialSection=initialUrl.searchParams.get('admin_section');
  if(!initialUrl.searchParams.get('admin_target') && SYSTEM_GROUPS.some(g=>g.id===initialSection)){
    navigateAdminPage('system',initialSection);
    initialUrl.searchParams.delete('admin_section');
    window.history.replaceState({},document.title,initialUrl.pathname+initialUrl.search+initialUrl.hash);
  }else{renderOrdersPage();consumePushDeepLinkFromUrl();}
}


function isIosDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function isStandalonePwa() {
  return window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
}
function browserNotificationPermission(){
  return typeof Notification !== 'undefined' ? Notification.permission : 'default';
}
function sleepMs(ms){ return new Promise(resolve=>setTimeout(resolve,ms)); }
function oneSignalPushSnapshot(OneSignal){
  const push=OneSignal?.User?.PushSubscription;
  const permission=OneSignal?.Notifications?.permission === true;
  const optedIn=push?.optedIn === true;
  const id=String(push?.id || '').trim();
  const token=String(push?.token || '').trim();
  return {
    permission,
    optedIn,
    id,
    token,
    healthy: permission && optedIn && Boolean(id) && Boolean(token),
    paused: permission && !optedIn,
    pending: permission && (!id || !token),
  };
}
async function waitForHealthyPush(OneSignal, timeoutMs=20000){
  const started=Date.now();
  let state=oneSignalPushSnapshot(OneSignal);
  while(!state.healthy && Date.now()-started < timeoutMs){
    await sleepMs(500);
    state=oneSignalPushSnapshot(OneSignal);
  }
  return state;
}
function wirePhonePush(user) {
  const btn = document.getElementById('pushEnableBtn');
  if (!btn) return;

  let registeredSubscriptionId = '';
  let registrationError = '';
  let registrationTask = null;
  let deviceActionBusy = false;
  const isCurrent = () => document.getElementById('pushEnableBtn') === btn;

  const setState = (state) => {
    if (!isCurrent()) return;
    const labels = {
      on: ['deviceOn','إشعارات هذا الجهاز مفعلة ومسجلة للإدارة'],
      paused: ['deviceOff','إشعارات هذا الجهاز متوقفة'],
      pending: ['devicePending','جارٍ إكمال تسجيل إشعارات هذا الجهاز'],
      server_error: ['deviceError','تسجيل إشعارات الجهاز يحتاج إصلاح'],
      blocked: ['deviceOff','الإشعارات مرفوضة من إعدادات الجهاز'],
      unsupported: ['deviceOff','الإشعارات غير مدعومة على هذا المتصفح'],
      off: ['bell','تفعيل إشعارات هذا الجهاز'],
    };
    const [icon,label] = labels[state] || labels.off;
    btn.dataset.pushState = state;
    btn.innerHTML = adminNavIcon(icon);
    btn.title = label;
    btn.setAttribute('aria-label',label);
  };

  const classify = (OneSignal) => {
    try {
      if (OneSignal?.Notifications?.isPushSupported && !OneSignal.Notifications.isPushSupported()) return ['unsupported', oneSignalPushSnapshot(OneSignal)];
    } catch (_) {}
    const s = oneSignalPushSnapshot(OneSignal);
    if (browserNotificationPermission() === 'denied') return ['blocked', s];
    if (s.paused) return ['paused', s];
    if (s.pending) return ['pending', s];
    if (s.healthy && registeredSubscriptionId === s.id) return ['on', s];
    if (s.healthy && registrationError) return ['server_error', s];
    if (s.healthy) return ['pending', s];
    return ['off', s];
  };

  const ensureRegistered = async (OneSignal) => {
    const s = oneSignalPushSnapshot(OneSignal);
    if (!s.healthy) return s;
    if (registeredSubscriptionId === s.id) return s;
    if (registrationTask) {
      await registrationTask;
      if (registeredSubscriptionId === s.id) return s;
      return ensureRegistered(OneSignal);
    }
    registrationTask = (async () => {
      try {
        await registerAdminPushDevice(s.id);
        registeredSubscriptionId = s.id;
        registrationError = '';
      } catch (e) {
        registrationError = e?.message || String(e);
        console.warn('Admin push device registration failed:', e);
        throw e;
      }
    })();
    try { await registrationTask; } finally { registrationTask = null; }
    return s;
  };

  const refreshWith = async (OneSignal) => {
    if (!isCurrent() || deviceActionBusy) return null;
    try {
      const snapshot = oneSignalPushSnapshot(OneSignal);
      if (snapshot.healthy) {
        try { await ensureRegistered(OneSignal); } catch (_) {}
      }
      if (!isCurrent() || deviceActionBusy) return snapshot;
      const [state] = classify(OneSignal);
      setState(state);
      return snapshot;
    } catch (e) {
      console.warn('Push status refresh failed:', e);
      setState('server_error');
      return null;
    }
  };

  const refresh = () => {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function(OneSignal) { await refreshWith(OneSignal); });
  };

  const connectDevice = async (OneSignal) => {
    if (OneSignal.Notifications.permission !== true) await OneSignal.Notifications.requestPermission();
    if (OneSignal.Notifications.permission !== true) throw new Error('لم يتم منح إذن الإشعارات من الجهاز.');
    setState('pending');
    await OneSignal.User.PushSubscription.optIn();
    const finalState = await waitForHealthyPush(OneSignal, 20000);
    if (!finalState.healthy) throw new Error('لم يكتمل إنشاء اشتراك OneSignal لهذا الجهاز.');
    await ensureRegistered(OneSignal);
    const current=oneSignalPushSnapshot(OneSignal);
    if (!current.healthy || registeredSubscriptionId !== current.id) throw new Error('تغير اشتراك الجهاز أثناء التسجيل، حاول مرة أخرى.');
    setState('on');
    return current;
  };

  const openManager = (OneSignal) => {
    document.getElementById('pushManagerModal')?.remove();
    const s = oneSignalPushSnapshot(OneSignal);
    const registered = Boolean(s.id && registeredSubscriptionId === s.id);
    const statusText = registered && s.healthy ? 'مفعلة ومسجلة وجاهزة للاستلام' : s.paused ? 'متوقفة على هذا الجهاز' : s.pending ? 'جارٍ إكمال التسجيل' : registrationError ? 'اشتراك الهاتف موجود لكن تسجيل الإدارة لم يكتمل' : 'غير مفعلة';
    const idText = s.id ? `${s.id.slice(0,8)}…${s.id.slice(-6)}` : 'سيُنشأ تلقائيًا';
    const overlay = document.createElement('div');
    overlay.className='modal-overlay'; overlay.id='pushManagerModal';
    overlay.setAttribute('role','dialog'); overlay.setAttribute('aria-modal','true'); overlay.setAttribute('aria-label','إشعارات هذا الجهاز');
    overlay.innerHTML=`<section class="modal-card small-modal push-device-card"><div class="modal-head"><div><span class="pill">إشعارات الإدارة</span><h2>إشعارات هذا الجهاز</h2><p class="modal-subtitle">الحالة: <strong>${escapeHtml(statusText)}</strong></p></div><button class="icon-btn" id="pushManagerClose" aria-label="إغلاق">×</button></div><p class="push-device-note">التفعيل والإيقاف يخصّان هذا الجهاز فقط، ولا يغيّران إشعارات أجهزة الإدارة الأخرى أو عدادات الرسائل داخل اللوحة.</p><div class="push-health-box"><div><span>إذن النظام</span><strong>${s.permission?'مسموح':'غير مسموح'}</strong></div><div><span>اشتراك OneSignal</span><strong>${s.optedIn?'مفعّل':'غير مفعّل'}</strong></div><div><span>Subscription ID</span><strong dir="ltr">${escapeHtml(idText)}</strong></div><div><span>مسجل في نظام الإدارة</span><strong>${registered?'نعم ✓':'ليس بعد'}</strong></div></div><div class="inline-actions push-manager-actions"><button class="primary-btn" id="pushRepairBtn">ربط الإشعارات الآن</button>${s.healthy?'<button class="secondary-btn" id="pushStopBtn">إيقاف إشعارات هذا الجهاز</button>':''}</div><div id="pushManagerMessage" class="panel-note">${registrationError?escapeHtml(registrationError):''}</div></section>`;
    document.body.appendChild(overlay);
    const close=()=>overlay.remove(); overlay.querySelector('#pushManagerClose').onclick=close; overlay.addEventListener('click',e=>{if(e.target===overlay)close();});

    overlay.querySelector('#pushRepairBtn').onclick=async()=>{
      const repairBtn=overlay.querySelector('#pushRepairBtn'); const msg=overlay.querySelector('#pushManagerMessage');
      if (deviceActionBusy) return;
      deviceActionBusy=true; repairBtn.disabled=true; if(stopBtn) stopBtn.disabled=true; repairBtn.textContent='جارٍ الربط…'; msg.textContent='';
      try {
        await connectDevice(OneSignal);
        msg.textContent='تم ربط هذا الجهاز بنظام إشعارات الإدارة بنجاح ✓';
        setTimeout(close,900);
      } catch (e) {
        registrationError=e?.message||String(e);
        msg.textContent='تعذر الربط: '+registrationError;
      } finally { deviceActionBusy=false; await refreshWith(OneSignal); repairBtn.disabled=false; if(stopBtn) stopBtn.disabled=false; repairBtn.textContent='ربط الإشعارات الآن'; }
    };

    const stopBtn=overlay.querySelector('#pushStopBtn');
    if (stopBtn) stopBtn.onclick=async()=>{
      if (deviceActionBusy) return;
      deviceActionBusy=true; stopBtn.disabled=true; overlay.querySelector('#pushRepairBtn').disabled=true;
      try {
        // Let an already-started registration finish before deactivating this device.
        if (registrationTask) await registrationTask.catch(()=>{});
        const currentId=oneSignalPushSnapshot(OneSignal).id || s.id;
        if (currentId) await unregisterAdminPushDevice(currentId);
        registeredSubscriptionId=''; registrationError='';
        await OneSignal.User.PushSubscription.optOut();
        setState('paused');
        overlay.querySelector('#pushManagerMessage').textContent='تم إيقاف إشعارات هذا الجهاز.';
        setTimeout(close,700);
      } catch (e) {
        overlay.querySelector('#pushManagerMessage').textContent='تعذر الإيقاف: '+(e?.message||String(e));
        if (!registeredSubscriptionId) { registrationError=e?.message||String(e); setState('server_error'); }
      } finally { deviceActionBusy=false; stopBtn.disabled=false; overlay.querySelector('#pushRepairBtn').disabled=false; }
    };
  };

  btn.addEventListener('click', () => {
    if (isIosDevice() && !isStandalonePwa()) {
      alert('على iPhone و iPad افتح لوحة الإدارة من الأيقونة المثبتة على الشاشة الرئيسية، ثم فعّل الإشعارات مرة واحدة.');
      return;
    }
    if (deviceActionBusy) return;
    if (window.__halaOneSignalReady === false && window.__halaOneSignalFailed) { setState('server_error'); alert('تعذر الاتصال بخدمة الإشعارات. حدّث الصفحة وحاول مرة أخرى.'); return; }
    btn.disabled=true;
    // If the SDK is unavailable, don't leave the control permanently disabled.
    let started=false;
    let expired=false;
    const waitTimer=setTimeout(()=>{ if(!started){expired=true;btn.disabled=false;setState('server_error');} },10000);
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function(OneSignal) {
      if (expired || !isCurrent()) return;
      started=true; clearTimeout(waitTimer);
      try {
        const [state]=classify(OneSignal);
        if (state==='unsupported') { alert('هذا المتصفح لا يدعم إشعارات الويب على هذا الجهاز.'); return; }
        if (state==='blocked') { alert('الإشعارات مرفوضة من إعدادات الجهاز. فعّل السماح بالإشعارات لتطبيق إدارة هلا طلب ثم ارجع للوحة.'); return; }
        if (state==='on' || state==='paused' || state==='server_error') { openManager(OneSignal); return; }
        deviceActionBusy=true;
        await connectDevice(OneSignal);
        alert('تم تفعيل وربط إشعارات هلا طلب على هذا الجهاز.');
      } catch (error) {
        registrationError=error?.message||String(error);
        console.warn('Push activation failed:', error);
        deviceActionBusy=false; await refreshWith(OneSignal);
        openManager(OneSignal);
      } finally { deviceActionBusy=false; btn.disabled=false; }
    });
  });

  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async function(OneSignal) {
    try {
      OneSignal.User.PushSubscription.addEventListener('change', async()=>{ if(!isCurrent() || deviceActionBusy) return; if(registeredSubscriptionId!==oneSignalPushSnapshot(OneSignal).id){ registeredSubscriptionId=''; registrationError=''; } await refreshWith(OneSignal); });
      OneSignal.Notifications.addEventListener('permissionChange', async()=>{ await refreshWith(OneSignal); });
      await refreshWith(OneSignal);
    } catch (e) { console.warn('Push listener setup failed:', e); }
  });
  window.addEventListener('hala-onesignal-ready', refresh, { once:true });
  window.addEventListener('hala-onesignal-failed', ()=>setState('server_error'), { once:true });
  setTimeout(refresh, 1200);
  setTimeout(()=>{ if(!window.__halaOneSignalReady && !registeredSubscriptionId && btn.dataset.pushState==='pending' && !deviceActionBusy) setState('server_error'); },10000);
}



/* =========================================================
   Admin Stage 36 — Central push deep links.
   One server-side notification path serves iOS/iPadOS/Android.
   ========================================================= */
function consumePushDeepLinkFromUrl() {
  try {
    const url = new URL(window.location.href);
    const target = String(url.searchParams.get('admin_target') || '').trim();
    const id = String(url.searchParams.get('target_id') || '').trim();
    if (!target) return;

    const targets = {
      'pin-customers': { page:'system', systemTab:'pin-customers', type:'pin_reset' },
      'pin-partners': { page:'system', systemTab:'pin-partners', type:'pin_reset' },
      'phone-verification': { page:'system', systemTab:'phone-verification', type:'phone_verification' },
      'stores': { page:'stores', systemTab:null, type:'store_review' },
      'drivers': { page:'drivers', systemTab:null, type:'driver_review' },
      'support-customer': { page:'system', systemTab:'support', type:'support_message', source:'customer' },
      'support-partner': { page:'system', systemTab:'support', type:'support_message', source:'partner' },
    };
    const cfg = targets[target];
    if (!cfg) return;

    if (id) pendingAdminNavigationTarget = { page:cfg.page, id, type:cfg.type, source:cfg.source };
    setTimeout(() => navigateAdminPage(cfg.page, cfg.systemTab), 180);

    url.searchParams.delete('admin_target');
    url.searchParams.delete('target_id');
    window.history.replaceState({}, document.title, url.pathname + (url.search ? url.search : '') + url.hash);
  } catch (error) {
    console.warn('Push deep-link handling failed:', error);
  }
}

async function countTable(table, filterBuilder = null) {
  try {
    let q = supabase.from(table).select('*', { count:'exact', head:true });
    if (filterBuilder) q = filterBuilder(q);
    const { count, error } = await q; if (error) return { ok:false, table, error:error.message };
    return { ok:true, table, count:count || 0 };
  } catch (e) { return { ok:false, table, error:String(e) }; }
}
async function firstAvailableCount(candidates) {
  for (const t of candidates || []) { const r = await countTable(t); if (r.ok) return r; }
  return { ok:false, count:null, table:null };
}
async function firstAvailableRows(candidates, limit=8) {
  for (const t of candidates || []) {
    let query = supabase.from(t).select('*').limit(limit);
    let r = await query.order('created_at', { ascending:false });
    if (r.error && /created_at/i.test(r.error.message || '')) r = await supabase.from(t).select('*').limit(limit);
    if (!r.error) return { ok:true, table:t, rows:r.data || [] };
  }
  return { ok:false, table:null, rows:[] };
}
function pick(obj, names, fallback='—') { for (const n of names) if (obj?.[n] !== undefined && obj?.[n] !== null && obj?.[n] !== '') return obj[n]; return fallback; }
function numericPick(obj, names) { const v = pick(obj,names,null); const n = Number(v); return Number.isFinite(n) ? n : 0; }
function statusLabel(v='') {
  const s=String(v).toLowerCase(); const map={pending:'جديد',new:'جديد',accepted:'مقبول',assigned:'تم تعيين سائق',preparing:'قيد التحضير',ready:'جاهز للاستلام',picked_up:'تم الاستلام',delivered:'تم التسليم',cancelled:'ملغي',canceled:'ملغي',rejected:'ملغي'}; return map[s] || v || '—';
}
// One lightweight scan for all live-order dashboard indicators; no customer details.
async function loadLiveOrderIndicators(orderTable){
  if(!orderTable)return {ok:false,error:'ORDERS_TABLE_UNAVAILABLE'};
  try{
    const ids=new Set();let activeOrders=0,lateOrders=0;
    for await(const batch of readOrderPages({table:orderTable,fields:'id,created_at,status,driver_id'})){
      for(const row of batch){
        if(row.driver_id)ids.add(row.driver_id);
        if(!['delivered','cancelled'].includes(orderViewGroup(row))){activeOrders++;if(rowAgeMinutes(orderDateValue(row))>=45)lateOrders++;}
      }
    }
    return {ok:true,drivers:ids.size,activeOrders,lateOrders};
  }catch(e){return {ok:false,error:e.message||String(e)};}
}

function detectDateField(rows) {
  const preferred = ['created_at','placed_at','ordered_at','order_date','inserted_at','updated_at'];
  for (const key of preferred) {
    if ((rows || []).some(r => r?.[key] && !Number.isNaN(new Date(r[key]).getTime()))) return key;
  }
  const keys = new Set();
  for (const row of (rows || [])) Object.keys(row || {}).forEach(k => { if (/_at$|date/i.test(k)) keys.add(k); });
  for (const key of keys) {
    if ((rows || []).some(r => r?.[key] && !Number.isNaN(new Date(r[key]).getTime()))) return key;
  }
  return null;
}
function isTodayLocal(value) {
  if (!value) return false;
  const d = new Date(value); if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear()===now.getFullYear() && d.getMonth()===now.getMonth() && d.getDate()===now.getDate();
}
async function loadDashboardData() {
  const cfg = APP_CONFIG.dashboardTables || {};
  const orderCandidates = cfg.orders || ['orders'];
  const [ordersAll, stores, support] = await Promise.all([
    firstAvailableCount(orderCandidates),
    firstAvailableCount(cfg.stores || []),
    firstAvailableCount(cfg.support || [])
  ]);

  let todayOrders = { ok:false, count:null, table:ordersAll.table || null, source:null };
  let revenue = 0;
  let recent = { ok:false, table:ordersAll.table || null, rows:[] };
  let orderRows = [];
  let dateField = null;

  if (ordersAll.ok) {
    // Read only today's orders from Supabase; historical first-page results
    // must never determine today's totals.
    const {start:startIso,end:endIso}=ordersPeriodBounds('today');
    dateField = 'created_at';
    try {
      const {count, error: countError} = await supabase.from(ordersAll.table)
        .select('id', {count:'exact', head:true})
        .gte('created_at', startIso).lt('created_at', endIso);
      todayOrders = countError
        ? {ok:false,count:null,table:ordersAll.table,source:dateField,error:countError.message}
        : {ok:true,count:count||0,table:ordersAll.table,source:dateField};

      let total=0;
      try{
        for await(const rows of readOrderPages({table:ordersAll.table,bounds:{start:startIso,end:endIso}})){
          total+=rows.reduce((sum,row)=>sum+numericPick(row,['total_amount','grand_total','total','amount','final_total','order_total','total_price']),0);
        }
        revenue=total;
      }catch(_){revenue=null;}
      const {data:latest,error:latestError} = await supabase.from(ordersAll.table)
        .select('*').order('created_at',{ascending:false}).limit(8);
      if(!latestError) recent={ok:true,table:ordersAll.table,rows:latest||[]};
    } catch(e) {
      todayOrders={ok:false,count:null,table:ordersAll.table,source:dateField,error:String(e)};
      revenue=null;
    }
  }

  const indicators=await loadLiveOrderIndicators(ordersAll.ok?ordersAll.table:null);
  const drivers={ok:indicators.ok,table:ordersAll.table,count:indicators.ok?indicators.drivers:null,source:'orders.driver_id',error:indicators.error};
  return { ordersAll, todayOrders, stores, drivers, support, recent, revenue, dateField, indicators };
}
function metricCard(label, value, note, icon, state='') { return `<article class="metric-card ${state}"><div class="metric-icon">${icon}</div><div><span>${label}</span><strong>${value}</strong><small>${note}</small></div></article>`; }
function actionMetricCard(label,value,note,icon,action,valueKey=''){return `<button type="button" class="metric-card metric-action-card" data-metric-action="${action}" data-metric-value="${valueKey}"><div class="metric-icon">${icon}</div><div><span>${label}</span><strong>${value}</strong><small>${note}</small></div><span class="metric-action-hint">عرض التفاصيل ←</span></button>`;}
function renderLoading() { document.getElementById('content').innerHTML = `<section class="loading-panel"><div class="spinner"></div><h2>جارٍ تحميل بيانات Supabase الحقيقية...</h2><p>يتم الآن قراءة مؤشرات المنصة بدون بيانات تجريبية.</p></section>`; }
const ADMIN_READ_NOTIFICATIONS_KEY = 'hala_admin_read_notifications_v1';
let adminNotificationState = { items: [], unread: 0, loadedAt: null };
let adminNotificationGroupFilter = 'all';
let adminSecuritySubFilter = 'all';

function readNotificationKeys() {
  try { return new Set(JSON.parse(localStorage.getItem(ADMIN_READ_NOTIFICATIONS_KEY) || '[]')); }
  catch (_) { return new Set(); }
}
function saveNotificationKeys(keys) {
  try { localStorage.setItem(ADMIN_READ_NOTIFICATIONS_KEY, JSON.stringify([...keys].slice(-300))); } catch (_) {}
}
function notificationKey(item) { return `${item.type}:${item.id || item.label || ''}`; }
function rowAgeMinutes(value) {
  if (!value) return 0; const t = new Date(value).getTime(); if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.floor((Date.now() - t) / 60000));
}
function humanDurationMinutes(totalMinutes) {
  const mins=Math.max(0,Math.floor(Number(totalMinutes)||0));
  if(mins<60) return `${fmtNumber(mins)} دقيقة`;
  const days=Math.floor(mins/1440);
  const hours=Math.floor((mins%1440)/60);
  const rem=mins%60;
  const parts=[];
  if(days) parts.push(`${fmtNumber(days)} ${days===1?'يوم':'أيام'}`);
  if(hours) parts.push(`${fmtNumber(hours)} ${hours===1?'ساعة':'ساعات'}`);
  if(!days && rem) parts.push(`${fmtNumber(rem)} دقيقة`);
  return parts.join(' و') || 'أقل من دقيقة';
}
let pendingAdminNavigationTarget=null;
async function safeRows(table) {
  if(table==='orders')return readAllLiveOrders();
  try { const {data,error}=await supabase.from(table).select('*').limit(5000); return error?{ok:false,rows:[],error:error.message}:{ok:true,rows:data||[]}; }
  catch(e){ return {ok:false,rows:[],error:String(e)}; }
}
function normalizeAccountRoleV39(value='customer') {
  const s=String(value||'customer').toLowerCase();
  if (['business','store','merchant','store_owner'].includes(s)) return 'store_owner';
  if (['driver','courier'].includes(s)) return 'driver';
  if (['admin','superadmin'].includes(s)) return 'admin';
  return 'customer';
}
// FIX4: PostgREST caps a response; read account RPCs in bounded, ordered pages.
async function readAdminAccountPages(name, filter = null) {
  const rows=[];
  const size=1000;
  for(let page=0;page<100;page++) {
    let request=supabase.rpc(name);
    if(filter) request=filter(request);
    const {data,error}=await request.order('user_id',{ascending:true}).range(rows.length,rows.length+size-1);
    if(error) return {data:null,error};
    if(!Array.isArray(data)) return {data:null,error:{message:'ACCOUNT_RPC_INVALID_RESULT'}};
    if(!data.length) return {data:rows,error:null};
    if(rows.length && String(data[0].user_id)<=String(rows[rows.length-1].user_id))
      return {data:null,error:{message:'ACCOUNT_RPC_PAGE_ORDER_CHANGED'}};
    rows.push(...data);
  }
  return {data:null,error:{message:'ACCOUNT_RPC_PAGE_LIMIT'}};
}
async function safeAdminAccountIdentityV39(driversOnly=false) {
  try {
    const {data,error}=driversOnly ? await readAdminAccountPages('admin_account_identity_v39',q=>q.in('account_role',['driver','courier'])) : await supabase.rpc('admin_account_identity_v39');
    return error?{ok:false,rows:[],error:error.message}:{ok:true,rows:data||[]};
  } catch(e){ return {ok:false,rows:[],error:String(e)}; }
}
async function safeAdminAccountIdentityV57() {
  try {
    let {data,error}=await readAdminAccountPages('admin_customer_identity_v57');
    if(!error) return {ok:true,rows:data||[],v57:true};
    // Only fall back if the newer RPC is absent; never mask pagination or access errors.
    if(!['PGRST202','42883'].includes(error.code)) return {ok:false,rows:[],error:error.message,v57:true};
    ({data,error}=await readAdminAccountPages('admin_account_identity_v39'));
    return error?{ok:false,rows:[],error:error.message}:{ok:true,rows:data||[],v57:false};
  } catch(e){ return {ok:false,rows:[],error:String(e),v57:false}; }
}
function mergeAdminUserIdentityV57(baseRows, identityRows) {
  const ids=new Map((identityRows||[]).map(r=>[String(r.user_id),r]));
  return (baseRows||[]).map(row=>{
    const x=ids.get(String(row.user_id))||{};
    const effectiveType=normalizeAccountRoleV39(x.account_role||row.effective_type||row.partner_type||'customer');
    return {
      ...row,
      effective_type:effectiveType,
      email:row.email||x.email||null,
      phone:row.phone||x.phone||null,
      metadata_full_name:row.metadata_full_name||x.metadata_full_name||null,
      metadata_phone:row.metadata_phone||x.metadata_phone||null,
      is_anonymous:x.is_anonymous===true,
      is_registered_customer:x.is_registered_customer===true,
    };
  });
}
function buildCustomerIdentityFallbackFromOrders(rows=[]) {
  const out=new Map();
  for (const o of rows||[]) {
    const id=pick(o,['customer_id','customer_user_id','user_id','customer_uuid'],null);
    if(!id) continue;
    const key=String(id);
    const current=out.get(key)||{};
    const name=pick(o,['customer_name','customer_full_name','user_name','full_name','name'],null);
    const phone=pick(o,['customer_phone','phone','customer_mobile','mobile'],null);
    const email=pick(o,['customer_email','email'],null);
    out.set(key,{
      profile_full_name: current.profile_full_name || (name?String(name).trim():null),
      profile_phone: current.profile_phone || (phone?String(phone).trim():null),
      profile_email: current.profile_email || (email?String(email).trim():null),
    });
  }
  return out;
}
function mergeCustomerIdentityFallback(rows, fallbackMap) {
  return (rows||[]).map(row=>{
    const x=fallbackMap?.get(String(row.user_id))||{};
    return {
      ...row,
      profile_full_name: row.profile_full_name || x.profile_full_name || null,
      profile_phone: row.profile_phone || x.profile_phone || null,
      email: row.email || x.profile_email || null,
    };
  });
}
async function safeAdminUsers({deferFallback=false}={}) {
  try {
    const [{data,error},identityR]=await Promise.all([
      readAdminAccountPages('admin_list_users'),
      safeAdminAccountIdentityV57()
    ]);
    if(error) return {ok:false,rows:[],error:error.message};
    if(!identityR.ok) return {ok:false,rows:[],error:'تعذر التحقق من هوية العملاء: '+(identityR.error||'فشل قراءة الدالة')};
    // The identity RPC is an admin-authorized read-only source. Some deployments
    // return no rows from the legacy list RPC; do not hide registered customers.
    const identityOnly=(identityR.v57 && !(data||[]).length)
      ? identityR.rows.filter(r=>r.is_registered_customer===true && r.is_anonymous!==true && normalizeAccountRoleV39(r.account_role)==='customer').map(r=>({
          ...r, effective_type:'customer', access_status:'active',
          profile_full_name:r.metadata_full_name||null, profile_phone:r.metadata_phone||r.phone||null,
          _identity_only:true
        })) : null;
    const merged=identityOnly || mergeAdminUserIdentityV57(data||[],identityR.ok?identityR.rows:[]);
    // Stage 12: v57 is the admin-authorized source for registered-customer
    // classification. Do NOT query customer_accounts directly from the browser:
    // its RLS may correctly deny the request, which previously made the whole
    // users page appear empty even when admin RPCs returned valid customers.
    // If v57 is unavailable, preserve the existing v39 compatibility path.
    const registeredIds=new Set((identityR.v57 ? identityR.rows : [])
      .filter(r=>r.is_registered_customer===true)
      .map(r=>String(r.user_id||'')).filter(Boolean));
    const customers=merged.filter(r=>{
      if(r.effective_type!=='customer') return false;
      if(r.is_anonymous===true) return false;
      return identityR.v57 ? registeredIds.has(String(r.user_id)) : true;
    });
    // Historical order identity is only a fallback for missing account data.
    const missing=customers.some(r=>!r.profile_full_name||!r.profile_phone||!r.email);
    const ordersR=missing&&!deferFallback?await safeRows('orders'):{ok:true,rows:[]};
    const fallbackMap=buildCustomerIdentityFallbackFromOrders(ordersR.ok?ordersR.rows:[]);
    return {ok:true,rows:mergeCustomerIdentityFallback(customers,fallbackMap),fallbackPending:missing&&deferFallback,identity_v57:identityR.v57===true,base_count:(data||[]).length,identity_count:identityR.rows.length,registered_count:registeredIds.size};
  }
  catch(e){ return {ok:false,rows:[],error:String(e)}; }
}
function withinDays(value, days=7) {
  if(!value) return false;
  const t=new Date(value).getTime(); if(!Number.isFinite(t)) return false;
  return (Date.now()-t) <= days*24*60*60*1000;
}
// HTA69: Only security-code requests are queried for header notifications.
// The former general bell performed many unrelated Supabase reads per refresh.
async function loadAdminNotifications() {
  const {pin:pinResetR,phone:phoneVerificationR}=await loadSecuritySnapshot();
  const items=[];
  const read=readNotificationKeys();
  for (const r of pendingSecurityRequests(systemPageState.pinResets,'pin')) {
    const who=r.account_role==='driver'?'سائق':r.account_role==='business'?'متجر':'عميل';
    items.push({type:'pin_reset',group:'pin',status:String(r.status||'').toLowerCase(),id:r.id,label:`طلب استرجاع PIN من ${who}: ${r.phone_e164||''}`,page:'system',systemTab:r.account_role==='customer'?'pin-customers':'pin-partners',icon:'🔐',time:r.requested_at||r.updated_at||null,priority:7});
  }
  for (const r of pendingSecurityRequests(systemPageState.phoneVerifications,'phone')) {
    items.push({type:'phone_verification',group:'phone',status:String(r.status||'').toLowerCase(),id:r.id,label:`طلب تأكيد رقم هاتف: ${r.phone_e164||''}`,page:'system',systemTab:'phone-verification',icon:'📱',time:r.requested_at||r.created_at||r.updated_at||null,priority:8});
  }
  items.sort((a,b)=>new Date(b.time||0)-new Date(a.time||0));
  items.forEach(i=>i.read=read.has(notificationKey(i)));
  adminNotificationState={items,unread:items.filter(i=>!i.read).length,loadedAt:new Date()};
  updatePinBell(); updatePhoneVerifyBell();
  for(const [id,result] of [['pinBellBtn',pinResetR],['phoneVerifyBellBtn',phoneVerificationR]]){const el=document.getElementById(id);if(el){if(result.ok)el.removeAttribute('data-security-load-error');else el.setAttribute('data-security-load-error','true');}}
  return adminNotificationState;
}
function updatePhoneVerifyBell(){
  const badge=document.getElementById('phoneVerifyBellBadge'); if(!badge)return;
  const n=(adminNotificationState.items||[]).filter(i=>i.group==='phone' && i.type==='phone_verification' && i.status==='pending').length;
  const failed=!!systemPageState.phoneVerificationLoadError;badge.textContent=failed?'!':n>99?'99+':String(n);badge.title=failed?'تعذر تحديث طلبات التأكيد':'';badge.classList.toggle('hidden',!failed&&n===0);
}
function isSecurityNotification(item){
  return ['pin','access','phone'].includes(String(item?.group||''));
}
function updateAdminBell(){
  const badge=document.getElementById('adminBellBadge'); if(!badge)return;
  const n=(adminNotificationState.items||[]).filter(i=>!isSecurityNotification(i) && !i.read).length;
  badge.textContent=n>99?'99+':String(n); badge.classList.toggle('hidden',n===0);
}
function updatePinBell(){
  const badge=document.getElementById('pinBellBadge'); if(!badge)return;
  const n=(adminNotificationState.items||[]).filter(i=>i.group==='pin' && i.status==='pending').length;
  const failed=!!systemPageState.pinResetLoadError;badge.textContent=failed?'!':n>99?'99+':String(n);badge.title=failed?'تعذر تحديث طلبات الاسترجاع':'';badge.classList.toggle('hidden',!failed&&n===0);
}

function navigateAdminPage(page, systemTab=null){
  if(page==='dashboard') page='orders';
  const btn=document.querySelector(`.nav-item[data-page="${page}"]`);
  if(btn){
    if(page==='system'){btn.dataset.systemTarget=systemTab||'home';if(systemTab)systemPageState.securityHistory[systemTab]=false;}
    try{btn.click();}finally{delete btn.dataset.systemTarget;}
  }
}

function markNotificationRead(item){
  const keys=readNotificationKeys(); keys.add(notificationKey(item)); saveNotificationKeys(keys); item.read=true;
  adminNotificationState.unread=adminNotificationState.items.filter(i=>!i.read).length; updateAdminBell(); updatePinBell(); updatePhoneVerifyBell();
}
function markVisibleNotificationsRead(){
  const securityMode=adminNotificationGroupFilter==='security';
  const keys=readNotificationKeys();
  (adminNotificationState.items||[]).filter(i=>securityMode?isSecurityNotification(i):!isSecurityNotification(i)).forEach(i=>{keys.add(notificationKey(i));i.read=true;});
  saveNotificationKeys(keys); adminNotificationState.unread=adminNotificationState.items.filter(i=>!i.read).length;
  updateAdminBell(); updatePinBell(); updatePhoneVerifyBell(); renderNotificationPanel();
}
function closeNotificationPanel(){ document.getElementById('adminNotificationPanel')?.remove(); }
function renderNotificationPanel(){
  closeNotificationPanel();
  const panel=document.createElement('div'); panel.id='adminNotificationPanel'; panel.className='notification-panel';
  const allItems=adminNotificationState.items||[];
  const securityMode=adminNotificationGroupFilter==='security';
  const items=allItems.filter(i=>securityMode?isSecurityNotification(i):!isSecurityNotification(i));
  const unread=items.filter(i=>!i.read).length;
  const groupCounts=items.reduce((a,i)=>{a[i.group||'other']=(a[i.group||'other']||0)+1;return a;},{});
  const groupLabel={all:'الكل',orders:'الطلبات',stores:'المتاجر',users:'المستخدمون',drivers:'السائقون',support:'الدعم',security:'التنبيهات المهمة'};
  const groupButton=(group,icon,label)=>`<button type="button" class="notification-scope-btn ${adminNotificationGroupFilter===group?'active':''}" data-notification-group="${group}">${icon} ${label} <b>${fmtNumber(group==='all'?items.length:(groupCounts[group]||0))}</b></button>`;
  let visibleItems=items;
  if(!securityMode && adminNotificationGroupFilter!=='all') visibleItems=items.filter(i=>(i.group||'other')===adminNotificationGroupFilter);
  const securityButton=(group,icon,label)=>`<button type="button" class="notification-scope-btn ${adminSecuritySubFilter===group?'active':''}" data-security-group="${group}">${icon} ${label} <b>${fmtNumber(group==='all'?items.length:(groupCounts[group]||0))}</b></button>`;
  const filters=securityMode
    ? `<div class="notification-scope-summary security-scope-summary">${securityButton('pin','🔐','استرجاع PIN')}${securityButton('phone','📱','تأكيد الهاتف')}</div>`
    : `<div class="notification-scope-summary">${groupButton('all','🔔','الكل')}${groupButton('orders','🧾','الطلبات')}${groupButton('stores','🏪','المتاجر')}${groupButton('users','👥','المستخدمون')}${groupButton('drivers','🚚','السائقون')}${groupButton('support','🎧','الدعم')}</div>`;
  if(securityMode && adminSecuritySubFilter!=='all') visibleItems=items.filter(i=>(i.group||'other')===adminSecuritySubFilter);
  panel.innerHTML=`<div class="notification-panel-head"><div><span>${securityMode?'تنبيهات الحسابات':'مركز التنبيهات'}</span><h3>${securityMode?(adminSecuritySubFilter==='phone'?'طلبات تأكيد الهاتف':'طلبات استرجاع PIN'):'إشعارات الإدارة'}</h3><small class="notification-build">Stage 29 Mobile Core</small></div><div class="notification-head-actions"><button id="refreshAdminNotifications" class="icon-btn small">↻</button><button id="closeAdminNotifications" class="icon-btn small">✕</button></div></div>
    <div class="notification-summary"><b>${fmtNumber(unread)} غير مقروء</b><button id="markAllAdminNotifications" class="link-btn">تعليم الظاهر كمقروء</button></div>
    ${filters}
    <div class="notification-list">${visibleItems.length?visibleItems.slice(0,40).map(i=>{const idx=allItems.indexOf(i);return `<button class="notification-item ${i.read?'read':'unread'}" data-notification-index="${idx}"><span class="notification-item-icon">${i.icon}</span><span><b>${escapeHtml(i.label)}</b><small>${i.time?fmtDate(i.time):'الآن'}</small></span><i>›</i></button>`;}).join(''):`<div class="notification-empty">لا توجد إشعارات ضمن ${securityMode?'التنبيهات المهمة':(groupLabel[adminNotificationGroupFilter]||'هذا القسم')} حاليًا.</div>`}</div>`;
  document.body.appendChild(panel);
  document.getElementById('closeAdminNotifications').onclick=closeNotificationPanel;
  document.getElementById('refreshAdminNotifications').onclick=async()=>{await loadAdminNotifications();renderNotificationPanel();};
  document.getElementById('markAllAdminNotifications').onclick=markVisibleNotificationsRead;
  panel.querySelectorAll('[data-notification-group]').forEach(b=>b.addEventListener('click',()=>{adminNotificationGroupFilter=b.dataset.notificationGroup||'all';renderNotificationPanel();}));
  panel.querySelectorAll('[data-security-group]').forEach(b=>b.addEventListener('click',()=>{adminSecuritySubFilter=b.dataset.securityGroup||'all';renderNotificationPanel();}));
  panel.querySelectorAll('[data-notification-index]').forEach(b=>b.addEventListener('click',()=>{
    const i=adminNotificationState.items[Number(b.dataset.notificationIndex)];if(!i)return;
    markNotificationRead(i);closeNotificationPanel();
    pendingAdminNavigationTarget={page:i.page,id:i.conversationId||i.id,type:i.type};
    navigateAdminPage(i.page,i.systemTab);
    if(i.group==='support') setTimeout(()=>openSupportConversation(i.conversationId||i.id,i.source||''),250);
  }));
}
async function toggleNotificationPanel(){
  if(document.getElementById('adminNotificationPanel')) return closeNotificationPanel();
  if(!adminNotificationState.loadedAt) await loadAdminNotifications();
  renderNotificationPanel();
}
function wireAdminNotifications(){
  const pinBell=document.getElementById('pinBellBtn');
  const phoneBell=document.getElementById('phoneVerifyBellBtn');
  const supportBell=document.getElementById('supportBellBtn');
  supportBell?.addEventListener('click',()=>{closeNotificationPanel();navigateAdminPage('system','support');});
  refreshSupportUnread();
  if(!pinBell && !phoneBell)return;
  const openScope=async group=>{
    if(document.getElementById('adminNotificationPanel'))closeNotificationPanel();
    await loadAdminNotifications();
    adminNotificationGroupFilter='security';
    adminSecuritySubFilter=group;
    renderNotificationPanel();
  };
  pinBell?.addEventListener('click',()=>{closeNotificationPanel();navigateAdminPage('system','pin-customers');});
  phoneBell?.addEventListener('click',()=>{closeNotificationPanel();navigateAdminPage('system','phone-verification');});
  loadAdminNotifications();
  // Preserve the existing realtime subscriptions used elsewhere in system pages.
  startSystemSupportRealtime();
  startSystemSupportRealtimeSafetyRefresh();
  document.addEventListener('click',e=>{
    const panel=document.getElementById('adminNotificationPanel');
    if(panel && !panel.contains(e.target) && !pinBell?.contains(e.target) && !phoneBell?.contains(e.target))closeNotificationPanel();
  });
}

function consumePendingAdminTarget(page){
  if(!pendingAdminNavigationTarget || pendingAdminNavigationTarget.page!==page || !pendingAdminNavigationTarget.id) return;
  const target={...pendingAdminNavigationTarget};
  pendingAdminNavigationTarget=null;
  setTimeout(()=>{
    if(page==='stores'){
      const row=storesPageState.rows.find(r=>String(r.id)===String(target.id));
      if(row) openStoreDetails(row);
    } else if(page==='drivers'){
      pendingAdminNavigationTarget=target;renderDriversPage();
    } else if(page==='users'){
      const row=usersPageState.rows.find(r=>String(r.user_id)===String(target.id));
      if(row) openUserDetails(row);
    }
  },80);
}

async function loadPolishDashboardData(){
  const [d,storesR,storeReviewsR,profilesR,driverReviewsR,supportR]=await Promise.all([
    loadDashboardData(),safeRows('stores'),safeRows('admin_store_reviews'),safeRows('partner_profiles'),safeRows('admin_driver_reviews'),safeRows('customer_support_conversations')
  ]);
  const storeReviewMap=new Map((storeReviewsR.rows||[]).map(r=>[String(r.store_id),String(r.review_status||'pending')]));
  const pendingStores=(storesR.rows||[]).filter(r=>(storeReviewMap.get(String(r.id))||'pending')==='pending').length;
  const driverReviewMap=new Map((driverReviewsR.rows||[]).map(r=>[String(r.driver_id),String(r.review_status||'pending')]));
  const drivers=(profilesR.rows||[]).filter(p=>String(p.partner_type||'').toLowerCase()==='driver');
  const pendingDrivers=drivers.filter(p=>(driverReviewMap.get(String(p.id))||'pending')==='pending').length;
  const openSupport=(supportR.rows||[]).filter(c=>!['closed','resolved','done'].includes(String(pick(c,['status','state'],'open')).toLowerCase())).length;
  if(!d.indicators.ok)throw new Error('تعذر قراءة مؤشرات الطلبات الحالية: '+d.indicators.error);
  const {activeOrders,lateOrders}=d.indicators;
  return {...d,pendingStores,pendingDrivers,openSupport,activeOrders,lateOrders};
}
function actionCard(icon,title,count,description,page,systemTab=''){
  return `<button class="action-card ${count>0?'needs-action':''}" data-action-page="${page}" data-action-system-tab="${systemTab}"><span class="action-icon">${icon}</span><span><b>${title}</b><small>${description}</small></span><strong>${fmtNumber(count)}</strong><i>›</i></button>`;
}
function wireDashboardActionCards(){document.querySelectorAll('[data-action-page]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.actionPage==='orders' && document.getElementById('ordersLateFilter')){document.getElementById('ordersLateFilter').checked=true;document.getElementById('ordersDateFilter').value='all';ordersView.group='all';document.getElementById('ordersStatusFilter').value='all';changeOrdersPeriod();document.getElementById('ordersStatusCards')?.scrollIntoView({block:'start'});return;}navigateAdminPage(b.dataset.actionPage,b.dataset.actionSystemTab||null);}));}
function mobileAdminQuickActions(data){
  const securityUnread=(adminNotificationState.items||[]).filter(i=>isSecurityNotification(i)&&!i.read).length;
  return `<section class="mobile-admin-quick-actions" aria-label="إدارة سريعة للموبايل">
    <div class="mobile-quick-head"><div><span>وصول سريع</span><h3>المهام المهمة</h3></div><span class="mobile-quick-count">${fmtNumber(securityUnread)} تنبيه</span></div>
    <div class="mobile-quick-grid">
      <button type="button" data-mobile-admin-target="pin-customers"><span>🔐</span><b>PIN العملاء</b><small>طلبات الاسترجاع</small></button>
      <button type="button" data-mobile-admin-target="pin-partners"><span>🤝</span><b>PIN الشركاء</b><small>متجر وسائق</small></button>
      <button type="button" data-mobile-admin-page="stores"><span>🏪</span><b>تسجيل المتاجر</b><small>${fmtNumber(data?.pendingStores||0)} قيد المراجعة</small></button>
      <button type="button" data-mobile-admin-page="drivers"><span>🚚</span><b>تسجيل السائقين</b><small>${fmtNumber(data?.pendingDrivers||0)} قيد المراجعة</small></button>
    </div>
  </section>`;
}
function wireMobileAdminQuickActions(){
  document.querySelectorAll('[data-mobile-admin-target]').forEach(b=>b.addEventListener('click',()=>navigateAdminPage('system',b.dataset.mobileAdminTarget)));
  document.querySelectorAll('[data-mobile-admin-page]').forEach(b=>b.addEventListener('click',()=>navigateAdminPage(b.dataset.mobileAdminPage)));
}
async function renderOrdersDailySummary() {
  const host=document.getElementById('ordersDailySummary');
  if(!host || document.querySelector('.nav-item[data-page].active')?.dataset.page!=='orders')return;
  const generation=adminPageReadGeneration;
  const isCurrent=()=>generation===adminPageReadGeneration && host===document.getElementById('ordersDailySummary');
  host.innerHTML='<p class="panel-note">جارٍ تحميل ملخص اليوم…</p>';
  let d;
  try { d=await loadPolishDashboardData(); } catch(e) { if(isCurrent())host.innerHTML=`<p class="alert error">تعذر تحميل الملخص: ${escapeHtml(String(e))}</p><button id="retryDailySummary" class="secondary-btn compact">إعادة المحاولة</button>`; host.querySelector('#retryDailySummary')?.addEventListener('click',renderOrdersDailySummary); return; }
  if(!isCurrent())return;
  host.innerHTML=`
    <div class="panel-head"><div><h3>ملخص اليوم</h3><p class="panel-note">مؤشرات المنصة العامة، مستقلة عن فلاتر قائمة الطلبات.</p></div><button id="refreshDashboard" class="secondary-btn compact">تحديث الملخص</button></div>
    ${mobileAdminQuickActions(d)}
    <section class="metrics-grid polish-metrics">
      ${metricCard('طلبات اليوم',d.todayOrders.ok?fmtNumber(d.todayOrders.count):'—','طلبات مسجلة اليوم','🧾')}
      ${metricCard('طلبات نشطة',fmtNumber(d.activeOrders),'لم تُسلّم أو تُلغَ بعد','📦')}
      ${metricCard('مبيعات اليوم',d.revenue===null?'—':fmtMoney(d.revenue),'إجمالي قيمة طلبات اليوم','💰')}
      ${metricCard('المتاجر',d.stores.ok?fmtNumber(d.stores.count):'—','المتاجر المسجلة','🏪')}
      ${metricCard('السائقون',d.drivers.ok?fmtNumber(d.drivers.count):'—','سائقون ظهروا في الطلبات','🚚')}
    </section>
    <section class="action-center panel"><div class="panel-head"><div><span>الأولوية</span><h3>يحتاج إجراء منك</h3></div><span class="tag">${fmtNumber(d.pendingStores+d.pendingDrivers+d.openSupport+d.lateOrders)} تنبيه</span></div>
      <div class="action-grid">
        ${actionCard('🏪','متاجر تنتظر الموافقة',d.pendingStores,'راجع طلبات انضمام المتاجر','stores')}
        ${actionCard('🚚','سائقون ينتظرون المراجعة',d.pendingDrivers,'راجع حسابات ووثائق السائقين','drivers')}
        ${actionCard('⏱️','طلبات متأخرة',d.lateOrders,'طلبات نشطة مرّ عليها 45 دقيقة أو أكثر','orders')}
        ${actionCard('🎧','دعم يحتاج متابعة',d.openSupport,'محادثات دعم غير مغلقة','system','support')}
      </div>
    </section>`;
  document.getElementById('refreshDashboard')?.addEventListener('click',async()=>{await loadAdminNotifications();renderOrdersDailySummary();});
  wireDashboardActionCards(); wireMobileAdminQuickActions();
}

const ORDER_STATUS_OPTIONS = [
  ['pending','جديد'], ['accepted','مقبول'], ['assigned','تم تعيين سائق'], ['preparing','قيد التحضير'],
  ['ready','جاهز للاستلام'], ['picked_up','تم الاستلام'], ['delivered','تم التسليم'],
  ['cancelled','ملغي']
];

function normalizeStatus(value='') {
  const s = String(value || '').toLowerCase().trim();
  const aliases = {new:'pending',canceled:'cancelled',cancelled:'cancelled',driver_assigned:'assigned',assigned_to_driver:'assigned',in_preparation:'preparing',preparation:'preparing',ready_for_pickup:'ready',pickedup:'picked_up',completed:'delivered'};
  return aliases[s] || s;
}
function orderSearchText(row) {
  return Object.values(row || {}).filter(v => ['string','number'].includes(typeof v)).join(' ').toLowerCase();
}
function orderDisplayNo(row) { return pick(row,['order_number','number','id'],'—'); }
function isPickupOrder(row) { return row?.fulfillment_type === 'pickup'; }
function pickupOrderTime(row) {
  if (!row?.scheduled_pickup_at) return 'غير محدد';
  const d=new Date(row.scheduled_pickup_at);
  if (!Number.isFinite(d.getTime())) return 'غير محدد';
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone:'Asia/Baghdad', day:'2-digit', month:'2-digit',
    hour:'2-digit', minute:'2-digit', hourCycle:'h23'
  }).formatToParts(d).map(p => [p.type,p.value]));
  const hour = Number(parts.hour);
  return `${parts.day}/${parts.month} • ${hour % 12 || 12}:${parts.minute} ${hour < 12 ? 'صباحاً' : 'مساءً'}`;
}
function fulfillmentStatusLabel(row) {
  const status=normalizeStatus(pick(row,['status','order_status'],''));
  if (isPickupOrder(row) && status==='ready') return 'جاهز للاستلام';
  if (isPickupOrder(row) && status==='delivered') return 'تم الاستلام';
  return statusLabel(pick(row,['status','order_status'],'—'));
}
function orderStatusKey(row) { return normalizeStatus(pick(row,['status','order_status'],'')); }
function orderDateValue(row) {
  const field = detectDateField([row]);
  return field ? row[field] : pick(row,['created_at','placed_at','ordered_at','order_date','updated_at'],null);
}
function shortId(v) { const x=String(v||'—'); return x.length>14 ? `${x.slice(0,8)}…${x.slice(-4)}` : x; }
function statusOptionsHtml(current='') {
  const key = normalizeStatus(current);
  const known = new Set(ORDER_STATUS_OPTIONS.map(([v])=>v));
  const extra = key && !known.has(key) ? `<option value="${escapeHtml(key)}" selected>${escapeHtml(statusLabel(current))}</option>` : '';
  return extra + ORDER_STATUS_OPTIONS.map(([v,l])=>`<option value="${v}" ${v===key?'selected':''}>${l}</option>`).join('');
}

let ordersPageState = { rows:[], filtered:[], selected:null, dateField:null, statusField:'status', lookups:{stores:new Map(),profiles:new Map()}, zones:new Map() };

async function fetchLookupTable(table, fields='*') {
  try {
    const { data, error } = await supabase.from(table).select(fields).limit(5000);
    if (error) return { ok:false, rows:[], error:error.message };
    return { ok:true, rows:data || [] };
  } catch (e) { return { ok:false, rows:[], error:String(e) }; }
}

async function loadOrderLookups() {
  const [storesR, profilesR] = await Promise.all([
    fetchLookupTable('stores', 'id,name,phone,zone_id'),
    fetchLookupTable('partner_profiles', 'id,full_name,phone,email,partner_type')
  ]);
  const stores = new Map((storesR.rows || []).map(r => [String(r.id), r]));
  const profiles = new Map((profilesR.rows || []).map(r => [String(r.id), r]));
  return { stores, profiles, storeLookupOk:storesR.ok, profileLookupOk:profilesR.ok };
}

function profileFor(id) { return id ? ordersPageState.lookups?.profiles?.get(String(id)) : null; }
function storeFor(id) { return id ? ordersPageState.lookups?.stores?.get(String(id)) : null; }
function customerLabel(row) {
  const p = profileFor(row.customer_id);
  return pick(row,['customer_name','customer_full_name'], pick(p,['full_name','email'],'عميل'));
}
function customerPhone(row) {
  const p = profileFor(row.customer_id);
  return pick(row,['customer_phone'], pick(p,['phone'],'غير متوفر'));
}
function storeLabel(row) {
  const s = storeFor(row.store_id);
  return pick(row,['store_name','restaurant_name'], pick(s,['name'], shortId(row.store_id)));
}
function driverLabel(row) {
  if (!row.driver_id) return 'غير مسند';
  const p = profileFor(row.driver_id);
  return pick(p,['full_name','email'], shortId(row.driver_id));
}
function paymentMethodLabel(v) { const s=String(v||'').toLowerCase(); return ({cash:'نقدًا',card:'بطاقة',online:'دفع إلكتروني'})[s] || v || 'غير محدد'; }
function paymentStatusLabel(v) { const s=String(v||'').toLowerCase(); return ({pending:'معلّق',paid:'مدفوع',failed:'فشل',refunded:'مسترجع'})[s] || v || 'غير محدد'; }

// Note 6: orders are read in stable, bounded server pages, with no record ceiling.
// created_at + id is a unique cursor (orders schema: both NOT NULL).
// It also avoids large OFFSET scans and duplicate/shifted pages on new inserts.
const ADMIN_ORDER_FETCH_SIZE = 500;
async function* readOrderPages({table='orders',fields='*',bounds={},isCurrent=()=>true,driverOnly=false}={}) {
  let cursor=null;
  while(true){
    if(!isCurrent())throw new Error('READ_SUPERSEDED');
    let query=supabase.from(table).select(fields);
    if(bounds.start)query=query.gte('created_at',bounds.start);
    if(bounds.end)query=query.lt('created_at',bounds.end);
    if(driverOnly)query=query.not('driver_id','is',null);
    if(cursor)query=query.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`);
    const {data,error}=await query.order('created_at',{ascending:false}).order('id',{ascending:false}).limit(ADMIN_ORDER_FETCH_SIZE);
    if(!isCurrent())throw new Error('READ_SUPERSEDED');
    if(error)throw new Error(error.message||'ORDER_READ_FAILED');
    const batch=data||[];
    if(!batch.length)return;
    const last=batch[batch.length-1];
    // Validate values before using them in a PostgREST filter. Preserve fractional seconds.
    const next={created_at:String(last.created_at||''),id:String(last.id||'')};
    if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/.test(next.created_at)||!Number.isFinite(Date.parse(next.created_at))||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(next.id))throw new Error('INVALID_ORDER_CURSOR');
    if(cursor&&cursor.id===next.id&&cursor.created_at===next.created_at)throw new Error('ORDER_CURSOR_NOT_ADVANCING');
    yield batch;
    cursor=next;
    // Continue until an empty page, even if a server Max Rows setting is lower than 500.
  }
}
async function fetchOrdersForAdmin(bounds={},isCurrent=()=>true) {
  const rows=[];let warning='';
  try{
    for await(const batch of readOrderPages({bounds,isCurrent})) rows.push(...batch);
  }catch(e){
    if(!isCurrent()||e.message==='READ_SUPERSEDED')return {ok:false,rows:[],error:'READ_SUPERSEDED'};
    if(!rows.length)return {ok:false,rows:[],error:e.message||String(e)};
    warning=`تعذر تحميل بعض الطلبات الأقدم: ${e.message||String(e)}`;
  }
  const dateField=detectDateField(rows);
  const statusField=rows.some(r=>Object.prototype.hasOwnProperty.call(r,'status'))?'status':(rows.some(r=>Object.prototype.hasOwnProperty.call(r,'order_status'))?'order_status':'status');
  return {ok:true,rows,dateField,statusField,warning};
}
// Strict reads for statistics: never silently accept a partial data set.
async function readAllLiveOrders(options={}){
  const rows=[];
  try{for await(const batch of readOrderPages(options))rows.push(...batch);return {ok:true,rows};}
  catch(e){return {ok:false,rows:[],error:e.message||String(e)};}
}

function renderOrdersRows(rows) {
  if (!rows.length) return `<tr><td colspan="8" class="muted-cell">لا توجد طلبات مطابقة للبحث أو الفلتر.</td></tr>`;
  return rows.map(row => {
    const no = orderDisplayNo(row);
    const status = fulfillmentStatusLabel(row);
    const amount = numericPick(row,['total_amount','grand_total','total','amount','final_total','order_total','total_price']);
    const customer = customerLabel(row);
    const store = storeLabel(row);
    const driver = isPickupOrder(row) ? 'سفري – لا يوجد سائق' : driverLabel(row);
    return `<tr data-order-id="${escapeHtml(String(row.id))}">
      <td data-mobile-label="الطلب"><button class="link-btn order-open" data-id="${escapeHtml(row.id)}">${escapeHtml(String(no).slice(0,24))}</button>${isPickupOrder(row)?` <span class="tag">سفري</span>`:''}</td>
      <td data-mobile-label="العميل">${escapeHtml(String(customer))}</td>
      <td data-mobile-label="المتجر"><strong class="primary-entity">${escapeHtml(String(store))}</strong></td>
      <td data-mobile-label="السائق">${escapeHtml(String(driver))}</td>
      <td data-mobile-label="الحالة"><span class="status-pill">${escapeHtml(status)}</span></td>
      <td data-mobile-label="الإجمالي">${amount ? fmtMoney(amount) : '—'}</td>
      <td data-mobile-label="الوقت">${fmtDate(orderDateValue(row))}</td>
      <td data-mobile-label=""><button class="secondary-btn compact order-open" data-id="${escapeHtml(row.id)}">التفاصيل</button></td>
    </tr>`;
  }).join('');
}

// Display-only zone classification. Prefer order-time snapshots; never use delivery zone
// as the store's zone. Historical orders without snapshots use the current store zone.
function orderAdminOriginZone(row) {
  const savedName=String(row?.store_zone_name ?? row?.origin_zone_name ?? '').trim();
  if(savedName) return reportCanonicalZoneName(savedName);
  const savedId=String(row?.store_zone_id ?? row?.origin_zone_id ?? '').trim();
  // No order-time origin snapshot: current store zone is not historical evidence.
  if(!savedId) return 'غير محددة';
  const zoneId=savedId;
  const name=ordersPageState.zones?.get(zoneId)?.name;
  const normalized=reportCanonicalZoneName(name||'');
  return normalized==='بخديدا'||normalized==='برطلة' ? normalized : 'غير محددة';
}
const ORDER_VIEW_GROUPS=[['pending','الجديدة'],['preparing','قيد التحضير'],['delivery','قيد التوصيل'],['delivered','المكتملة'],['cancelled','الملغاة'],['all','جميع الطلبات']];
let ordersView={group:'all',loading:false,periodKey:'',warning:'',generation:0,request:0};
const ADMIN_VISIBLE_PAGE_SIZE=50;
function renderAdminListPager(id,total,page,onPage){
  const host=document.getElementById(id);if(!host)return 0;
  const pages=Math.max(1,Math.ceil(total/ADMIN_VISIBLE_PAGE_SIZE));
  const current=Math.min(Math.max(0,page||0),pages-1);
  host.hidden=total<=ADMIN_VISIBLE_PAGE_SIZE;
  host.innerHTML=`<button type="button" class="secondary-btn compact" data-list-step="-1" ${current===0?'disabled':''}>السابق</button><span aria-live="polite">${fmtNumber(current*ADMIN_VISIBLE_PAGE_SIZE+1)}–${fmtNumber(Math.min(total,(current+1)*ADMIN_VISIBLE_PAGE_SIZE))} من ${fmtNumber(total)}</span><button type="button" class="secondary-btn compact" data-list-step="1" ${current>=pages-1?'disabled':''}>التالي</button>`;
  host.querySelectorAll('[data-list-step]').forEach(b=>b.addEventListener('click',()=>onPage(current+Number(b.dataset.listStep))));
  return current;
}
let ordersAutoTimer=null;
function stopOrdersAutoRefresh(){if(ordersAutoTimer){clearInterval(ordersAutoTimer);ordersAutoTimer=null;}}
function orderViewGroup(row){
  const key=orderStatusKey(row);
  if(key==='pending')return 'pending';
  if(['accepted','preparing','ready','assigned'].includes(key))return 'preparing';
  if(['picked_up','out_for_delivery','on_the_way','in_delivery','delivering'].includes(key))return 'delivery';
  if(key==='delivered')return 'delivered';
  if(['cancelled','rejected'].includes(key))return 'cancelled';
  return 'other';
}
function orderBaghdadDay(now=new Date()){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baghdad',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
function orderDayShift(day,days){const d=new Date(`${day}T00:00:00Z`);d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
function orderDayIso(day){return new Date(`${day}T00:00:00+03:00`).toISOString();}
function ordersPeriodBounds(period,from='',to='',now=new Date()){
  const today=orderBaghdadDay(now);
  if(period==='all')return {};
  if(period==='custom'){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||from>to)return null;
    return {start:orderDayIso(from),end:orderDayIso(orderDayShift(to,1))};
  }
  const days=period==='yesterday'?1:period==='7d'?6:period==='30d'?29:period==='45d'?44:0;
  return {start:orderDayIso(orderDayShift(today,-days)),end:orderDayIso(period==='yesterday'?today:orderDayShift(today,1))};
}
function ordersCurrentBounds(){return ordersPeriodBounds(document.getElementById('ordersDateFilter')?.value||'today',document.getElementById('ordersFrom')?.value,document.getElementById('ordersTo')?.value);}
function ordersBaseRows(){
  const q=(document.getElementById('ordersSearch')?.value||'').trim().toLowerCase();
  const storeId=document.getElementById('ordersStoreFilter')?.value||'all';
  const zoneFilter=document.getElementById('ordersZoneFilter')?.value||'all';
  const late=document.getElementById('ordersLateFilter')?.checked;
  return ordersPageState.rows.filter(r=>{
    if(q && ![orderSearchText(r),customerLabel(r),customerPhone(r),storeLabel(r),driverLabel(r)].some(v=>String(v||'').toLowerCase().includes(q)))return false;
    if(storeId!=='all' && String(r.store_id||'')!==storeId)return false;
    if(zoneFilter!=='all' && orderAdminOriginZone(r)!==zoneFilter)return false;
    if(late && (['delivered','cancelled'].includes(orderViewGroup(r))||rowAgeMinutes(orderDateValue(r))<45))return false;
    return true;
  });
}
function applyOrdersFilters(){
  const status=document.getElementById('ordersStatusFilter')?.value||'all';
  const base=ordersBaseRows();
  const counts=Object.fromEntries(ORDER_VIEW_GROUPS.map(([id])=>[id,0]));
  counts.all=base.length;
  base.forEach(r=>{const g=orderViewGroup(r);if(g in counts && g!=='all')counts[g]++;});
  document.querySelectorAll('[data-order-group]').forEach(b=>{
    const active=b.dataset.orderGroup===ordersView.group;
    b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
    b.querySelector('strong').textContent=ordersView.loading||ordersView.failed?'—':`${ordersView.warning?'≥ ':''}${fmtNumber(counts[b.dataset.orderGroup])}`;
  });
  const rows=base.filter(r=>(ordersView.group==='all'||orderViewGroup(r)===ordersView.group)&&(status==='all'||orderStatusKey(r)===status));
  ordersPageState.filtered=rows;
  ordersView.page=renderAdminListPager('ordersListPager',ordersView.loading?0:rows.length,ordersView.page,page=>{ordersView.page=page;applyOrdersFilters();});
  const visible=rows.slice(ordersView.page*ADMIN_VISIBLE_PAGE_SIZE,(ordersView.page+1)*ADMIN_VISIBLE_PAGE_SIZE);
  const body=document.getElementById('ordersTableBody');
  if(body)body.innerHTML=ordersView.loading?'<tr><td colspan="8" class="muted-cell">جارٍ تحميل الفترة المحددة…</td></tr>':ordersView.failed&&!rows.length?'<tr><td colspan="8" class="muted-cell">تعذر عرض نتائج الفترة. تحقق من الرسالة أعلاه.</td></tr>':renderOrdersRows(visible);
  const count=document.getElementById('ordersResultCount');if(count)count.textContent=ordersView.loading?'جارٍ التحميل':ordersView.failed?'تعذر التحديث':`${fmtNumber(rows.length)} طلب${ordersView.warning?' محمّل':''}`;
  wireOrderRowButtons();
}
function updateOrdersStatusOptions(){
  const select=document.getElementById('ordersStatusFilter');if(!select)return;
  const current=select.value;
  const statuses=[...new Set(ordersPageState.rows.map(orderStatusKey).filter(Boolean))];
  const known=new Set(ORDER_STATUS_OPTIONS.map(([v])=>v));
  select.innerHTML='<option value="all">كل الحالات</option>'+ORDER_STATUS_OPTIONS.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')+statuses.filter(v=>!known.has(v)).map(v=>`<option value="${escapeHtml(v)}">${escapeHtml(statusLabel(v))}</option>`).join('');
  select.value=[...select.options].some(o=>o.value===current)?current:'all';
}
function setOrdersReadMessage(text='',error=false){const node=document.getElementById('ordersReadMessage');if(node){node.textContent=text;node.hidden=!text;node.classList.toggle('error',error);}}
async function changeOrdersPeriod({automatic=false}={}){
  const host=document.getElementById('ordersStatusCards');if(!host)return;
  const generation=adminPageReadGeneration;
  const custom=document.getElementById('ordersDateFilter').value==='custom';
  document.getElementById('ordersCustomDates').hidden=!custom;
  const bounds=ordersCurrentBounds();
  if(!bounds){++ordersView.request;ordersView.refreshing=false;ordersView.loading=false;ordersView.warning='';ordersView.failed=true;ordersPageState.rows=[];applyOrdersFilters();setOrdersReadMessage('حدد تاريخ بداية ونهاية صحيحين.',true);return;}
  if(automatic && (ordersView.loading || document.getElementById('orderModal') || document.hidden))return;
  const key=JSON.stringify(bounds),request=++ordersView.request;
  const isCurrent=()=>generation===adminPageReadGeneration && host===document.getElementById('ordersStatusCards') && request===ordersView.request;
  const keepRows=automatic && key===ordersView.periodKey;
  if(!keepRows){ordersView.page=0;ordersView.loading=true;ordersView.warning='';ordersView.failed=false;ordersPageState.rows=[];applyOrdersFilters();setOrdersReadMessage();}
  // Only one periodic read at a time; foreground filter changes can supersede it.
  ordersView.refreshing=true;
  const r=await fetchOrdersForAdmin(bounds,isCurrent);
  if(!isCurrent())return;
  ordersView.refreshing=false;ordersView.loading=false;
  if(!r.ok){ordersView.failed=true;if(!keepRows)ordersPageState.rows=[];ordersView.warning=r.error||'تعذر قراءة الطلبات';setOrdersReadMessage(`تعذر تحديث الطلبات: ${ordersView.warning}${keepRows?' — البيانات المعروضة من آخر تحديث ناجح.':''}`,true);applyOrdersFilters();return;}
  ordersView.periodKey=key;ordersView.failed=false;ordersView.warning=r.warning||'';
  ordersPageState.rows=r.rows;ordersPageState.dateField=r.dateField;ordersPageState.statusField=r.statusField;
  setOrdersReadMessage(r.warning||'');updateOrdersStatusOptions();applyOrdersFilters();
  const time=document.getElementById('ordersLastUpdated');if(time)time.textContent=`آخر تحديث: ${new Date().toLocaleTimeString('ar-IQ',{timeZone:'Asia/Baghdad',hour:'2-digit',minute:'2-digit',second:'2-digit'})}`;
  if(pendingAdminNavigationTarget?.page==='orders' && pendingAdminNavigationTarget.id){
    const targetId=String(pendingAdminNavigationTarget.id);pendingAdminNavigationTarget=null;
    let target=r.rows.find(x=>String(x.id)===targetId);
    if(!target){try{const {data,error}=await supabase.from('orders').select('*').eq('id',targetId).maybeSingle();if(!error)target=data;}catch(_){}}
    if(isCurrent() && target && !document.getElementById('orderModal'))openOrderDetails(target);
    else if(isCurrent())setOrdersReadMessage('الطلب المطلوب غير متاح ضمن السجلات الحالية.',true);
  }
}

function wireOrderRowButtons() {
  document.querySelectorAll('.order-open').forEach(btn => btn.addEventListener('click', () => {
    const row = ordersPageState.rows.find(r => String(r.id) === String(btn.dataset.id));
    if (row) openOrderDetails(row);
  }));
}

function detailItem(label,value,rawHtml=false) { return `<div class="detail-item"><span>${label}</span><b>${rawHtml?String(value ?? '—'):escapeHtml(String(value ?? '—'))}</b></div>`; }
function openOrderDetails(row) {
  if(document.getElementById('orderModal'))return;
  if(ordersView.refreshing && !ordersView.loading){++ordersView.request;ordersView.refreshing=false;}
  ordersPageState.selected = row;
  const amount = numericPick(row,['total_amount','grand_total','total','amount','final_total','order_total','total_price']);
  const subtotal = numericPick(row,['subtotal','sub_total']);
  const deliveryFee = numericPick(row,['delivery_fee','shipping_fee']);
  const discount = numericPick(row,['discount_amount','discount']);
  const statusRaw = pick(row,['status','order_status'],'');
  const customer = customerLabel(row);
  const store = storeLabel(row);
  const driver = isPickupOrder(row) ? 'لا يوجد سائق' : driverLabel(row);
  const address = pick(row,['delivery_address','address'],'غير متوفر');
  const overlay = document.createElement('div'); overlay.className='modal-overlay'; overlay.id='orderModal';
  overlay.innerHTML = `<section class="modal-card">
    <div class="modal-head"><div><span class="pill">طلب ${escapeHtml(String(orderDisplayNo(row)).slice(0,24))}</span><h2>تفاصيل الطلب</h2><p class="modal-subtitle">بيانات تشغيلية واضحة للإدارة، مع إخفاء المعرفات التقنية داخل القسم المتقدم.</p></div><button class="icon-btn" id="closeOrderModal">✕</button></div>
    <div class="details-grid admin-order-details">
      ${detailItem('رقم الطلب', orderDisplayNo(row))}
      ${detailItem('الحالة الحالية', fulfillmentStatusLabel(row))}
      ${detailItem('نوع الطلب', isPickupOrder(row) ? 'استلام من المحل – سفري' : 'توصيل')}
      ${isPickupOrder(row)?detailItem('موعد الاستلام (العراق)',pickupOrderTime(row)):''}
      ${detailItem('العميل', customer)}
      ${detailItem('هاتف العميل', customerPhone(row))}
      ${detailItem('المتجر', store)}
      ${detailItem('السائق', driver)}
      ${detailItem('الإجمالي', amount ? fmtMoney(amount) : '0 د.ع')}
      ${detailItem('المجموع قبل الإضافات', fmtMoney(subtotal))}
      ${detailItem('رسوم التوصيل', fmtMoney(deliveryFee))}
      ${detailItem('الخصم', fmtMoney(discount))}
      ${detailItem('طريقة الدفع', paymentMethodLabel(pick(row,['payment_method'],'')))}
      ${detailItem('حالة الدفع', paymentStatusLabel(pick(row,['payment_status'],'')))}
      ${isPickupOrder(row)?'':detailItem('عنوان التوصيل', address)}
      ${detailItem('تاريخ الطلب', fmtDate(orderDateValue(row)))}
    </div>
    ${isPickupOrder(row)?'<p class="panel-note">يتم تحديث حالة السفري من تطبيق الشركاء.</p>':`<div class="status-editor"><label>تحديث حالة الطلب<select id="orderStatusSelect">${statusOptionsHtml(statusRaw)}</select></label><button class="primary-btn compact" id="saveOrderStatus">حفظ الحالة</button></div>`}
    <div id="orderStatusMessage"></div>
    <details class="raw-details"><summary>البيانات التقنية / بقية حقول الطلب</summary><div class="raw-grid">${Object.entries(row).map(([k,v])=>detailItem(k, typeof v==='object'?JSON.stringify(v):v)).join('')}</div></details>
  </section>`;
  document.body.appendChild(overlay);
  const close=()=>overlay.remove();
  document.getElementById('closeOrderModal').addEventListener('click',close);
  overlay.addEventListener('click',e=>{ if(e.target===overlay) close(); });
  document.getElementById('saveOrderStatus')?.addEventListener('click',()=>updateOrderStatus(row));
}

async function updateOrderStatus(row) {
  const select = document.getElementById('orderStatusSelect'); const btn=document.getElementById('saveOrderStatus'); const box=document.getElementById('orderStatusMessage');
  const generation=adminPageReadGeneration;
  const next = select.value; btn.disabled=true; btn.textContent='جارٍ الحفظ...'; box.innerHTML='';
  const field = ordersPageState.statusField || 'status';
  const { data, error } = await supabase.from('orders').update({ [field]: next }).eq('id', row.id).select().maybeSingle();
  btn.disabled=false; btn.textContent='حفظ الحالة';
  if (error) { box.innerHTML=`<div class="alert error">تعذر تحديث الحالة: ${escapeHtml(error.message)}. إذا لم تُشغّل SQL الخاص بـ Stage 3 فشغّله مرة واحدة.</div>`; return; }
  box.innerHTML='<div class="alert success">تم تحديث حالة الطلب بنجاح.</div>';
  if(generation!==adminPageReadGeneration)return;
  const idx=ordersPageState.rows.findIndex(r=>String(r.id)===String(row.id)); if(idx>=0) ordersPageState.rows[idx]=data || {...row,[field]:next};
  ordersPageState.selected=data || {...row,[field]:next};
  applyOrdersFilters();
}

async function renderOrdersPage(){
  if(document.querySelector('.nav-item[data-page].active')?.dataset.page!=='orders')return;
  const isCurrent=beginAdminPageRead('orders');stopOrdersAutoRefresh();
  const content=document.getElementById('content');
  ordersView={group:'all',loading:true,periodKey:'',warning:'',request:0,refreshing:false};
  ordersPageState={rows:[],filtered:[],selected:null,dateField:null,statusField:'status',lookups:{stores:new Map(),profiles:new Map()},zones:new Map()};
  const today=orderBaghdadDay();
  content.innerHTML=`<section class="orders-unified-head"><div><span class="pill">هلا طلب · الإدارة</span><h2>إدارة الطلبات والمتابعة</h2><p>تابع حالات الطلبات واختر الفترة أو المتجر المطلوب. تعرض هذه القائمة تفاصيل الطلبات المتاحة؛ الأرقام التاريخية المحفوظة تظهر في التقارير.</p></div><button id="refreshOrders" class="secondary-btn compact" type="button">↻ تحديث الطلبات</button></section>
    <section class="orders-toolbar polish-toolbar">
      <label class="compact-filter"><span>منطقة المتجر</span><select id="ordersZoneFilter"><option value="all">كل المناطق</option><option value="بخديدا">بخديدا</option><option value="برطلة">برطلة</option><option value="غير محددة">غير محددة</option></select></label>
      <label class="compact-filter"><span>الفترة</span><select id="ordersDateFilter"><option value="today">اليوم</option><option value="yesterday">الأمس</option><option value="7d">آخر 7 أيام</option><option value="30d">آخر 30 يومًا</option><option value="45d">آخر 45 يومًا</option><option value="custom">فترة محددة</option><option value="all">كل التفاصيل المتاحة</option></select></label>
      <label class="compact-filter"><span>المتجر</span><select id="ordersStoreFilter"><option value="all">كل المتاجر</option></select></label>
      <div id="ordersCustomDates" class="orders-custom-dates" hidden><label>من<input id="ordersFrom" type="date" value="${today}"></label><label>إلى<input id="ordersTo" type="date" value="${today}"></label></div>
    </section>
    <section id="ordersStatusCards" class="orders-status-cards" aria-label="حالات الطلبات">${ORDER_VIEW_GROUPS.map(([id,label])=>`<button type="button" data-order-group="${id}" class="order-group-card ${id==='all'?'active':''}" aria-pressed="${id==='all'}"><span>${label}</span><strong>—</strong></button>`).join('')}</section>
    <section class="orders-toolbar polish-toolbar orders-search-toolbar">
      <label class="search-box"><input id="ordersSearch" type="search" placeholder="بحث برقم الطلب، العميل، المتجر أو السائق" /></label>
      <label class="compact-filter"><span>الحالة التفصيلية</span><select id="ordersStatusFilter"><option value="all">كل الحالات</option></select></label>
      <label class="orders-late-toggle"><input id="ordersLateFilter" type="checkbox"> المتأخرة فقط</label>
      <span id="ordersResultCount" class="tag">جارٍ التحميل</span>
    </section>
    <details id="ordersSummaryDetails" class="panel orders-summary-details"><summary>ملخص اليوم والمهام الإدارية</summary><div id="ordersDailySummary"></div></details>
    <div id="ordersReadMessage" class="orders-read-message" role="status" hidden></div><div id="ordersLookupMessage" class="orders-read-message" hidden></div>
    <article class="panel orders-panel"><div class="table-wrap"><table class="data-table orders-table"><thead><tr><th>الطلب</th><th>العميل</th><th>المتجر</th><th>السائق</th><th>الحالة</th><th>الإجمالي</th><th>الوقت</th><th></th></tr></thead><tbody id="ordersTableBody"></tbody></table></div><div class="admin-list-pager" id="ordersListPager" hidden></div><p id="ordersLastUpdated" class="orders-last-updated"></p><p class="orders-last-updated">تتحدث الفترات المحددة تلقائيًا كل 20 ثانية أثناء فتح الصفحة. كل التواريخ: تحديث يدوي.</p></article>
    <details id="ordersDiagnosticDetails" class="panel orders-summary-details"><summary>تشخيص قراءة الطلبات (متقدم)</summary><div id="ordersDiagnosticBody"></div></details>`;
  document.querySelectorAll('[data-order-group]').forEach(b=>b.addEventListener('click',()=>{ordersView.page=0;ordersView.group=b.dataset.orderGroup;document.getElementById('ordersStatusFilter').value='all';applyOrdersFilters();}));
  ['ordersSearch','ordersZoneFilter','ordersStoreFilter','ordersLateFilter'].forEach(id=>document.getElementById(id).addEventListener(id==='ordersSearch'?'input':'change',()=>{ordersView.page=0;applyOrdersFilters();}));
  document.getElementById('ordersStatusFilter').addEventListener('change',()=>{ordersView.page=0;ordersView.group='all';applyOrdersFilters();});
  ['ordersDateFilter','ordersFrom','ordersTo'].forEach(id=>document.getElementById(id).addEventListener('change',()=>changeOrdersPeriod()));
  document.getElementById('refreshOrders').addEventListener('click',()=>changeOrdersPeriod());
  document.getElementById('ordersSummaryDetails').addEventListener('toggle',e=>{if(e.currentTarget.open)renderOrdersDailySummary();});
  document.getElementById('ordersDiagnosticDetails').addEventListener('toggle',async e=>{
    if(!e.currentTarget.open)return;
    const host=document.getElementById('ordersDiagnosticBody');host.textContent='جارٍ التشخيص…';
    try{const [latest,total]=await Promise.all([supabase.from('orders').select('id,order_number,created_at,status').order('created_at',{ascending:false}).limit(1),supabase.from('orders').select('id',{count:'exact',head:true})]);
      if(!isCurrent())return;
      const newest=latest.data?.[0];host.innerHTML=`<p>عدد الطلبات المرئية لجلسة الإدارة: ${escapeHtml(total.error?.message||String(total.count??'غير معروف'))}</p><p>أحدث طلب: ${escapeHtml(latest.error?.message||(newest?`${newest.order_number??newest.id} — ${newest.created_at}`:'لا توجد سجلات مرئية'))}</p><p>المحمّلة للفترة: ${fmtNumber(ordersPageState.rows.length)}</p><small>قراءة فقط.</small>`;
    }catch(e){if(isCurrent())host.textContent=String(e);}
  });
  applyOrdersFilters();
  // Render orders independently; lookups enhance labels and filters when available.
  const lookupPromise=Promise.all([loadOrderLookups(),fetchLookupTable('hala_zones','id,name')]);
  const readPromise=changeOrdersPeriod();
  const [lookups,zonesResult]=await lookupPromise;
  if(!isCurrent())return;
  ordersPageState.lookups=lookups;ordersPageState.zones=new Map((zonesResult.ok?zonesResult.rows:[]).map(z=>[String(z.id),z]));
  const storeSelect=document.getElementById('ordersStoreFilter'),selected=storeSelect.value;
  storeSelect.innerHTML='<option value="all">كل المتاجر</option>'+[...lookups.stores.values()].sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ar')).map(s=>`<option value="${escapeHtml(String(s.id))}">${escapeHtml(s.name||'متجر')}</option>`).join('');
  if([...storeSelect.options].some(o=>o.value===selected))storeSelect.value=selected;
  if(!lookups.storeLookupOk||!lookups.profileLookupOk||!zonesResult.ok){const msg=document.getElementById('ordersLookupMessage');msg.hidden=false;msg.textContent='تعذر تحميل بعض أسماء المتاجر أو الحسابات أو المناطق؛ تفاصيل الطلبات تبقى متاحة.';}
  applyOrdersFilters();await readPromise;if(!isCurrent())return;
  ordersAutoTimer=setInterval(()=>{if(!isCurrent()){stopOrdersAutoRefresh();return;}if(!ordersView.refreshing && document.getElementById('ordersDateFilter')?.value!=='all')changeOrdersPeriod({automatic:true});},20000);
}


// إدارة هلا طلب — Stores / restaurants
const STORE_REVIEW_OPTIONS = [
  ['pending','قيد المراجعة'], ['approved','مقبول'], ['rejected','مرفوض'], ['suspended','معلّق']
];
let storesPageState = { rows:[], filtered:[], reviews:new Map(), owners:new Map(), controls:new Map(), categories:[], selected:null, section:'restaurants', zone:'all' };
let adminZoneCatalog = [];
function storeZoneLabel(row){const zone=adminZoneCatalog.find(z=>String(z.id)===String(row.zone_id||''));return zone?.name||'غير محدد';}

function storeReviewLabel(value='pending') {
  const s=String(value||'pending').toLowerCase();
  return ({pending:'قيد المراجعة',approved:'مقبول',rejected:'مرفوض',suspended:'معلّق'})[s] || value || 'قيد المراجعة';
}
function storeReviewClass(value='pending') {
  const s=String(value||'pending').toLowerCase();
  return ['approved','rejected','suspended','pending'].includes(s) ? `review-${s}` : 'review-pending';
}
function storeOperationalStatus(row) {
  if (row?.is_active === false || row?.active === false || row?.enabled === false) return 'غير نشط';
  if (row?.is_open === true || row?.open === true) return 'مفتوح';
  if (row?.is_open === false || row?.open === false) return 'مغلق';
  const raw = pick(row,['status','account_status','store_status'],null);
  if (raw !== null && raw !== undefined && raw !== '') return String(raw);
  return 'غير محدد';
}
function storeOperationalClass(row){
  const status=storeOperationalStatus(row);
  if(status==='مفتوح') return 'operational-open';
  if(status==='مغلق' || status==='غير نشط') return 'operational-closed';
  return 'operational-neutral';
}
function ownerForStore(row) { return row?.owner_id ? storesPageState.owners.get(String(row.owner_id)) : null; }
function ownerNameForStore(row) { const o=ownerForStore(row); return pick(o,['full_name','email'], row?.owner_id ? shortId(row.owner_id) : 'غير متوفر'); }
function ownerPhoneForStore(row) { const o=ownerForStore(row); return pick(o,['phone'], 'غير متوفر'); }
function reviewForStore(row) { return storesPageState.reviews.get(String(row.id)) || { review_status:'pending', notes:'', reviewed_at:null }; }
function controlForStore(row) { return storesPageState.controls?.get(String(row.id)) || {store_id:row.id,lifecycle_status:'active',reason:''}; }
function storeLifecycleLabel(row){const v=String(controlForStore(row).lifecycle_status||'active');return ({active:'نشط',paused:'موقوف مؤقتًا',archived:'مؤرشف / مغلق نهائيًا'})[v]||v;}
function storeName(row) { return pick(row,['name','store_name','restaurant_name'],'متجر بدون اسم'); }
function storeCategory(row) {
  return pick(row,['_category_name_ar','category','type','store_type','business_type'],'غير محدد');
}
function storeSection(row) {
  const key=String(row?._category_key||'').trim().toLowerCase();
  if(key==='restaurants'||key==='restaurant') return 'restaurants';
  const values=[
    row?._category_name_ar,row?._category_name_ku,row?._category_name_en,
    row?.business_type,row?.store_type,row?.type,row?.category
  ].map(v=>String(v||'').trim().toLowerCase());
  if(values.some(v=>v==='restaurant'||v==='restaurants'||v==='مطاعم'||v==='المطاعم'||v==='مطعم'||v==='چێشتخانە'||v==='چێشتخانەکان')) return 'restaurants';
  return 'stores';
}
function storeSectionLabel(row){return storeSection(row)==='restaurants'?'مطعم':'متجر';}
function storeAddress(row) { return pick(row,['address','store_address','location_text','delivery_address'],'غير متوفر'); }
function storeDisplayOrder(row) {
  const raw=row?.display_order;
  const n=Number(raw);
  return Number.isInteger(n) && n>0 ? n : null;
}
function sortStoresByDisplayOrder(rows=[]) {
  return [...(rows||[])].sort((a,b)=>{
    const ao=storeDisplayOrder(a), bo=storeDisplayOrder(b);
    if(ao!=null && bo!=null && ao!==bo) return ao-bo;
    if(ao!=null && bo==null) return -1;
    if(ao==null && bo!=null) return 1;
    return String(storeName(a)||'').localeCompare(String(storeName(b)||''),'ar');
  });
}
async function saveStoreDisplayOrder(row) {
  const input=document.getElementById('storeDisplayOrderInput');
  const box=document.getElementById('storeOrderMessage');
  const btn=document.getElementById('saveStoreDisplayOrder');
  if(!input||!box||!btn) return;
  const raw=String(input.value||'').trim();
  const value=raw===''?null:Number(raw);
  if(value!==null && (!Number.isInteger(value)||value<1||value>9999)){
    box.innerHTML='<div class="alert warning">أدخل رقم ترتيب صحيح من 1 إلى 9999، أو اتركه فارغًا لإلغاء الأولوية.</div>';
    return;
  }
  btn.disabled=true; btn.textContent='جارٍ الحفظ...'; box.innerHTML='';
  const {data,error}=await supabase.rpc('admin_set_store_display_order_v60',{p_store_id:row.id,p_display_order:value});
  btn.disabled=false; btn.textContent='حفظ ترتيب الظهور';
  if(error){box.innerHTML=`<div class="alert error">تعذر حفظ ترتيب الظهور: ${escapeHtml(error.message)}. شغّل ملف STAGE_60_FIX_STORE_ORDER_SAVE.sql مرة واحدة.</div>`;return;}
  row.display_order=(data===null||data===undefined)?value:Number(data);
  storesPageState.rows=sortStoresByDisplayOrder(storesPageState.rows);
  await systemAudit('update_store_display_order','store',row.id,{display_order:row.display_order});
  box.innerHTML='<div class="alert success">تم حفظ ترتيب الظهور. الرقم الأصغر يظهر أولًا داخل قسمه في تطبيق العميل.</div>';
  applyStoresFilters();
}

// Independent five-row order: never modifies legacy stores.display_order.
async function saveHomeStoreOrder(row){
  const input=document.getElementById('homeStoreOrderInput');
  const box=document.getElementById('homeStoreOrderMessage');
  const button=document.getElementById('saveHomeStoreOrder');
  if(!input||!box||!button)return;
  const value=Number(input.value);
  if(!Number.isInteger(value)||value<1||value>9999){box.textContent='أدخل ترتيباً من 1 إلى 9999.';return;}
  button.disabled=true;
  const {error}=await supabase.rpc('admin_set_home_store_order_v1',{p_store_id:row.id,p_sort_order:value});
  button.disabled=false;
  if(!error){row._home_store_order=value;input.value=String(value);}
  box.textContent=error?'تعذر حفظ ترتيب المجموعة: '+error.message:'تم حفظ ترتيب المتجر ضمن مجموعته الجديدة.';
}
let storeAdminSystemCategories=[];
function storeCategoryOptionsHtml(row) {
  const current=String(row?.system_category_id||'');
  const options=storeAdminSystemCategories.map(c=>{
    const label=c.name_ar||c.name_ku||c.name_en||c.category_key||'تصنيف';
    return `<option value="${escapeHtml(String(c.id))}" ${String(c.id)===current?'selected':''}>${escapeHtml(label)}</option>`;
  }).join('');
  return `<option value="" ${current?'':'selected'}>— اختر التصنيف الصحيح —</option>${options}`;
}
async function saveStoreSystemCategory(row) {
  const select=document.getElementById('storeSystemCategorySelect');
  const box=document.getElementById('storeCategoryMessage');
  const btn=document.getElementById('saveStoreSystemCategory');
  if(!select||!box||!btn) return;
  const categoryId=String(select.value||'').trim();
  if(!categoryId){box.innerHTML='<div class="alert warning">اختر التصنيف الصحيح أولًا.</div>';return;}
  btn.disabled=true; btn.textContent='جارٍ الحفظ...'; box.innerHTML='';
  const {data,error}=await supabase.rpc('admin_set_store_system_category_v65',{p_store_id:row.id,p_category_id:categoryId});
  btn.disabled=false; btn.textContent='حفظ التصنيف';
  if(error){box.innerHTML=`<div class="alert error">تعذر حفظ التصنيف: ${escapeHtml(error.message)}. شغّل ملف STAGE_65_STORE_CATEGORY_CONTROL.sql مرة واحدة.</div>`;return;}
  const category=storeAdminSystemCategories.find(c=>String(c.id)===categoryId);
  const previousCategoryId=String(row.system_category_id||'');
  row.system_category_id=categoryId;
  if(previousCategoryId!==categoryId){
    const reset=await supabase.rpc('admin_set_home_store_order_v1',{p_store_id:row.id,p_sort_order:0});
    if(reset.error){
      box.innerHTML=`<div class="alert warning">تم تغيير التصنيف، لكن تعذر تصفير ترتيب المجموعة الجديد: ${escapeHtml(reset.error.message)}. افتح مجموعات الصفحة الرئيسية واضبط ترتيب المتجر يدوياً.</div>`;
    }else{row._home_store_order=0;}
  }
  row._category_key=category?.category_key||'';
  row._category_name_ar=category?.name_ar||'';
  row._category_name_ku=category?.name_ku||'';
  row._category_name_en=category?.name_en||'';
  await systemAudit('update_store_system_category','store',row.id,{system_category_id:categoryId,category_key:row._category_key});
  if(!box.innerHTML)box.innerHTML=`<div class="alert success">تم حفظ التصنيف: ${escapeHtml(category?.name_ar||'التصنيف المحدد')}. سيظهر المتجر داخل هذا التصنيف في تطبيق العميل.</div>`;
  applyStoresFilters();
}

async function fetchStoresAdmin() {
  try {
    const [storesR,categoriesR,homeOrdersR]=await Promise.all([
      supabase.from('stores').select('*').limit(5000),
      supabase.from('system_categories').select('id,category_key,name_ar,name_ku,name_en,is_active,display_status,sort_order').order('sort_order',{ascending:true}).limit(5000),
      supabase.from('home_store_group_store_orders').select('store_id,sort_order').limit(5000)
    ]);
    if (storesR.error) return {ok:false,rows:[],error:storesR.error.message};
    if(homeOrdersR.error) console.warn('Home group order read unavailable:',homeOrdersR.error.message);
    const homeOrderMap=new Map((homeOrdersR.data||[]).map(x=>[String(x.store_id),Number(x.sort_order)]));
    storeAdminSystemCategories=(categoriesR.data||[]).filter(c=>c?.is_active!==false);
    const categoryMap=new Map((categoriesR.data||[]).map(c=>[String(c.id),c]));
    const rows=(storesR.data||[]).map(row=>{
      const c=categoryMap.get(String(row.system_category_id||''));
      const enriched={...row,_home_store_order:homeOrderMap.get(String(row.id))??null};
      return c?{...enriched,_category_key:c.category_key||'',_category_name_ar:c.name_ar||'',_category_name_ku:c.name_ku||'',_category_name_en:c.name_en||''}:enriched;
    });
    return {ok:true,rows:sortStoresByDisplayOrder(rows)};
  } catch(e) { return {ok:false,rows:[],error:String(e)}; }
}
async function loadStoreAdminLookups() {
  const [ownersR,reviewsR,controlsR,identityR] = await Promise.all([
    fetchLookupTable('partner_profiles','id,full_name,phone,email,partner_type'),
    fetchLookupTable('admin_store_reviews','*'),
    fetchLookupTable('admin_store_controls','*'),
    safeAdminAccountIdentityV39()
  ]);
  const owners=new Map();
  for(const x of (identityR.ok?identityR.rows:[])) owners.set(String(x.user_id),{id:x.user_id,full_name:x.metadata_full_name||'',phone:x.metadata_phone||x.phone||'',email:x.email||'',partner_type:normalizeAccountRoleV39(x.account_role)==='store_owner'?'business':normalizeAccountRoleV39(x.account_role)});
  for(const p of (ownersR.rows||[])) {
    const current=owners.get(String(p.id))||{};
    owners.set(String(p.id),{...current,...p,full_name:p.full_name||current.full_name||'',phone:p.phone||current.phone||'',email:p.email||current.email||''});
  }
  return {
    owners,
    reviews:new Map((reviewsR.rows||[]).map(r=>[String(r.store_id),r])),
    controls:new Map((controlsR.rows||[]).map(r=>[String(r.store_id),r])),
    reviewTableOk:reviewsR.ok,
    reviewError:reviewsR.error||''
  };
}
function storeSearchText(row) {
  const review=reviewForStore(row), owner=ownerForStore(row)||{};
  return [...Object.values(row||{}),...Object.values(owner),...Object.values(review)]
    .filter(v=>['string','number','boolean'].includes(typeof v)).join(' ').toLowerCase();
}
function renderStoreRows(rows) {
  if (!rows.length) return `<tr><td colspan="6" class="muted-cell">لا توجد متاجر مطابقة للبحث أو الفلتر.</td></tr>`;
  return rows.map(row=>{
    const review=reviewForStore(row);
    return `<tr>
      <td><button class="link-btn store-open primary-entity" data-id="${escapeHtml(row.id)}">${escapeHtml(storeName(row))}</button><small class="table-subline">${escapeHtml(storeCategory(row))}</small></td>
      <td>${escapeHtml(ownerNameForStore(row))}</td>
      <td>${escapeHtml(String(pick(row,['phone'],'—')))}</td>
      <td>${storeDisplayOrder(row)??'—'}</td>
      <td><span class="operational-pill ${storeOperationalClass(row)}">${escapeHtml(storeOperationalStatus(row))}</span></td>
      <td><span class="review-pill ${storeReviewClass(review.review_status)}">${escapeHtml(storeReviewLabel(review.review_status))}</span></td>
      <td><button class="secondary-btn compact store-open" data-id="${escapeHtml(row.id)}">التفاصيل والمراجعة</button></td>
    </tr>`;
  }).join('');
}
function applyStoresFilters() {
  const q=(document.getElementById('storesSearch')?.value||'').trim().toLowerCase();
  const reviewStatus=document.getElementById('storesReviewFilter')?.value||'all';
  let rows=sortStoresByDisplayOrder(storesPageState.rows).filter(r=>storeSection(r)===storesPageState.section);
  if(storesPageState.zone!=='all') rows=rows.filter(r=>String(r.zone_id||'')===storesPageState.zone);
  if(q) rows=rows.filter(r=>storeSearchText(r).includes(q));
  if(reviewStatus!=='all') rows=rows.filter(r=>String(reviewForStore(r).review_status||'pending')===reviewStatus);
  storesPageState.filtered=rows;
  const body=document.getElementById('storesTableBody'); if(body) body.innerHTML=renderStoreRows(rows);
  const count=document.getElementById('storesResultCount'); if(count) count.textContent=`${fmtNumber(rows.length)} ${storesPageState.section==='restaurants'?'مطعم':'متجر'}`;
  document.querySelectorAll('[data-store-section]').forEach(btn=>btn.classList.toggle('active',btn.dataset.storeSection===storesPageState.section));
  const title=document.getElementById('storesSectionTitle'); if(title) title.textContent=storesPageState.section==='restaurants'?'المطاعم':'المتاجر';
  wireStoreRowButtons();
  document.querySelectorAll('[data-store-section]').forEach(btn=>btn.addEventListener('click',()=>{storesPageState.section=btn.dataset.storeSection||'restaurants';applyStoresFilters();}));
  document.querySelectorAll('[data-metric-action="stores"]').forEach(b=>b.addEventListener('click',()=>{const v=b.dataset.metricValue||'all';const sel=document.getElementById('storesReviewFilter');if(v==='rejected_or_suspended'){if(sel)sel.value='rejected';}else if(sel)sel.value=v;applyStoresFilters();document.querySelector('.stores-toolbar')?.scrollIntoView({behavior:'smooth',block:'start'});}));
}
function wireStoreRowButtons() {
  document.querySelectorAll('.store-open').forEach(btn=>btn.addEventListener('click',()=>{
    const row=storesPageState.rows.find(r=>String(r.id)===String(btn.dataset.id)); if(row) openStoreDetails(row);
  }));
}
function storeReviewOptionsHtml(current='pending') {
  return STORE_REVIEW_OPTIONS.map(([v,l])=>`<option value="${v}" ${v===String(current||'pending')?'selected':''}>${l}</option>`).join('');
}
function storeBooleanLabel(value) { return value===true?'نعم':value===false?'لا':'غير محدد'; }

// سجل العمليات يجب ألا يوقف الإجراء الرئيسي إذا تعذر حفظ السجل.
async function systemAudit(action,entityType,entityId,details={}) {
  try {
    const {data:{user}}=await supabase.auth.getUser();
    const payload={
      admin_id:user?.id||null,
      action:String(action||'admin_action'),
      entity_type:String(entityType||'unknown'),
      entity_id:entityId==null?null:String(entityId),
      details:details||{},
      created_at:new Date().toISOString()
    };
    const {error}=await supabase.from('admin_audit_log').insert(payload);
    if(error) console.warn('تعذر حفظ سجل العملية:',error.message);
  } catch (e) {
    console.warn('تعذر حفظ سجل العملية:',e);
  }
}
function storeActiveField(row){ return ['is_active','active','enabled'].find(k=>Object.prototype.hasOwnProperty.call(row||{},k))||null; }
function storeOpenField(row){ return ['is_open','open'].find(k=>Object.prototype.hasOwnProperty.call(row||{},k))||null; }
async function updateStoreOperationalField(row,field,value,actionLabel){
  const box=document.getElementById('storeOperationalMessage');
  if(!field){ if(box) box.innerHTML='<div class="alert warning">هذا المتجر لا يحتوي حقلًا يدعم هذا الإجراء حاليًا.</div>'; return false; }
  const reason=prompt(`سبب ${actionLabel} (اختياري):`,'') ?? '';
  if(!confirm(`${actionLabel} للمتجر "${storeName(row)}"؟`)) return false;
  if(box) box.innerHTML='<div class="alert">جارٍ تنفيذ الإجراء...</div>';
  const {error}=await supabase.from('stores').update({[field]:value}).eq('id',row.id);
  if(error){ if(box) box.innerHTML=`<div class="alert error">تعذر تنفيذ الإجراء: ${escapeHtml(error.message)}</div>`; return false; }
  row[field]=value;
  await systemAudit(actionLabel,'store',row.id,{field,value,reason});
  if(box) box.innerHTML=`<div class="alert success">تم ${escapeHtml(actionLabel)} بنجاح.</div>`;
  applyStoresFilters();
  return true;
}
async function setStoreLifecycle(row,next){
  const box=document.getElementById('storeOperationalMessage');
  const labels={active:'إعادة تفعيل المتجر',paused:'إيقاف المتجر مؤقتًا',archived:'أرشفة / إغلاق المتجر نهائيًا'};
  const label=labels[next]||'تحديث حالة المتجر';
  const reason=prompt(`سبب ${label}${next==='archived'?' (مطلوب)':' (اختياري)'}:`,'') ?? '';
  if(next==='archived' && !reason.trim()){if(box)box.innerHTML='<div class="alert warning">سبب الأرشفة مطلوب.</div>';return false;}
  if(!confirm(`${label} للمتجر "${storeName(row)}"؟`))return false;
  if(box)box.innerHTML='<div class="alert">جارٍ تنفيذ الإجراء...</div>';
  const {data,error}=await supabase.rpc('admin_set_store_lifecycle',{p_store_id:row.id,p_status:next,p_reason:reason});
  if(error){if(box)box.innerHTML=`<div class="alert error">${escapeHtml(error.message)}</div>`;return false;}
  storesPageState.controls.set(String(row.id),data||{store_id:row.id,lifecycle_status:next,reason});

  // اقرأ سجل المتجر من Supabase بعد الإجراء حتى لا تبقى الواجهة على قيمة is_active القديمة.
  const {data:freshStore,error:freshError}=await supabase.from('stores').select('*').eq('id',row.id).maybeSingle();
  if(!freshError && freshStore){
    Object.keys(row).forEach(k=>delete row[k]);
    Object.assign(row,freshStore);
    const idx=storesPageState.rows.findIndex(r=>String(r.id)===String(freshStore.id));
    if(idx>=0) storesPageState.rows[idx]=row;
  } else {
    const activeField=storeActiveField(row);
    if(activeField) row[activeField]=(next==='active');
    const openField=storeOpenField(row);
    if(openField && next!=='active') row[openField]=false;
  }

  await systemAudit(next==='archived'?'archive_store':next==='paused'?'pause_store':'reactivate_store','store',row.id,{reason,status:next});
  if(box)box.innerHTML=`<div class="alert success">تم ${escapeHtml(label)} بنجاح.</div>`;
  applyStoresFilters();
  return true;
}
async function hardDeleteStore(row){
  const box=document.getElementById('storeOperationalMessage');
  const typed=prompt(`اكتب اسم المتجر بالضبط للتأكيد:\n${storeName(row)}`,'') ?? '';
  if(typed.trim()!==String(storeName(row)).trim()){if(box)box.innerHTML='<div class="alert warning">تم إلغاء الحذف: الاسم غير مطابق.</div>';return false;}
  if(!confirm('تأكيد أخير: حذف المتجر نهائيًا؟'))return false;
  const {error}=await supabase.rpc('admin_hard_delete_store_v39',{p_store_id:row.id});
  if(error){if(box)box.innerHTML=`<div class="alert error">${escapeHtml(error.message)}</div>`;return false;}
  await systemAudit('hard_delete_store','store',row.id,{store_name:storeName(row)});
  return true;
}
function wireStoreOperationalActions(row){
  document.querySelectorAll('[data-store-op]').forEach(btn=>btn.addEventListener('click',async()=>{
    const op=btn.dataset.storeOp;
    const activeField=storeActiveField(row), openField=storeOpenField(row);
    let ok=false;
    if(op==='activate') ok=await setStoreLifecycle(row,'active');
    else if(op==='pause') ok=await setStoreLifecycle(row,'paused');
    else if(op==='resume') ok=await setStoreLifecycle(row,'active');
    else if(op==='archive') ok=await setStoreLifecycle(row,'archived');
    else if(op==='restore_archive') ok=await setStoreLifecycle(row,'active');
    else if(op==='hard_delete'){ok=await hardDeleteStore(row);if(ok){document.getElementById('storeModal')?.remove();renderStoresPage();return;}}
    else if(op==='close') ok=await updateStoreOperationalField(row,openField,false,'إغلاق المتجر إداريًا');
    else if(op==='open') ok=await updateStoreOperationalField(row,openField,true,'فتح المتجر إداريًا');
    if(ok){
      document.getElementById('storeModal')?.remove();
      openStoreDetails(row);
      const msg=document.getElementById('storeOperationalMessage');
      if(msg) msg.innerHTML='<div class="alert success">تم تنفيذ الإجراء وتحديث حالة المتجر.</div>';
    }
  }));
}
async function loadAdminStoreCoverageSummary(storeId) {
  const target=document.getElementById('adminStoreCoverageSummary');
  if(!target) return;
  try {
    const {data,error}=await supabase.from('hala_store_delivery_coverage')
      .select('area_id,is_enabled,delivery_fee').eq('store_id',storeId);
    if(error) throw error;
    if(!data?.length){target.textContent='لا توجد إعدادات ظاهرة لهذا المتجر';return;}
    const {data:areas, error:areasError}=await supabase.from('hala_zone_areas').select('id,name');
    if(areasError) throw areasError;
    const names=new Map((areas||[]).map(a=>[String(a.id),String(a.name||'')]));
    target.innerHTML=data.map(c=>{
      const label=names.get(String(c.area_id))||'منطقة غير معروفة';
      const fee=Number(c.delivery_fee);
      const feeLabel=Number.isFinite(fee)?fmtMoney(fee):'غير محددة';
      return `<div>${escapeHtml(label)} — ${c.is_enabled?'مفعّل':'متوقف'} — ${escapeHtml(feeLabel)}</div>`;
    }).join('');
  } catch(e) {
    target.textContent='تعذّر قراءة التغطية من صلاحيات الإدارة الحالية؛ لم يتم تعديل أي إعدادات.';
  }
}

function openStoreDetails(row) {
  storesPageState.selected=row;
  const owner=ownerForStore(row)||{}; const review=reviewForStore(row);
  const overlay=document.createElement('div'); overlay.className='modal-overlay'; overlay.id='storeModal';
  overlay.innerHTML=`<section class="modal-card store-modal-card">
    <div class="modal-head"><div><span class="pill">تفاصيل المتجر</span><h2>${escapeHtml(storeName(row))}</h2><p class="modal-subtitle">معلومات المتجر وحالة المراجعة والإجراء المطلوب من الإدارة.</p></div><button class="icon-btn" id="closeStoreModal">✕</button></div>
    <div class="store-review-banner ${storeReviewClass(review.review_status)}"><span>حالة المراجعة</span><strong>${escapeHtml(storeReviewLabel(review.review_status))}</strong><small>${review.reviewed_at?`آخر مراجعة: ${fmtDate(review.reviewed_at)}`:'لم تُراجع بعد'}</small></div>
    <div class="details-grid admin-store-details">
      ${detailItem('اسم المتجر',storeName(row))}
      ${detailItem('صاحب الحساب',ownerNameForStore(row))}
      ${detailItem('هاتف المتجر',pick(row,['phone'],'غير متوفر'))}
      ${detailItem('هاتف صاحب الحساب',ownerPhoneForStore(row))}
      ${detailItem('البريد',pick(owner,['email'],'غير متوفر'))}
      ${detailItem('الزون الأصلي',storeZoneLabel(row))}
      ${detailItem('مناطق التوصيل وأجورها','<span id="adminStoreCoverageSummary">جاري التحميل…</span>',true)}
      ${detailItem('القسم',storeSectionLabel(row))}${detailItem('التصنيف',storeCategory(row))}
      ${detailItem('ترتيب الظهور',storeDisplayOrder(row)??'غير محدد')}
      ${detailItem('الحالة التشغيلية',`<span class=\"operational-pill ${storeOperationalClass(row)}\">${escapeHtml(storeOperationalStatus(row))}</span>`,true)}
      ${detailItem('مفعّل',storeBooleanLabel(pick(row,['is_active','active','enabled'],null)))}
      ${detailItem('العنوان',storeAddress(row))}
      ${detailItem('الوصف',pick(row,['description','bio','about'],'غير متوفر'))}
    </div>
    <div class="review-editor">
      <div class="panel-head"><div><span>إدارة المناطق</span><h3>الزون الأصلي للمتجر</h3></div></div>
      <p class="panel-note">هذا هو موقع المتجر الإداري، وليس قائمة المناطق التي يوصل إليها. تغيير الزون قد يغيّر تصنيف المتجر المحلي والخارجي عند العملاء.</p>
      <label>الزون الأصلي<select id="storeOriginZoneSelect">${adminZoneCatalog.filter(z=>z.is_active!==false || String(z.id)===String(row.zone_id)).map(z=>`<option value="${escapeHtml(String(z.id))}" ${String(z.id)===String(row.zone_id)?'selected':''}>${escapeHtml(z.name)}</option>`).join('')}</select></label>
      <button type="button" class="primary-btn compact" id="saveStoreOriginZone">حفظ الزون الأصلي</button>
      <div id="storeOriginZoneMessage"></div>
    </div>
    <div class="review-editor">
      <div class="panel-head"><div><span>تطبيق العميل</span><h3>التصنيف الرئيسي للمتجر</h3></div></div>
      <p class="panel-note">هذا الاختيار هو المرجع الأساسي لظهور المتجر في تطبيق العميل. لا يعتمد التطبيق على تخمين اسم النشاط عند فتح التصنيفات.</p>
      <label>التصنيف الصحيح<select id="storeSystemCategorySelect">${storeCategoryOptionsHtml(row)}</select></label>
      <button class="primary-btn compact" id="saveStoreSystemCategory">حفظ التصنيف</button>
      <div id="storeCategoryMessage"></div>
    </div>
    <div class="review-editor">
      <div class="panel-head"><div><span>تطبيق العميل</span><h3>ترتيب ظهور المتجر</h3></div></div>
      <p class="panel-note">الترتيب مستقل داخل القسم الحالي: المطاعم تُرتب مع المطاعم فقط، والمتاجر مع المتاجر فقط. الرقم 1 يظهر أولًا، وبعده 2 ثم 3، وغير المرتب يظهر بعدهم.</p>
      <label>ترتيب الظهور<input id="storeDisplayOrderInput" type="number" min="1" max="9999" step="1" value="${storeDisplayOrder(row)??''}" placeholder="مثال: 1" /></label>
      <button class="primary-btn compact" id="saveStoreDisplayOrder">حفظ ترتيب الظهور</button>
      <div id="storeOrderMessage"></div>
    </div>
    <div class="review-editor">
      <div class="panel-head"><div><span>الصفوف الخمسة الجديدة</span><h3>ترتيب المتجر داخل مجموعته</h3></div></div>
      <p class="panel-note">هذا الترتيب مستقل تماماً عن ترتيب الصفّين في النسخ القديمة.</p>
      <label>الترتيب الجديد<input id="homeStoreOrderInput" type="number" min="1" max="9999" step="1" value="${row._home_store_order??''}" placeholder="مثال: 1" /></label>
      <button class="primary-btn compact" id="saveHomeStoreOrder">حفظ ترتيب المجموعة</button>
      <div id="homeStoreOrderMessage"></div>
    </div>
    <div class="store-operational-actions">
      <div class="panel-head"><div><span>إدارة التشغيل</span><h3>إجراءات المتجر</h3></div></div>
      <p class="panel-note">قرار المراجعة منفصل عن التشغيل. الإيقاف المؤقت قابل للرجوع، والأرشفة تحفظ تاريخ المتجر عند مغادرته المنصة.</p>
      <div class="details-grid compact-details">${detailItem('حالة المتجر الإدارية',storeLifecycleLabel(row))}</div>
      <div class="inline-actions wrap-actions">
        ${review.review_status==='approved' && pick(row,['is_active','active','enabled'],null)===false
          ? '<button type="button" class="primary-btn compact" data-store-op="activate">تفعيل المتجر</button>'
          : controlForStore(row).lifecycle_status==='archived'
            ? '<button type="button" class="primary-btn compact" data-store-op="restore_archive">إعادة فتح المتجر المؤرشف</button>'
            : controlForStore(row).lifecycle_status==='paused'
              ? '<button type="button" class="primary-btn compact" data-store-op="resume">إعادة تفعيل المتجر</button>'
              : '<button type="button" class="danger-btn compact" data-store-op="pause">إيقاف المتجر مؤقتًا</button>'}
        ${controlForStore(row).lifecycle_status==='active' && pick(row,['is_active','active','enabled'],null)!==false
          ? (pick(row,['is_open','open'],null)===false
              ? '<button type="button" class="primary-btn compact" data-store-op="open">فتح المتجر</button>'
              : '<button type="button" class="store-open-state-btn compact" data-store-op="close">● مفتوح</button>')
          : ''}
        ${pick(row,['is_active','active','enabled'],null)!==false && controlForStore(row).lifecycle_status==='active'
          ? '<span class="store-activated-badge">✓ المتجر مفعّل</span>' : ''}
        ${controlForStore(row).lifecycle_status!=='archived'?'<button type="button" class="danger-btn compact danger-outline" data-store-op="archive">أرشفة / إغلاق نهائي</button>':''}
      </div>
      <details class="danger-zone"><summary>منطقة خطرة: حذف نهائي</summary><p>يحذف المتجر نهائيًا من المنصة ويزيل ظهوره لدى العملاء. هذا الإجراء غير قابل للتراجع.</p><button type="button" class="danger-btn compact" data-store-op="hard_delete">حذف المتجر نهائيًا</button></details>
      <div id="storeOperationalMessage"></div>
    </div>
    <div class="review-editor">
      <label>قرار المراجعة<select id="storeReviewStatus">${storeReviewOptionsHtml(review.review_status)}</select></label>
      <label>ملاحظات الإدارة<textarea id="storeReviewNotes" rows="3" placeholder="ملاحظة اختيارية للإدارة...">${escapeHtml(review.notes||'')}</textarea></label>
      <button class="primary-btn compact" id="saveStoreReview">حفظ المراجعة</button>
    </div>
    <div id="storeReviewMessage"></div>
    <details class="raw-details"><summary>البيانات التقنية / بقية حقول المتجر</summary><div class="raw-grid">${Object.entries(row).map(([k,v])=>detailItem(k,typeof v==='object'?JSON.stringify(v):v)).join('')}</div></details>
  </section>`;
  document.body.appendChild(overlay);
  void loadAdminStoreCoverageSummary(row.id);
  const close=()=>overlay.remove(); document.getElementById('closeStoreModal').addEventListener('click',close); overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  document.getElementById('saveStoreOriginZone')?.addEventListener('click',()=>saveStoreOriginZone(row));
  document.getElementById('saveStoreReview').addEventListener('click',()=>saveStoreReview(row));
  document.getElementById('saveStoreSystemCategory')?.addEventListener('click',()=>saveStoreSystemCategory(row));
  document.getElementById('saveStoreDisplayOrder')?.addEventListener('click',()=>saveStoreDisplayOrder(row));
  document.getElementById('saveHomeStoreOrder')?.addEventListener('click',()=>saveHomeStoreOrder(row));
  wireStoreOperationalActions(row);
}
async function saveStoreOriginZone(row) {
  const select=document.getElementById('storeOriginZoneSelect');
  const button=document.getElementById('saveStoreOriginZone');
  const message=document.getElementById('storeOriginZoneMessage');
  const target=select?.value;
  if(!target || !adminZoneCatalog.some(z=>String(z.id)===target)) {
    message.innerHTML='<div class="alert error">اختَر زوناً صحيحاً.</div>';return;
  }
  if(String(row.zone_id||'')===target) {
    message.innerHTML='<div class="alert success">المتجر موجود أصلاً بهذا الزون.</div>';return;
  }
  const targetName=adminZoneCatalog.find(z=>String(z.id)===target)?.name||'';
  // Preview must succeed before changing the store's origin zone.
  button.disabled=true;
  message.textContent='جارٍ فحص مناطق التوصيل المتأثرة...';
  let preview;
  try {
    const {data,error}=await supabase.rpc('hala_admin_preview_store_zone_coverage_v1',{
      p_store_id:row.id,p_target_zone_id:target
    });
    if(error)throw error;
    if(!data || !Array.isArray(data.enabled_areas) || !data.coverage_fingerprint)throw new Error('بيانات المعاينة غير مكتملة');
    preview=data;
  } catch(err) {
    button.disabled=false;
    message.innerHTML=`<div class="alert error">تعذرت معاينة مناطق التوصيل، لذلك لم يتغير الزون: ${escapeHtml(err.message||String(err))}. تأكد من تنفيذ SQL المرحلة 18.</div>`;
    return;
  }
  const enabled=preview.enabled_areas;
  const previewLines=enabled.map(a=>`${a.area_name} (${a.zone_name}) — ${Number(a.delivery_fee||0).toLocaleString('en-US')} د.ع — ${a.will_be_external?'خارجية':'محلية'}`);
  const promptText=`نقل «${storeName(row)}» إلى «${targetName}»؟\n\nمناطق التوصيل المفعّلة ستبقى كما هي بعد النقل:\n${previewLines.length?previewLines.join('\n'):'لا توجد مناطق توصيل مفعّلة'}\n\nهل تؤكد النقل؟`;
  if(!window.confirm(promptText)) {
    button.disabled=false;
    message.innerHTML='<div class="alert">تم إلغاء النقل. لم تتغير أي بيانات.</div>';
    return;
  }
  button.disabled=true;
  message.textContent='جارٍ الحفظ...';
  const {error}=await supabase.rpc('hala_admin_confirm_store_zone_move_v2',{p_store_id:row.id,p_target_zone_id:target,p_expected_origin_zone_id:preview.origin_zone_id,p_expected_coverage_fingerprint:preview.coverage_fingerprint});
  button.disabled=false;
  if(error){message.innerHTML=`<div class="alert error">تعذر تغيير الزون: ${escapeHtml(error.message)}</div>`;return;}
  row.zone_id=target;
  message.innerHTML='<div class="alert success">تم تحديث الزون الأصلي. راجع إعدادات التوصيل الخاصة بالمتجر بعد التغيير.</div>';
  applyStoresFilters();
}
async function saveStoreReview(row) {
  const status=document.getElementById('storeReviewStatus')?.value||'pending';
  const notes=document.getElementById('storeReviewNotes')?.value?.trim()||'';
  const btn=document.getElementById('saveStoreReview'), box=document.getElementById('storeReviewMessage');
  btn.disabled=true; btn.textContent='جارٍ الحفظ...'; box.innerHTML='';
  const { data:{user} } = await supabase.auth.getUser();
  const payload={store_id:row.id,review_status:status,notes,reviewed_by:user?.id||null,reviewed_at:new Date().toISOString()};
  const {data,error}=await supabase.from('admin_store_reviews').upsert(payload,{onConflict:'store_id'}).select().maybeSingle();
  btn.disabled=false; btn.textContent='حفظ المراجعة';
  if(error){box.innerHTML=`<div class="alert error">تعذر حفظ المراجعة: ${escapeHtml(error.message)}. شغّل ملف admin_stage4_rls.sql مرة واحدة.</div>`;return;}
  storesPageState.reviews.set(String(row.id),data||payload); box.innerHTML=`<div class="alert success">تم حفظ مراجعة المتجر بنجاح.${status==='approved'?' يمكنك الآن تفعيل المتجر من قسم إجراءات المتجر.':''}</div>`; applyStoresFilters();
}
async function renderStoresPage() {
  const content=document.getElementById('content');
  content.innerHTML=`<section class="loading-panel"><div class="spinner"></div><h2>جارٍ تحميل المتاجر...</h2><p>يتم قراءة جدول stores ومراجعات الإدارة من Supabase.</p></section>`;
  const [storesR,lookups,zonesR]=await Promise.all([fetchStoresAdmin(),loadStoreAdminLookups(),supabase.from('hala_zones').select('id,name,is_active').order('name')]);
  adminZoneCatalog=zonesR.error?[]:(zonesR.data||[]);
  if(!storesR.ok){content.innerHTML=`<section class="empty-state"><div class="empty-icon">🏪</div><span class="pill">إدارة هلا طلب</span><h2>تعذر قراءة المتاجر</h2><p>${escapeHtml(storesR.error||'خطأ غير معروف')}</p><p>شغّل ملف <b>admin_stage4_rls.sql</b> ثم أعد المحاولة.</p></section>`;return;}
  storesPageState={rows:sortStoresByDisplayOrder(storesR.rows),filtered:[],reviews:lookups.reviews,owners:lookups.owners,controls:lookups.controls||new Map(),categories:storeAdminSystemCategories,selected:null,section:'restaurants'};
  const counts={pending:0,approved:0,rejected:0,suspended:0}; storesR.rows.forEach(r=>{const s=reviewForStore(r).review_status||'pending'; if(counts[s]!==undefined)counts[s]++;});
  const restaurantCount=storesR.rows.filter(r=>storeSection(r)==='restaurants').length;
  const storeCount=storesR.rows.filter(r=>storeSection(r)==='stores').length;
  content.innerHTML=`
    <section class="dashboard-hero"><div><span class="pill">إدارة هلا طلب</span><h2>المطاعم والمتاجر</h2><p>المطاعم منفصلة عن بقية المتاجر، وكل قسم له ترتيب ظهور مستقل داخل تطبيق العميل.</p></div><button id="refreshStores" class="secondary-btn">↻ تحديث</button></section>
    <section class="store-section-tabs system-tabs">
      <button type="button" class="system-tab active" data-store-section="restaurants">🍽️ المطاعم <span>${fmtNumber(restaurantCount)}</span></button>
      <button type="button" class="system-tab" data-store-section="stores">🏪 المتاجر <span>${fmtNumber(storeCount)}</span></button>
    </section>
    <section class="stores-toolbar" style="margin-bottom:12px"><strong>منطقة المتجر الأصلية</strong><select id="storesZoneFilter"><option value="all">جميع المناطق</option>${adminZoneCatalog.map(z=>`<option value="${escapeHtml(String(z.id))}">متاجر ${escapeHtml(reportCanonicalZoneName(z.name))}</option>`).join('')}</select><span class="tag">المتاجر الخارجية تبقى تابعة لمنطقتها الأصلية</span></section>
    <section class="store-summary-grid">
      ${actionMetricCard('إجمالي الحسابات',fmtNumber(storesR.rows.length),'مطاعم ومتاجر','🏪','stores','all')}
      ${actionMetricCard('قيد المراجعة',fmtNumber(counts.pending),'لم يُتخذ قرار إداري بعد','🕒','stores','pending')}
      ${actionMetricCard('مقبولة',fmtNumber(counts.approved),'مراجعات إدارية مكتملة','✅','stores','approved')}
      ${actionMetricCard('مرفوضة / معلقة',fmtNumber(counts.rejected+counts.suspended),'قرارات تحتاج متابعة','⛔','stores','rejected_or_suspended')}
    </section>
    <section class="stores-toolbar">
      <strong id="storesSectionTitle">المطاعم</strong>
      <label class="search-box">🔎<input id="storesSearch" type="search" placeholder="ابحث بالاسم، الهاتف أو صاحب الحساب..." /></label>
      <select id="storesReviewFilter"><option value="all">كل حالات المراجعة</option>${STORE_REVIEW_OPTIONS.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select>
      <span id="storesResultCount" class="tag">${fmtNumber(restaurantCount)} مطعم</span>
    </section>
    <article class="panel stores-panel"><div class="table-wrap"><table class="data-table stores-table"><thead><tr><th>الاسم</th><th>صاحب الحساب</th><th>الهاتف</th><th>ترتيب الظهور</th><th>التشغيل</th><th>المراجعة</th><th></th></tr></thead><tbody id="storesTableBody"></tbody></table></div></article>`;
  document.getElementById('refreshStores')?.addEventListener('click',renderStoresPage);
  document.getElementById('storesSearch')?.addEventListener('input',applyStoresFilters);
  document.getElementById('storesReviewFilter')?.addEventListener('change',applyStoresFilters);
  document.getElementById('storesZoneFilter')?.addEventListener('change',e=>{storesPageState.zone=e.target.value;applyStoresFilters();});
  document.querySelectorAll('[data-store-section]').forEach(btn=>btn.addEventListener('click',()=>{storesPageState.section=btn.dataset.storeSection||'restaurants';applyStoresFilters();}));
  applyStoresFilters();
  consumePendingAdminTarget('stores');
}


// R40: independent quick access using an admin-only RPC.
// Never changes approval, lifecycle, hours, shifts, zones or always_open.
let quickStoreFilters={zone:'بخديدا',search:''};
const quickStorePending=new Set();
async function renderQuickStoreStatus(message='',messageType='success') {
  const isCurrent=beginAdminPageRead('storeStatus');
  const content=document.getElementById('content');
  content.innerHTML='<section class="loading-panel"><div class="spinner"></div><h2>جارٍ تحميل حالات المتاجر...</h2></section>';
  const [storesR,reviewsR,controlsR,zonesR]=await Promise.all([
    fetchStoresAdmin(),fetchLookupTable('admin_store_reviews','store_id,review_status'),
    fetchLookupTable('admin_store_controls','store_id,lifecycle_status'),fetchLookupTable('hala_zones','id,name')
  ]);
  if(!isCurrent())return;
  const failed=[storesR,reviewsR,controlsR,zonesR].find(r=>!r.ok);
  if(failed){
    content.innerHTML=`<section class="panel"><h2>تعذر تحميل حالات المتاجر</h2><p>${escapeHtml(failed.error||'تعذر القراءة')}</p><button id="quickStoreRetry" class="secondary-btn">إعادة المحاولة</button></section>`;
    document.getElementById('quickStoreRetry').onclick=()=>renderQuickStoreStatus();return;
  }
  const reviews=new Map(reviewsR.rows.map(r=>[String(r.store_id),r.review_status]));
  const controls=new Map(controlsR.rows.map(r=>[String(r.store_id),r.lifecycle_status]));
  const zones=[...zonesR.rows].sort((a,b)=>{const rank=z=>({'بخديدا':0,'برطلة':1})[reportCanonicalZoneName(z.name)]??2;return rank(a)-rank(b)||String(a.name).localeCompare(String(b.name),'ar');});
  const zoneNames=new Map(zones.map(z=>[String(z.id),reportCanonicalZoneName(z.name)]));
  // Preserve the existing independent display order of restaurants and other stores.
  const ordered=sortStoresByDisplayOrder(storesR.rows);
  const rows=[...ordered.filter(r=>storeSection(r)==='restaurants'),...ordered.filter(r=>storeSection(r)!=='restaurants')];
  const regionFor=row=>zoneNames.get(String(row.zone_id))||'غير محددة';
  // Do not hide stores with a different or missing origin zone.
  const regionTabs=[...new Set(['بخديدا','برطلة',...rows.map(regionFor)])];
  function blocked(row){
    if(reviews.get(String(row.id))!=='approved'||row.is_active!==true||(controls.get(String(row.id))??'active')!=='active')return 'غير متاح إدارياً';
    if(row.always_open===true)return 'مضبوط على 24 ساعة';
    if(typeof row.is_open!=='boolean')return 'الحالة غير معروفة';
    return '';
  }
  if(!regionTabs.includes(quickStoreFilters.zone))quickStoreFilters.zone=regionTabs[0];
  content.innerHTML=`<section class="panel quick-status-panel" dir="rtl">
    <header class="quick-status-head"><h2>فتح وإغلاق المتاجر</h2><button type="button" id="quickStoreRefresh" class="quick-status-refresh" aria-label="تحديث حالات المتاجر" title="تحديث">↻</button></header>
    <nav id="quickStoreRegions" class="quick-status-regions" aria-label="منطقة المتجر">${regionTabs.map(name=>`<button type="button" class="quick-status-region" data-quick-region="${escapeHtml(name)}" aria-pressed="false">${escapeHtml(name)}</button>`).join('')}</nav>
    <label class="quick-status-search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4" stroke-linecap="round"/></svg><input id="quickStoreSearch" type="search" aria-label="البحث باسم المطعم أو المتجر" placeholder="البحث عن مطعم أو متجر..." value="${escapeHtml(quickStoreFilters.search)}" /></label>
    <div id="quickStoreCount" class="quick-status-count" aria-live="polite"></div>
    <div id="quickStoreMessage" role="status" aria-live="polite"></div>
    <div id="quickStoreBody" class="quick-status-list"></div>
    <p class="quick-status-note">المفتاح يوضح الفتح والإغلاق اليدوي فقط؛ يبقى جدول الدوام نافذاً. المتاجر المضبوطة على 24 ساعة لا تتغير من هنا.</p>
  </section>`;
  const msg=document.getElementById('quickStoreMessage');
  function showMessage(text,type='success'){msg.className=text?'alert '+type:'';msg.textContent=text;}
  showMessage(message,messageType);
  const search=document.getElementById('quickStoreSearch');
  function draw(){
    if(!isCurrent())return;
    const q=quickStoreFilters.search.trim().toLowerCase();
    const visible=rows.filter(r=>regionFor(r)===quickStoreFilters.zone&&(!q||storeName(r).toLowerCase().includes(q)));
    document.querySelectorAll('#quickStoreRegions [data-quick-region]').forEach(btn=>{
      const active=btn.dataset.quickRegion===quickStoreFilters.zone;
      btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));
    });
    const eligible=visible.filter(r=>!blocked(r));
    document.getElementById('quickStoreCount').textContent=`${fmtNumber(visible.length)} متجر • مفتوح يدوياً ${fmtNumber(eligible.filter(r=>r.is_open).length)} • مغلق يدوياً ${fmtNumber(eligible.filter(r=>!r.is_open).length)}`;
    const body=document.getElementById('quickStoreBody');
    body.innerHTML=visible.map(r=>{
      const why=blocked(r),open=r.is_open===true,id=String(r.id),pending=quickStorePending.has(id),name=storeName(r);
      const state=why?'neutral':open?'open':'closed';
      const label=why||(pending?'جارٍ الحفظ…':open?'مفتوح يدوياً':'مغلق يدوياً');
      return `<div class="quick-status-row"><div class="quick-status-info"><strong>${escapeHtml(name)}</strong><span class="quick-status-state ${state}"><i aria-hidden="true"></i>${escapeHtml(label)}</span></div>${why?'<span class="quick-status-unavailable" aria-label="التغيير غير متاح">—</span>':`<button type="button" class="quick-status-switch ${state}" role="switch" aria-checked="${open}" aria-label="${escapeHtml('الفتح اليدوي: '+name)}" title="${escapeHtml((open?'إغلاق ':'فتح ')+name)}" data-quick-store="${escapeHtml(id)}" ${pending?'disabled aria-busy="true"':''}><span aria-hidden="true"></span></button>`}</div>`;
    }).join('')||'<p class="quick-status-empty">لا توجد متاجر مطابقة.</p>';
    body.querySelectorAll('[data-quick-store]').forEach(btn=>btn.onclick=()=>changeStatus(btn.dataset.quickStore));
  }
  async function changeStatus(id){
    const row=rows.find(r=>String(r.id)===id);
    if(!isCurrent()||!row||blocked(row)||quickStorePending.has(id))return;
    const next=!row.is_open;
    if(!confirm(`${next?'فتح':'إغلاق'} ${storeName(row)}؟`))return;
    quickStorePending.add(id);draw();showMessage('');
    let text='',type='success';
    try {
      // Admin-only RPC checks permissions, lifecycle and expected status on the server.
      const {data:sessionData,error:sessionError}=await supabase.auth.getSession();
      if(sessionError||await checkAdminAccess(sessionData?.session?.user,sessionData?.session?.access_token)!=='allowed')throw new Error('تعذر التحقق من صلاحية الإدارة.');
      if(!isCurrent())return;
      const {data,error}=await supabase.rpc('hala_admin_set_store_open_r40',{
        p_store_id:id,p_is_open:next,p_expected_is_open:row.is_open
      });
      if(error){
        const messages={
          ADMIN_REQUIRED:'لا تملك صلاحية الإدارة.',
          STORE_NOT_FOUND:'المتجر غير موجود.',
          STORE_NOT_OPERATIONAL:'المتجر غير متاح إدارياً.',
          STORE_ALWAYS_OPEN:'المتجر مضبوط على 24 ساعة.',
          STORE_STATUS_CHANGED:'تغيرت الحالة من جهاز آخر؛ حدّث القائمة وحاول مجدداً.',
          STORE_STATUS_NOT_CONFIRMED:'لم تؤكد قاعدة البيانات تغيير الحالة.',
          INVALID_STORE_STATUS_REQUEST:'طلب تغيير الحالة غير صالح.'
        };
        if(['PGRST202','42883'].includes(error.code))throw new Error('دالة الحفظ الجديدة غير متوفرة؛ تحقق من تنفيذ SQL الخاص بالإدارة R40.');
        throw new Error(messages[error.message]||error.message||'تعذر حفظ الحالة.');
      }
      if(!data||String(data.id)!==id||data.is_open!==next)throw new Error('لم تؤكد قاعدة البيانات تغيير الحالة.');
      await systemAudit(next?'فتح المتجر إداريًا':'إغلاق المتجر إداريًا','store',id,{field:'is_open',value:next,source:'quick_store_status'});
      text=`تم ${next?'فتح':'إغلاق'} ${storeName(row)} يدوياً.`;
    }catch(e){text='تعذر تأكيد التغيير: '+(e?.message||String(e));type='error';}
    finally{quickStorePending.delete(id);if(isCurrent())void renderQuickStoreStatus(text,type);}
  }
  document.getElementById('quickStoreRefresh').onclick=()=>renderQuickStoreStatus();
  search.oninput=()=>{quickStoreFilters.search=search.value;draw();};
  document.querySelectorAll('#quickStoreRegions [data-quick-region]').forEach(btn=>btn.onclick=()=>{quickStoreFilters.zone=btn.dataset.quickRegion;draw();});
  draw();
}

// إدارة هلا طلب — Drivers / documents / administrative review
const DRIVER_REVIEW_OPTIONS=[['pending','قيد المراجعة'],['approved','مقبول'],['rejected','مرفوض'],['suspended','معلّق']];
let driversPageState={rows:[],filtered:[],reviews:new Map(),profiles:new Map(),controls:new Map(),documents:[],orders:[],assignments:new Map(),stores:new Map()};

async function fetchAdminRows(table, orderField='created_at') {
  if(table==='orders')return readAllLiveOrders();
  try {
    let r=await supabase.from(table).select('*').order(orderField,{ascending:false});
    if(r.error && /column|does not exist/i.test(r.error.message||'')) r=await supabase.from(table).select('*');
    if(r.error) return {ok:false,rows:[],error:r.error.message};
    return {ok:true,rows:r.data||[]};
  } catch(e){return {ok:false,rows:[],error:String(e)}}
}
function driverReviewFor(id){return driversPageState.reviews.get(String(id))||{driver_id:id,review_status:'pending',notes:'',reviewed_at:null};}
function driverReviewLabel(v){return Object.fromEntries(DRIVER_REVIEW_OPTIONS)[String(v||'pending')]||String(v||'pending');}
function driverReviewClass(v){return `review-${['approved','rejected','suspended'].includes(String(v))?v:'pending'}`;}
function driverReviewOptionsHtml(current){return DRIVER_REVIEW_OPTIONS.map(([v,l])=>`<option value="${v}" ${v===String(current||'pending')?'selected':''}>${l}</option>`).join('');}
function profileForDriver(id){return driversPageState.profiles.get(String(id))||{};}
function driverName(row){const p=profileForDriver(row.id);return pick(p,['full_name','name','display_name'],row.email||'سائق');}
function driverPhone(row){const p=profileForDriver(row.id);return pick(p,['phone','mobile'],'غير متوفر');}
function driverEmail(row){const p=profileForDriver(row.id);return pick(p,['email'],row.email||'غير متوفر');}
function docsForDriver(id){return driversPageState.documents.filter(d=>String(d.driver_id)===String(id));}
function driverAssignmentFor(id){return driversPageState.assignments.get(String(id))||{driver_id:id,driver_type:'store',store_id:null,is_active:true};}
function driverTypeLabel(v){return String(v)==='hala'?'سائق هلا طلب':'تابع لمتجر';}
function driverStoreName(id){if(!id)return 'غير معيّن';return pick(driversPageState.stores.get(String(id))||{},['name'],'متجر غير معروف');}
function driverStoreOptionsHtml(current){const rows=[...driversPageState.stores.values()].sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ar'));return `<option value="">اختر المتجر...</option>`+rows.map(x=>`<option value="${escapeHtml(String(x.id))}" ${String(x.id)===String(current||'')?'selected':''}>${escapeHtml(pick(x,['name'],'متجر'))}</option>`).join('');}
function documentStatusLabel(v){const m={pending:'قيد المراجعة',approved:'مقبول',rejected:'مرفوض'};return m[String(v||'pending')]||String(v||'pending');}
function buildDriverRows(orders,profiles,reviews,documents,archivedStats=[]){
  const map=new Map();
  for(const o of orders||[]){if(!o.driver_id) continue; const k=String(o.driver_id); const cur=map.get(k)||{id:o.driver_id,deliveries:0,last_order_at:null,last_order_number:null}; cur.deliveries++; const dt=pick(o,['created_at','accepted_at','ready_at','delivered_at'],null); if(dt && (!cur.last_order_at || new Date(dt)>new Date(cur.last_order_at))){cur.last_order_at=dt;cur.last_order_number=pick(o,['order_number'],'—');} map.set(k,cur);}
  for(const a of archivedStats||[]){if(!a.driver_id)continue;const k=String(a.driver_id);const cur=map.get(k)||{id:a.driver_id,deliveries:0,last_order_at:null,last_order_number:null};cur.deliveries+=Number(a.order_count||0);if(a.last_order_at&&(!cur.last_order_at||new Date(a.last_order_at)>new Date(cur.last_order_at))){cur.last_order_at=a.last_order_at;cur.last_order_number=null;}map.set(k,cur);}
  for(const p of profiles||[]){const type=String(p.partner_type||'').toLowerCase(); if(type==='driver' || map.has(String(p.id))) {const k=String(p.id);if(!map.has(k))map.set(k,{id:p.id,deliveries:0,last_order_at:null,last_order_number:null});}}
  for(const r of reviews||[]){const k=String(r.driver_id);if(k && !map.has(k))map.set(k,{id:r.driver_id,deliveries:0,last_order_at:null,last_order_number:null});}
  for(const d of documents||[]){const k=String(d.driver_id);if(k && !map.has(k))map.set(k,{id:d.driver_id,deliveries:0,last_order_at:null,last_order_number:null});}
  return [...map.values()];
}
async function loadDriversAdminData(){
  const [ordersR,profilesR,reviewsR,docsR,controlsR,assignmentsR,storesR,identityR,archiveR]=await Promise.all([
    fetchAdminRows('orders'),fetchAdminRows('partner_profiles'),fetchAdminRows('admin_driver_reviews','reviewed_at'),fetchAdminRows('admin_driver_documents','created_at'),fetchAdminRows('admin_user_controls','updated_at'),fetchAdminRows('driver_delivery_scope','updated_at'),fetchAdminRows('stores','created_at'),safeAdminAccountIdentityV39(true),supabase.rpc('ht_admin_archived_driver_stats_v1')
  ]);
  if(!ordersR.ok) return {ok:false,error:ordersR.error};
  if(archiveR.error) return {ok:false,error:'تعذر قراءة إحصائيات السائقين المؤرشفة: '+archiveR.error.message};
  const profileMap=new Map();
  for(const x of (identityR.ok?identityR.rows:[])) {
    if(normalizeAccountRoleV39(x.account_role)!=='driver') continue;
    profileMap.set(String(x.user_id),{id:x.user_id,full_name:x.metadata_full_name||'',phone:x.metadata_phone||x.phone||'',email:x.email||'',partner_type:'driver'});
  }
  for(const p of (profilesR.ok?profilesR.rows:[])) {
    const current=profileMap.get(String(p.id))||{};
    profileMap.set(String(p.id),{...current,...p,full_name:p.full_name||current.full_name||'',phone:p.phone||current.phone||'',email:p.email||current.email||'',partner_type:String(p.partner_type||p.role||current.partner_type||'').toLowerCase()});
  }
  const profiles=[...profileMap.values()]; const reviews=reviewsR.ok?reviewsR.rows:[]; const docs=docsR.ok?docsR.rows:[];
  return {ok:true,orders:ordersR.rows,profiles,reviews,controls:controlsR.ok?controlsR.rows:[],documents:docs,assignments:assignmentsR.ok?assignmentsR.rows:[],stores:storesR.ok?storesR.rows:[],rows:buildDriverRows(ordersR.rows,profiles,reviews,docs,archiveR.data||[])};
}
function renderDriverRows(rows){
  if(!rows.length)return `<tr><td colspan="8" class="muted-cell">لا يوجد سائقون مطابقون.</td></tr>`;
  return rows.map(r=>{const review=driverReviewFor(r.id);const control=driverControlFor(r.id);const docs=docsForDriver(r.id);const a=driverAssignmentFor(r.id);return `<tr>
    <td><b class="primary-entity">${escapeHtml(driverName(r))}</b><small class="table-subline">${escapeHtml(driverPhone(r))}</small></td>
    <td><b>${escapeHtml(driverTypeLabel(a.driver_type))}</b><small class="table-subline">${escapeHtml(a.driver_type==='hala'?'حسب الربط في إدارة سائقي هلا طلب':driverStoreName(a.store_id))}</small></td>
    <td>${fmtNumber(r.deliveries)}</td>
    <td>${fmtNumber(docs.length)}</td>
    <td>${r.last_order_at?fmtDate(r.last_order_at):'—'}</td>
    <td><span class="review-pill ${driverAccessClass(control.access_status)}">${escapeHtml(driverAccessLabel(control.access_status))}</span></td>
    <td><span class="review-pill ${driverReviewClass(review.review_status)}">${escapeHtml(driverReviewLabel(review.review_status))}</span></td>
    <td><button class="secondary-btn compact driver-details-btn" data-driver-id="${escapeHtml(String(r.id))}">التفاصيل والمراجعة</button></td>
  </tr>`}).join('');
}
function applyDriversFilters(){
  const q=(document.getElementById('driversSearch')?.value||'').trim().toLowerCase();
  const f=document.getElementById('driversReviewFilter')?.value||'all';
  const a=document.getElementById('driversAccessFilter')?.value||'all';
  driversPageState.filtered=driversPageState.rows.filter(r=>{const review=driverReviewFor(r.id);const control=driverControlFor(r.id);const hay=[driverName(r),driverPhone(r),driverEmail(r),r.id].join(' ').toLowerCase();return (!q||hay.includes(q))&&(f==='all'||review.review_status===f)&&(a==='all'||String(control.access_status||'active')===a);});
  const body=document.getElementById('driversTableBody');if(body)body.innerHTML=renderDriverRows(driversPageState.filtered);const c=document.getElementById('driversResultCount');if(c)c.textContent=`${fmtNumber(driversPageState.filtered.length)} سائق`;wireDriverRowButtons();
}
function wireDriverRowButtons(){document.querySelectorAll('.driver-details-btn').forEach(b=>b.addEventListener('click',()=>{const row=driversPageState.rows.find(r=>String(r.id)===String(b.dataset.driverId));if(row)openDriverDetails(row);}));}
function renderDriverDocs(id){const docs=docsForDriver(id);if(!docs.length)return `<div class="driver-doc-empty">لا توجد مستندات مسجلة لهذا السائق حاليًا.</div>`;return `<div class="driver-doc-list">${docs.map(d=>`<div class="driver-doc-row"><div><strong>${escapeHtml(pick(d,['document_type'],'مستند'))}</strong><span>${escapeHtml(pick(d,['document_number'],'بدون رقم'))}</span></div><div><span class="review-pill ${driverReviewClass(d.review_status==='approved'?'approved':d.review_status==='rejected'?'rejected':'pending')}">${escapeHtml(documentStatusLabel(d.review_status))}</span>${d.file_url?`<a class="link-btn" href="${escapeHtml(d.file_url)}" target="_blank" rel="noopener">فتح المستند</a>`:''}</div></div>`).join('')}</div>`;}
function driverControlFor(id){return driversPageState.controls.get(String(id))||{user_id:id,access_status:'active',notes:''};}
function driverAccessLabel(v='active'){return ({active:'نشط',monitor:'تحت المتابعة',suspended:'موقوف مؤقتًا',blocked:'موقوف نهائيًا'})[String(v||'active')]||String(v||'نشط');}
function driverAccessClass(v='active'){const x=String(v||'active');return x==='active'?'review-approved':x==='blocked'?'review-rejected':x==='suspended'?'review-rejected':'review-pending';}
async function setDriverOperationalStatus(row,next){
  const box=document.getElementById('driverOperationalMessage');
  const labels={suspended:'إيقاف السائق مؤقتًا',blocked:'إيقاف السائق نهائيًا',active:'إعادة تفعيل السائق'};
  const label=labels[next]||'تحديث حالة السائق';
  const permanent=next==='blocked';
  const reason=prompt(`سبب ${label}${permanent?' (مطلوب)':' (اختياري)'}:`,'') ?? '';
  if(permanent && !reason.trim()){if(box)box.innerHTML='<div class="alert warning">سبب الإيقاف النهائي مطلوب.</div>';return false;}
  if(permanent && !confirm(`تحذير: سيتم إيقاف السائق "${driverName(row)}" نهائيًا. هل تريد المتابعة؟`))return false;
  if(!permanent && !confirm(`${label} للسائق "${driverName(row)}"؟`))return false;
  if(box)box.innerHTML='<div class="alert">جارٍ تنفيذ الإجراء...</div>';
  const {data,error}=await supabase.rpc('admin_set_driver_access',{p_driver_id:row.id,p_status:next,p_reason:reason});
  if(error){if(box)box.innerHTML=`<div class="alert error">تعذر تحديث حالة السائق: ${escapeHtml(error.message)}</div>`;return false;}
  driversPageState.controls.set(String(row.id),data||{user_id:row.id,access_status:next,notes:reason,updated_at:new Date().toISOString()});
  await systemAudit(next==='blocked'?'block_driver':next==='suspended'?'suspend_driver':'reactivate_driver','driver',row.id,{reason});
  if(box)box.innerHTML=`<div class="alert success">تم ${escapeHtml(label)} بنجاح.</div>`;
  return true;
}
async function saveDriverAssignment(row){
  if(driverAssignmentFor(row.id).driver_type==='hala'){alert('إدارة سائقي هلا طلب من القسم الموحد فقط.');return;}

  const box=document.getElementById('driverAssignmentMessage'),btn=document.getElementById('saveDriverAssignment');
  const driverType=document.getElementById('driverDeliveryType')?.value||'store';
  const storeId=document.getElementById('driverAssignedStore')?.value||'';
  if(driverType==='store'&&!storeId){if(box)box.innerHTML='<div class="alert warning">اختر متجرًا للسائق قبل الحفظ.</div>';return;}
  if(btn){btn.disabled=true;btn.textContent='جارٍ الحفظ...';}
  const {data,error}=await supabase.rpc('admin_set_driver_delivery_scope',{p_driver_id:row.id,p_driver_type:driverType,p_store_id:driverType==='store'?storeId:null});
  if(btn){btn.disabled=false;btn.textContent='حفظ ربط السائق';}
  if(error){if(box)box.innerHTML=`<div class="alert error">تعذر حفظ ربط السائق: ${escapeHtml(error.message)}. شغّل ملف admin_stage22_driver_store_assignment.sql مرة واحدة.</div>`;return;}
  const saved=(Array.isArray(data)?data[0]:data)||{driver_id:row.id,driver_type:driverType,store_id:driverType==='store'?storeId:null,is_active:true};
  driversPageState.assignments.set(String(row.id),saved);
  if(box)box.innerHTML=`<div class="alert success">تم الحفظ: ${escapeHtml(driverTypeLabel(driverType))}${driverType==='store'?` — ${escapeHtml(driverStoreName(storeId))}`:''}.</div>`;
  applyDriversFilters();
}
function wireDriverAssignmentType(){const type=document.getElementById('driverDeliveryType'),wrap=document.getElementById('driverStoreSelectWrap');if(!type||!wrap)return;const sync=()=>{wrap.hidden=type.value!=='store';};type.addEventListener('change',sync);sync();}
function openDriverDetails(row){
  const p=profileForDriver(row.id),review=driverReviewFor(row.id),docs=docsForDriver(row.id),control=driverControlFor(row.id); const overlay=document.createElement('div');overlay.className='modal-overlay';overlay.id='driverModal';
  overlay.innerHTML=`<section class="modal-card driver-modal-card"><div class="modal-head"><div><span class="pill">تفاصيل السائق</span><h2>${escapeHtml(driverName(row))}</h2><p class="modal-subtitle">معلومات السائق، نشاطه، مستنداته وحالة المراجعة في مكان واحد.</p></div><button class="icon-btn" id="closeDriverModal">✕</button></div>
    <div class="store-review-banner ${driverReviewClass(review.review_status)}"><span>حالة المراجعة</span><strong>${escapeHtml(driverReviewLabel(review.review_status))}</strong><small>${review.reviewed_at?`آخر مراجعة: ${fmtDate(review.reviewed_at)}`:'لم تُراجع بعد'}</small></div>
    <div class="details-grid admin-driver-details">${detailItem('اسم السائق',driverName(row))}${detailItem('الهاتف',driverPhone(row))}${detailItem('البريد',driverEmail(row))}${detailItem('طلبات ظهر بها',fmtNumber(row.deliveries))}${detailItem('آخر نشاط',row.last_order_at?fmtDate(row.last_order_at):'غير متوفر')}${detailItem('نوع الحساب',pick(p,['partner_type'],'غير محدد'))}${detailItem('عدد المستندات',fmtNumber(docs.length))}</div>
    <section class="driver-doc-section"><div class="panel-head"><div><span>توزيع التوصيل</span><h3>ربط السائق بالمتجر</h3></div><span class="tag">${escapeHtml(driverTypeLabel(driverAssignmentFor(row.id).driver_type))}</span></div><p class="panel-note">يمكن ربط أكثر من سائق بنفس المتجر. السائق التابع لمتجر لن يرى أو يستلم طلبات متجر آخر.</p><div class="review-editor driver-review-editor"><label>نوع السائق<select id="driverDeliveryType"><option value="store" ${driverAssignmentFor(row.id).driver_type!=='hala'?'selected':''}>تابع لمتجر</option></select></label><label id="driverStoreSelectWrap">المتجر المرتبط<select id="driverAssignedStore">${driverStoreOptionsHtml(driverAssignmentFor(row.id).store_id)}</select></label><button class="primary-btn compact" id="saveDriverAssignment">حفظ ربط السائق</button></div><div id="driverAssignmentMessage"></div></section>
    <section class="driver-doc-section"><div class="panel-head"><div><span>الوثائق</span><h3>مستندات السائق</h3></div><span class="tag">${fmtNumber(docs.length)} مستند</span></div>${renderDriverDocs(row.id)}</section>
    <div class="store-operational-actions"><div class="panel-head"><div><span>إدارة التشغيل</span><h3>حالة حساب السائق</h3></div><span class="tag">${control.access_status==='blocked'?'موقوف نهائيًا':control.access_status==='suspended'?'موقوف مؤقتًا':'نشط'}</span></div><p class="panel-note">الإيقاف المؤقت أو النهائي قابل للإرجاع من الإدارة. الحذف النهائي أدناه يزيل حساب السائق من المنصة ولا يمكن التراجع عنه.</p><div class="inline-actions wrap-actions">${control.access_status==='blocked'?'<button type="button" class="primary-btn compact" id="reactivateDriver">إعادة فتح الحساب</button>':control.access_status==='suspended'?'<button type="button" class="primary-btn compact" id="reactivateDriver">إعادة تفعيل السائق</button><button type="button" class="danger-btn compact danger-outline" id="blockDriver">إيقاف نهائي</button>':'<button type="button" class="danger-btn compact" id="suspendDriver">إيقاف السائق مؤقتًا</button><button type="button" class="danger-btn compact danger-outline" id="blockDriver">إيقاف نهائي</button>'}</div><details class="danger-zone"><summary>منطقة خطرة: حذف نهائي</summary><p>يحذف حساب السائق نهائيًا من المنصة. الطلبات التاريخية تبقى بدون ربط بالسائق عندما تسمح علاقات قاعدة البيانات بذلك.</p><button type="button" class="danger-btn compact" id="hardDeleteDriver">حذف السائق نهائيًا</button></details><div id="driverOperationalMessage"></div></div>
    <div class="review-editor driver-review-editor"><label>قرار المراجعة<select id="driverReviewStatus">${driverReviewOptionsHtml(review.review_status)}</select></label><label>ملاحظات الإدارة<textarea id="driverReviewNotes" rows="3" placeholder="ملاحظة اختيارية للإدارة...">${escapeHtml(review.notes||'')}</textarea></label><button class="primary-btn compact" id="saveDriverReview">حفظ المراجعة</button></div><div id="driverReviewMessage"></div>
    <details class="raw-details"><summary>بيانات الملف التقنية</summary><div class="raw-grid">${Object.entries(p).map(([k,v])=>detailItem(k,typeof v==='object'?JSON.stringify(v):v)).join('')||'<div class="muted-cell">لا توجد بيانات إضافية.</div>'}</div></details>
  </section>`;
  document.body.appendChild(overlay);
  if(driverAssignmentFor(row.id).driver_type==='hala'){
    const assignment=overlay.querySelector('#saveDriverAssignment')?.closest('.driver-doc-section');
    if(assignment)assignment.innerHTML='<h3>سائق هلا طلب</h3><p>تعديل المناطق والربط من قسم إدارة سائقي هلا طلب والمتاجر فقط.</p>';
    overlay.querySelector('#hardDeleteDriver')?.closest('details')?.remove();
  }
  const close=()=>overlay.remove();document.getElementById('closeDriverModal').addEventListener('click',close);overlay.addEventListener('click',e=>{if(e.target===overlay)close();});document.getElementById('saveDriverReview').addEventListener('click',()=>saveDriverReview(row));document.getElementById('saveDriverAssignment')?.addEventListener('click',()=>saveDriverAssignment(row));wireDriverAssignmentType();
  document.getElementById('suspendDriver')?.addEventListener('click',async()=>{if(await setDriverOperationalStatus(row,'suspended')){overlay.remove();openDriverDetails(row);}});
  document.getElementById('blockDriver')?.addEventListener('click',async()=>{if(await setDriverOperationalStatus(row,'blocked')){overlay.remove();openDriverDetails(row);}});
  document.getElementById('reactivateDriver')?.addEventListener('click',async()=>{if(await setDriverOperationalStatus(row,'active')){overlay.remove();openDriverDetails(row);}});
  document.getElementById('hardDeleteDriver')?.addEventListener('click',async()=>{if(await hardDeleteDriver(row)){overlay.remove();await renderDriversPage();}});
}
async function hardDeleteDriver(row){
  const box=document.getElementById('driverOperationalMessage');
  const expected=String(driverName(row)).trim();
  const typed=prompt(`اكتب اسم السائق بالضبط للتأكيد:
${expected}`,'') ?? '';
  if(typed.trim()!==expected){if(box)box.innerHTML='<div class="alert warning">تم إلغاء الحذف: الاسم غير مطابق.</div>';return false;}
  if(!confirm('تأكيد أخير: حذف حساب السائق نهائيًا؟ هذا الإجراء غير قابل للتراجع.'))return false;
  if(box)box.innerHTML='<div class="alert">جارٍ حذف حساب السائق نهائيًا...</div>';
  const {error}=await supabase.rpc('admin_hard_delete_driver_v39',{p_driver_id:row.id});
  if(error){if(box)box.innerHTML=`<div class="alert error">تعذر حذف السائق: ${escapeHtml(error.message)}</div>`;return false;}
  await systemAudit('hard_delete_driver','driver',row.id,{driver_name:driverName(row)});
  return true;
}
async function saveDriverReview(row){const status=document.getElementById('driverReviewStatus')?.value||'pending';const notes=document.getElementById('driverReviewNotes')?.value?.trim()||'';const btn=document.getElementById('saveDriverReview'),box=document.getElementById('driverReviewMessage');btn.disabled=true;btn.textContent='جارٍ الحفظ...';box.innerHTML='';const {data:{user}}=await supabase.auth.getUser();const payload={driver_id:row.id,review_status:status,notes,reviewed_by:user?.id||null,reviewed_at:new Date().toISOString()};const {data,error}=await supabase.from('admin_driver_reviews').upsert(payload,{onConflict:'driver_id'}).select().maybeSingle();btn.disabled=false;btn.textContent='حفظ المراجعة';if(error){box.innerHTML=`<div class="alert error">تعذر حفظ المراجعة: ${escapeHtml(error.message)}. شغّل ملف admin_stage5_rls.sql مرة واحدة.</div>`;return;}driversPageState.reviews.set(String(row.id),data||payload);box.innerHTML='<div class="alert success">تم حفظ مراجعة السائق بنجاح.</div>';applyDriversFilters();}
async function renderDriversPage(){
 if(document.querySelector('.nav-item[data-page].active')?.dataset.page!=='drivers')return;
 const current=beginAdminPageRead('drivers'),content=document.getElementById('content');
 const target=pendingAdminNavigationTarget?.page==='drivers'?pendingAdminNavigationTarget.id:null;
 if(target)pendingAdminNavigationTarget=null;
 openDriverConfiguration({root:content,supabase,isCurrent:current,targetId:target,onBack:renderDriversPage,
 onOperations:driverId=>openDriverOperations({root:content,supabase,isCurrent:beginAdminPageRead('drivers'),onBack:renderDriversPage,loadSnapshot:loadDriversAdminData,initialDriverId:driverId}),
 onReports:driverId=>openDriverReports({root:content,supabase,isCurrent:beginAdminPageRead('drivers'),onBack:renderDriversPage,initialDriverId:driverId})});
}

// إدارة هلا طلب — Users & basic permissions
const USER_ACCESS_OPTIONS = [
  ['active','نشط'], ['monitor','تحت المتابعة'], ['suspended','معلّق إداريًا']
];
let usersPageState = { rows:[], filtered:[], selected:null, currentUserId:null };

function userTypeLabel(v='customer') {
  const s=String(v||'customer').toLowerCase();
  return ({admin:'مدير',store_owner:'صاحب متجر',driver:'سائق',customer:'عميل',partner:'شريك',unknown:'غير محدد'})[s] || v || 'غير محدد';
}
function userAccessLabel(v='active') {
  return ({active:'نشط',monitor:'تحت المتابعة',suspended:'معلّق إداريًا'})[String(v||'active')] || v || 'نشط';
}
function userAccessClass(v='active') {
  const s=String(v||'active');
  return s==='active'?'review-approved':s==='suspended'?'review-rejected':'review-pending';
}
function userDisplayName(row) {
  const name=row.profile_full_name || row.metadata_full_name;
  if(name && String(name).trim()) return String(name).trim();
  const phone=row.profile_phone || row.metadata_phone || row.phone;
  if(phone && String(phone).trim()) return `عميل ${String(phone).trim()}`;
  const email=row.profile_email || row.email;
  if(email && String(email).trim() && !String(email).includes('.invalid')) return String(email).trim();
  return 'عميل بدون اسم مسجل';
}
function userDisplayPhone(row) { return row.profile_phone || row.metadata_phone || row.phone || 'غير متوفر'; }
function userSearchText(row) {
  return Object.values(row||{}).filter(v=>['string','number','boolean'].includes(typeof v)).join(' ').toLowerCase();
}
async function loadUsersAdminData(options) {
  return safeAdminUsers(options);
}
function renderUserRows(rows) {
  if (!rows.length) return `<tr><td colspan="6" class="muted-cell">لا توجد حسابات مطابقة للبحث أو الفلتر.</td></tr>`;
  return rows.map(row=>`<tr>
    <td><button class="link-btn user-details-btn primary-entity" data-user-id="${escapeHtml(row.user_id)}">${escapeHtml(userDisplayName(row))}</button><small class="table-subline">${escapeHtml(row.email||'—')}</small></td>
    <td>${escapeHtml(userTypeLabel(row.effective_type))}</td>
    <td>${row.is_admin?'<span class="review-pill review-approved">مدير</span>':'<span class="review-pill neutral-pill">بدون صلاحية إدارية</span>'}</td>
    <td><span class="review-pill ${userAccessClass(row.access_status)}">${escapeHtml(userAccessLabel(row.access_status))}</span></td>
    <td>${row.last_sign_in_at?fmtDate(row.last_sign_in_at):'—'}</td>
    <td><button class="secondary-btn compact user-details-btn" data-user-id="${escapeHtml(row.user_id)}">التفاصيل والصلاحيات</button></td>
  </tr>`).join('');
}
function applyUsersFilters({resetPage=true}={}) {
  if(resetPage)usersPageState.page=0;
  const q=(document.getElementById('usersSearch')?.value||'').trim().toLowerCase();
  const access=document.getElementById('usersAccessFilter')?.value||'all';
  usersPageState.filtered=usersPageState.rows.filter(r=>(!q||userSearchText(r).includes(q))&&(access==='all'||r.access_status===access));
  usersPageState.page=renderAdminListPager('usersListPager',usersPageState.filtered.length,usersPageState.page,page=>{usersPageState.page=page;applyUsersFilters({resetPage:false});});
  const start=usersPageState.page*ADMIN_VISIBLE_PAGE_SIZE;
  const body=document.getElementById('usersTableBody');if(body)body.innerHTML=renderUserRows(usersPageState.filtered.slice(start,start+ADMIN_VISIBLE_PAGE_SIZE));
  const c=document.getElementById('usersResultCount');if(c)c.textContent=`${fmtNumber(usersPageState.filtered.length)} عميل`;
  wireUserRowButtons();
}
function wireUserRowButtons(){document.querySelectorAll('.user-details-btn').forEach(b=>b.addEventListener('click',()=>{const row=usersPageState.rows.find(r=>String(r.user_id)===String(b.dataset.userId));if(row)openUserDetails(row);}));}
function accessOptionsHtml(current='active'){return USER_ACCESS_OPTIONS.map(([v,l])=>`<option value="${v}" ${v===String(current||'active')?'selected':''}>${l}</option>`).join('');}
function openUserDetails(row) {
  usersPageState.selected=row;
  if(row._identity_only){ alert('بيانات العميل معروضة للقراءة فقط. تعديل الحساب يحتاج إصلاح دالة admin_list_users أولاً.'); return; }
  const self=String(row.user_id)===String(usersPageState.currentUserId);
  const overlay=document.createElement('div');overlay.className='modal-overlay';overlay.id='userModal';
  overlay.innerHTML=`<section class="modal-card user-modal-card">
    <div class="modal-head"><div><span class="pill">تفاصيل المستخدم</span><h2>${escapeHtml(userDisplayName(row))}</h2><p class="modal-subtitle">معلومات الحساب وحالة المتابعة وصلاحية الدخول إلى لوحة الإدارة.</p></div><button class="icon-btn" id="closeUserModal">✕</button></div>
    <div class="details-grid admin-user-details">
      ${detailItem('الاسم',userDisplayName(row))}${detailItem('البريد',row.email||'غير متوفر')}${detailItem('الهاتف',userDisplayPhone(row))}${detailItem('نوع الحساب',userTypeLabel(row.effective_type))}
      ${detailItem('تاريخ إنشاء الحساب',fmtDate(row.created_at))}${detailItem('آخر تسجيل دخول',row.last_sign_in_at?fmtDate(row.last_sign_in_at):'لم يسجل دخولًا')}${detailItem('متاجر مملوكة',fmtNumber(row.store_count||0))}${detailItem('طلبات كسائق',fmtNumber(row.driver_order_count||0))}
    </div>
    <div class="permission-banner ${row.is_admin?'review-approved':'review-pending'}"><span>صلاحية لوحة الإدارة</span><strong>${row.is_admin?'مدير — مسموح بالدخول':'بدون صلاحية إدارية'}</strong><small>${self?'هذا هو حساب الإدارة المفتوح حاليًا؛ لا يمكن سحب صلاحيته من نفس الجلسة.':'إدارة صلاحيات المدراء تتم من قسم الأمان والصلاحيات فقط.'}</small></div>
    ${!self?`<div class="store-operational-actions"><div class="panel-head"><div><span>إدارة الحساب</span><h3>حالة استخدام الحساب</h3></div><span class="tag">${row.access_status==='suspended'?'موقوف مؤقتًا':'نشط'}</span></div><p class="panel-note">هذا الإجراء مستقل عن صلاحية لوحة الإدارة.</p><div class="inline-actions">${row.access_status==='suspended'?'<button type="button" class="primary-btn compact" id="reactivateUserAccount">إعادة تفعيل الحساب</button>':'<button type="button" class="danger-btn compact" id="suspendUserAccount">إيقاف الحساب مؤقتًا</button>'}</div><details class="danger-zone"><summary>منطقة خطرة: حذف نهائي</summary><p>يحذف حساب العميل نهائيًا. لا يسمح من هنا بحذف مدير أو صاحب متجر أو سائق؛ يتم حذفهم من القسم المخصص لهم.</p><button type="button" class="danger-btn compact" id="hardDeleteUser">حذف المستخدم نهائيًا</button></details><div id="userDeleteMessage"></div></div>`:''}
    <div class="review-editor user-permission-editor">
      <label>حالة المتابعة الإدارية<select id="userAccessStatus">${accessOptionsHtml(row.access_status)}</select></label>
      <label>ملاحظات الإدارة<textarea id="userAdminNotes" rows="3" placeholder="ملاحظات داخلية اختيارية...">${escapeHtml(row.admin_notes||'')}</textarea></label>
      <button class="primary-btn compact" id="saveUserPermissions">حفظ الصلاحيات</button>
    </div><div id="userPermissionMessage"></div>
    <details class="raw-details"><summary>بيانات الحساب التقنية</summary><div class="raw-grid">${detailItem('User ID',row.user_id)}${detailItem('Email confirmed',row.email_confirmed_at?fmtDate(row.email_confirmed_at):'غير مؤكد')}${detailItem('partner_type',row.partner_type||'غير محدد')}${detailItem('Admin active',row.admin_active===true?'true':row.admin_active===false?'false':'—')}</div></details>
  </section>`;
  document.body.appendChild(overlay);const close=()=>overlay.remove();document.getElementById('closeUserModal').addEventListener('click',close);overlay.addEventListener('click',e=>{if(e.target===overlay)close();});document.getElementById('saveUserPermissions').addEventListener('click',()=>saveUserPermissions(row));
  document.getElementById('suspendUserAccount')?.addEventListener('click',async()=>{document.getElementById('userAccessStatus').value='suspended';if(confirm('إيقاف هذا الحساب مؤقتًا؟'))await saveUserPermissions(row);});
  document.getElementById('reactivateUserAccount')?.addEventListener('click',async()=>{document.getElementById('userAccessStatus').value='active';if(confirm('إعادة تفعيل هذا الحساب؟'))await saveUserPermissions(row);});
  document.getElementById('hardDeleteUser')?.addEventListener('click',async()=>{if(await hardDeleteUser(row)){overlay.remove();await renderUsersPage();}});
}
async function hardDeleteUser(row){
  const box=document.getElementById('userDeleteMessage')||document.getElementById('userPermissionMessage');
  const expected=String(row.email||userDisplayName(row)).trim();
  const typed=prompt(`اكتب البريد أو الاسم الظاهر بالضبط للتأكيد:
${expected}`,'') ?? '';
  if(typed.trim()!==expected){if(box)box.innerHTML='<div class="alert warning">تم إلغاء الحذف: قيمة التأكيد غير مطابقة.</div>';return false;}
  if(!confirm('تأكيد أخير: حذف هذا المستخدم نهائيًا؟ هذا الإجراء غير قابل للتراجع.'))return false;
  if(box)box.innerHTML='<div class="alert">جارٍ حذف المستخدم نهائيًا...</div>';
  const {error}=await supabase.rpc('admin_hard_delete_user_v39',{p_user_id:row.user_id});
  if(error){if(box)box.innerHTML=`<div class="alert error">تعذر حذف المستخدم: ${escapeHtml(error.message)}</div>`;return false;}
  await systemAudit('hard_delete_user','user',row.user_id,{email:row.email||'',display_name:userDisplayName(row)});
  return true;
}
async function saveUserPermissions(row) {
  const btn=document.getElementById('saveUserPermissions'),box=document.getElementById('userPermissionMessage');
  const access_status=document.getElementById('userAccessStatus')?.value||'active';
  const notes=document.getElementById('userAdminNotes')?.value?.trim()||'';
  const self=String(row.user_id)===String(usersPageState.currentUserId);
  const wantsAdmin=Boolean(row.is_admin);
  btn.disabled=true;btn.textContent='جارٍ الحفظ...';box.innerHTML='';
  const { data, error } = await supabase.rpc('admin_update_user_access',{p_user_id:row.user_id,p_make_admin:wantsAdmin,p_access_status:access_status,p_notes:notes});
  btn.disabled=false;btn.textContent='حفظ الصلاحيات';
  if(error){box.innerHTML=`<div class="alert error">تعذر حفظ الصلاحيات: ${escapeHtml(error.message)}. شغّل ملف admin_stage6_rls.sql مرة واحدة.</div>`;return;}
  box.innerHTML='<div class="alert success">تم حفظ صلاحيات المستخدم بنجاح.</div>';
  const fresh=await loadUsersAdminData();if(fresh.ok){usersPageState.rows=fresh.rows;usersPageState.filtered=fresh.rows;const updated=fresh.rows.find(r=>String(r.user_id)===String(row.user_id));if(updated)usersPageState.selected=updated;applyUsersFilters();}
}
async function renderUsersPage() {
  if(document.querySelector('.nav-item[data-page].active')?.dataset.page!=='users')return;
  const isCurrent=beginAdminPageRead('users');
  const content=document.getElementById('content');content.innerHTML=`<section class="loading-panel"><div class="spinner"></div><h2>جارٍ تحميل المستخدمين...</h2><p>يتم تجهيز الحسابات والصلاحيات.</p></section>`;
  const [{data:{user}},r]=await Promise.all([supabase.auth.getUser(),loadUsersAdminData({deferFallback:true})]);
  if(!isCurrent())return;
  if(!r.ok){content.innerHTML=`<section class="empty-state"><div class="empty-icon">👥</div><span class="pill">إدارة هلا طلب</span><h2>تعذر قراءة المستخدمين</h2><p>${escapeHtml(r.error||'خطأ غير معروف')}</p><p>تحقق من جلسة الإدارة وصلاحية استدعاء دوال المستخدمين؛ لا تغيّر سياسات RLS قبل معرفة الخطأ.</p></section>`;return;}
  // Stage 13: never present a partial admin_list_users result as a complete customer count.
  // Compare only registered v57 customer IDs with IDs returned by admin_list_users.
  // This is a read-only UI diagnostic; it does not change Auth, RPCs, or notifications.
  const hasMissingRegisteredCustomers=r.identity_v57===true && r.registered_count>r.rows.length;
  const identityOnlyMode=r.rows.some(x=>x._identity_only===true);
  if(!r.rows.length && (r.registered_count>0 || r.identity_count>0)){
    content.innerHTML=`<section class="empty-state"><div class="empty-icon">⚠️</div><h2>العملاء موجودون لكن لم يظهروا</h2><p>نتائج دالة المستخدمين: ${fmtNumber(r.base_count)}، الهوية: ${fmtNumber(r.identity_count)}، حسابات العملاء: ${fmtNumber(r.registered_count)}.</p><p>يجب فحص توافق دالة admin_list_users مع حساب الإدارة الحالي. لم تُحذف أي حسابات.</p><button class="secondary-btn" id="retryUsers">↻ إعادة المحاولة</button></section>`;
    document.getElementById('retryUsers')?.addEventListener('click',renderUsersPage);return;
  }
  usersPageState.currentUserId=user?.id||null;usersPageState.rows=r.rows;usersPageState.filtered=r.rows;usersPageState.page=0;
  const suspendedCount=r.rows.filter(x=>x.access_status==='suspended').length;
  const activeCount=r.rows.length-suspendedCount;
  content.innerHTML=`<section class="dashboard-hero"><div><span class="pill">إدارة يومية</span><h2>المستخدمون / العملاء</h2><p>هذه الصفحة مخصصة للعملاء فقط. المتاجر تظهر في قسم المتاجر والسائقون في قسم السائقين بدون تكرار.</p></div><button id="refreshUsers" class="secondary-btn">↻ تحديث العملاء</button></section>
    ${identityOnlyMode?'<section class="alert warning">عرض العملاء من دالة الهوية (قراءة فقط). تعديل الحسابات معطل حتى إصلاح دالة المستخدمين.</section>':''}
    ${hasMissingRegisteredCustomers?`<section class="alert error" role="alert"><strong>تنبيه: قائمة العملاء غير مكتملة.</strong> دالة هوية العملاء تعرّفت على ${fmtNumber(r.registered_count)} حساب مسجل، لكن القائمة تعرض ${fmtNumber(r.rows.length)} فقط. لا تعتمد العدد الظاهر كإجمالي نهائي. يلزم فحص دالة admin_list_users وصلاحيات جلسة الإدارة. لم يتم تعديل أي حساب.</section>`:''}
    <p id="usersEnrichmentStatus" class="panel-note" role="status" ${r.fallbackPending?'':'hidden'}>جارٍ استكمال معلومات الاتصال المتوفرة من الطلبات السابقة…</p>
    <section class="store-summary-grid">${actionMetricCard('إجمالي العملاء',fmtNumber(r.rows.length),'حسابات العملاء فقط','👥','users','all')}${actionMetricCard('نشطون',fmtNumber(activeCount),'حسابات العملاء المتاحة','✅','users-access','active')}${actionMetricCard('موقوفون',fmtNumber(suspendedCount),'إيقاف إداري مؤقت','⏸️','users-access','suspended')}</section>
    <section class="stores-toolbar"><label class="search-box">🔎<input id="usersSearch" type="search" placeholder="ابحث باسم العميل، البريد، الهاتف..." /></label><select id="usersAccessFilter"><option value="all">كل حالات المتابعة</option>${USER_ACCESS_OPTIONS.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select><span id="usersResultCount" class="tag">${fmtNumber(r.rows.length)} عميل</span></section>
    <article class="panel stores-panel"><div class="table-wrap"><table class="data-table users-table"><thead><tr><th>العميل</th><th>نوع الحساب</th><th>صلاحية الإدارة</th><th>الحالة</th><th>آخر دخول</th><th></th></tr></thead><tbody id="usersTableBody">${renderUserRows(r.rows.slice(0,ADMIN_VISIBLE_PAGE_SIZE))}</tbody></table></div><div class="admin-list-pager" id="usersListPager" hidden></div></article>`;
  document.getElementById('refreshUsers')?.addEventListener('click',renderUsersPage);document.getElementById('usersSearch')?.addEventListener('input',applyUsersFilters);document.getElementById('usersAccessFilter')?.addEventListener('change',applyUsersFilters);document.querySelectorAll('[data-metric-action="users-access"]').forEach(b=>b.addEventListener('click',()=>{const sel=document.getElementById('usersAccessFilter');if(sel)sel.value=b.dataset.metricValue||'all';applyUsersFilters();document.querySelector('.stores-toolbar')?.scrollIntoView({behavior:'smooth',block:'start'});}));applyUsersFilters();consumePendingAdminTarget('users');
  if(r.fallbackPending){
    // First paint uses the authorized identity records; optional historical labels arrive separately.
    const originalRows=usersPageState.rows;
    const ordersR=await safeRows('orders');
    if(!isCurrent()||originalRows!==usersPageState.rows)return;
    const status=document.getElementById('usersEnrichmentStatus');
    if(ordersR.ok){
      usersPageState.rows=mergeCustomerIdentityFallback(originalRows,buildCustomerIdentityFallbackFromOrders(ordersR.rows));
      if(status)status.hidden=true;
      applyUsersFilters({resetPage:false});
    }else if(status)status.textContent='تعذر استكمال بيانات الاتصال من الطلبات السابقة. بيانات الحساب الأساسية متاحة؛ أعد التحديث عند الحاجة.';
  }
}


// إدارة هلا طلب — Reports & analytics
let reportsPageState = { orders:[], stores:new Map(), profiles:new Map(), zones:new Map(), areas:new Map(), dateField:null, filtered:[], zoneFilter:'all' };

function reportCount(rows) { return rows.reduce((sum,row)=>sum+Number(row.order_count ?? 1),0); }
function reportOrderDate(row) {
  if(row.report_day){const [y,m,d]=String(row.report_day).split('-').map(Number);return new Date(y,m-1,d); }
  const key = reportsPageState.dateField || detectDateField([row]);
  const value = key ? row?.[key] : pick(row,['created_at','placed_at','ordered_at','order_date','accepted_at'],null);
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}
function reportOrderAmount(row) { return numericPick(row,['total','total_amount','grand_total','amount','final_total','order_total','total_price']); }
function reportPayment(row) { return String(pick(row,['payment_method'],'غير محدد')||'غير محدد').toLowerCase(); }
function reportStoreName(row) { const s=reportsPageState.stores.get(String(row.store_id||'')); return pick(row,['store_name','restaurant_name'],pick(s,['name'],'غير معروف')); }
function reportDriverName(row) { if(!row.driver_id) return 'غير مسند'; const p=reportsPageState.profiles.get(String(row.driver_id)); return pick(p,['full_name','email'],shortId(row.driver_id)); }
// Canonical labels are for display and grouping only; historical store-zone
// attribution remains unresolved when the order has no origin-zone snapshot.
function reportCanonicalZoneName(value) {
  const raw=String(value??'').trim();
  const name=raw.replace(/[\u064B-\u065F\u0670]/g,'').replace(/ـ/g,'').replace(/أ|إ|آ/g,'ا').replace(/ى/g,'ي').replace(/\s+/g,'');
  if (['بخديدا','بغديدا','قرقوش'].includes(name)) return 'بخديدا';
  if (['برطلة','برطلا'].includes(name)) return 'برطلة';
  if (['كرمليس','كارملش','كرملش','كارمليش'].includes(name)) return 'كارملش';
  return raw;
}
function reportSavedDeliveryAreaName(row) {
  if (isPickupOrder(row)) return 'سفري – استلام من المحل';
  const snap=String(row?.delivery_area_name||'').trim();
  if (snap && snap!=='null') return reportCanonicalZoneName(snap);
  const area=reportsPageState.areas?.get(String(row?.delivery_area_id||''));
  const name=String(area?.name||'').trim();
  return reportCanonicalZoneName(name) || 'غير محددة';
}
function reportStoreOriginZoneName(storeId, orderRow=null) {
  // Use an order-time zone snapshot if the orders query supplies one.
  // Never interpret the delivery area as the store's origin zone.
  const savedName=String(orderRow?.store_zone_name ?? orderRow?.origin_zone_name ?? '').trim();
  if(savedName) return reportCanonicalZoneName(savedName);
  const savedId=String(orderRow?.store_zone_id ?? orderRow?.origin_zone_id ?? '').trim();
  if(savedId) {
    const savedZone=reportsPageState.zones?.get(savedId);
    if(savedZone?.name) return reportCanonicalZoneName(savedZone.name);
  }
  // Never reassign old orders when the store moves to another origin zone.
  return 'منطقة المتجر غير محددة';
}
function reportArea(row) { return reportSavedDeliveryAreaName(row); }
function zoneReportOrders(year) {
  return reportsPageState.orders.filter(row=>{
    const d=reportOrderDate(row);
    return d && d.getFullYear()===Number(year);
  });
}
function zoneReportBuckets(year) {
  const rows=zoneReportOrders(year);
  const buckets={bakhdida:[], bartella:[], unknown:[]};
  for (const row of rows) {
    const name=reportStoreOriginZoneName(row.store_id,row);
    const key=name==='بخديدا'?'bakhdida':name==='برطلة'?'bartella':'unknown';
    buckets[key].push(row);
  }
  return {
    rows,
    buckets,
    karamlesh: rows.filter(row=>reportSavedDeliveryAreaName(row)==='كارملش')
  };
}
// Audit only: identify historical orders whose origin zone is inferred from the
// store's current zone instead of an order-time snapshot. Never mutate orders.
function zoneOriginAudit(rows) {
  let inferred=0, missing=0;
  for (const row of rows) {
    const savedName=String(row?.store_zone_name ?? row?.origin_zone_name ?? '').trim();
    const savedId=String(row?.store_zone_id ?? row?.origin_zone_id ?? '').trim();
    const resolvedId=savedId && reportsPageState.zones?.get(savedId)?.name;
    if (!savedName && !resolvedId) {
      const store=reportsPageState.stores.get(String(row.store_id||''));
      const zone=reportsPageState.zones?.get(String(store?.zone_id||''));
      missing+=Number(row.order_count??1);
    }
  }
  return {inferred,missing};
}
function zoneMoney(rows) {
  return {
    count: reportCount(rows),
    amount: rows.reduce((sum,row)=>sum+reportOrderAmount(row),0),
    fee: rows.reduce((sum,row)=>sum+Number(row.delivery_fee||0),0)
  };
}
function reportDateKey(d) { return d ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` : ''; }
function dateInputValue(d) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function statusColorClass(status){const k=normalizeStatus(status);return ['delivered','ready','accepted','preparing','pending','cancelled','picked_up'].includes(k)?`bar-${k}`:'bar-other';}
function aggregateCount(rows,keyFn){const m=new Map();for(const r of rows){const k=String(keyFn(r)||'غير محدد');m.set(k,(m.get(k)||0)+Number(r.order_count??1));}return [...m.entries()].sort((a,b)=>b[1]-a[1]);}
function aggregateAmount(rows,keyFn){const m=new Map();for(const r of rows){const k=String(keyFn(r)||'غير محدد');const cur=m.get(k)||{count:0,amount:0};cur.count+=Number(r.order_count??1);cur.amount+=reportOrderAmount(r);m.set(k,cur);}return [...m.entries()].sort((a,b)=>b[1].amount-a[1].amount);}
function reportBarRows(items,{money=false,labelFn=null,classFn=null,maxItems=8}={}){
  const sliced=items.slice(0,maxItems);const vals=sliced.map(x=>money?Number(x[1]?.amount||0):Number(x[1]||0));const max=Math.max(1,...vals);
  if(!sliced.length)return '<div class="report-empty">لا توجد بيانات ضمن الفلاتر الحالية.</div>';
  return sliced.map(([label,val])=>{const num=money?Number(val.amount||0):Number(val||0);const width=Math.max(3,Math.round((num/max)*100));const shown=money?fmtMoney(num):fmtNumber(num);const cls=classFn?classFn(label):'';return `<div class="report-bar-row"><div class="report-bar-label"><span>${escapeHtml(labelFn?labelFn(label):label)}</span><b>${shown}</b></div><div class="report-bar-track"><i class="${cls}" style="width:${width}%"></i></div></div>`}).join('');
}
function reportStatusLabel(v){return statusLabel(v)||v||'غير محدد';}
function monthlyReportYears(rows){
  const years=[...new Set(rows.map(reportOrderDate).filter(Boolean).map(d=>d.getFullYear()))].sort((a,b)=>b-a);
  const current=new Date().getFullYear();
  if(!years.includes(current)) years.unshift(current);
  return years;
}
function monthlyReportStoreId(row){ return String(row.store_id||row.restaurant_id||row.partner_id||'unknown'); }
function monthlyReportStoreRows(year){
  const byStore=new Map();
  const ensure=(id,name)=>{if(!byStore.has(id))byStore.set(id,{id,name,months:Array.from({length:12},()=>({total:0,delivered:0,cancelled:0,incomplete:0,rows:[]}))});return byStore.get(id);};
  for(const [id,store] of reportsPageState.stores.entries()) ensure(String(id),pick(store,['name'],'متجر'));
  for(const row of reportsPageState.orders){
    const d=reportOrderDate(row);if(!d||d.getFullYear()!==Number(year))continue;
    const id=monthlyReportStoreId(row);const store=ensure(id,reportStoreName(row));const cell=store.months[d.getMonth()];
    const st=normalizeStatus(pick(row,['status','order_status'],''));const n=Number(row.order_count??1);cell.total+=n;if(!row.archived)cell.rows.push(row);
    if(st==='delivered')cell.delivered+=n;else if(['cancelled','rejected'].includes(st))cell.cancelled+=n;else cell.incomplete+=n;
  }
  return [...byStore.values()].filter(x=>x.months.some(m=>m.total>0)).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ar'));
}
function renderMonthlyStoreReports(){
  const host=document.getElementById('monthlyStoreReports');if(!host)return;
  const years=monthlyReportYears(reportsPageState.orders);const selected=Number(document.getElementById('monthlyReportYear')?.value||years[0]||new Date().getFullYear());
  const stores=monthlyReportStoreRows(selected);
  const totals=Array.from({length:12},(_,m)=>stores.reduce((sum,s)=>sum+s.months[m].total,0));
  const rowsHtml=stores.length?stores.map(s=>`<tr><th class="monthly-store-name">${escapeHtml(s.name||'غير معروف')}</th>${s.months.map((m,i)=>`<td><button type="button" class="monthly-count-btn ${m.total?'has-orders':''}" data-month-store="${escapeHtml(s.id)}" data-month-index="${i}" data-month-year="${selected}" title="فتح تفاصيل الشهر ${i+1}">${fmtNumber(m.total)}</button></td>`).join('')}<td class="monthly-year-total"><b>${fmtNumber(s.months.reduce((a,m)=>a+m.total,0))}</b></td></tr>`).join(''):`<tr><td colspan="14" class="muted-cell">لا توجد طلبات مسجلة لهذه السنة.</td></tr>`;
  host.innerHTML=`<article class="panel monthly-stores-report"><div class="panel-head monthly-report-head"><div><span>متابعة شهرية</span><h3>طلبات كل متجر حسب الشهر</h3><p>كل شهر مستقل عن الآخر. الأرقام محسوبة من تاريخ الطلب الحقيقي ولا يتم حذف بيانات الأشهر السابقة.</p></div><label class="monthly-year-picker">السنة<select id="monthlyReportYear">${years.map(y=>`<option value="${y}" ${y===selected?'selected':''}>${y}</option>`).join('')}</select></label></div><div class="monthly-table-wrap"><table class="data-table monthly-report-table"><thead><tr><th>المتجر</th>${Array.from({length:12},(_,i)=>`<th>شهر ${i+1}</th>`).join('')}<th>المجموع</th></tr></thead><tbody>${rowsHtml}</tbody><tfoot><tr><th>كل المتاجر</th>${totals.map(v=>`<th>${fmtNumber(v)}</th>`).join('')}<th>${fmtNumber(totals.reduce((a,b)=>a+b,0))}</th></tr></tfoot></table></div><section id="monthlyReportDetail" class="monthly-report-detail" hidden></section></article>`;
  document.getElementById('monthlyReportYear')?.addEventListener('change',renderMonthlyStoreReports);
  host.querySelectorAll('[data-month-store]').forEach(btn=>btn.addEventListener('click',()=>showMonthlyStoreReportDetail(btn.dataset.monthStore,Number(btn.dataset.monthIndex),Number(btn.dataset.monthYear))));
}
function showMonthlyStoreReportDetail(storeId,monthIndex,year){
  const host=document.getElementById('monthlyReportDetail');if(!host)return;
  const store=monthlyReportStoreRows(year).find(s=>String(s.id)===String(storeId));if(!store)return;
  const m=store.months[monthIndex];const month=monthIndex+1;
  host.hidden=false;host.innerHTML=`<div class="panel-head"><div><span>${escapeHtml(store.name)} · ${year}</span><h3>تفاصيل شهر ${month}</h3></div><button type="button" class="secondary-btn compact" id="closeMonthlyReportDetail">إغلاق</button></div><div class="monthly-detail-metrics"><div><span>كل الطلبات</span><b>${fmtNumber(m.total)}</b></div><div><span>المكتملة</span><b>${fmtNumber(m.delivered)}</b></div><div><span>الملغاة</span><b>${fmtNumber(m.cancelled)}</b></div><div><span>غير المكتملة</span><b>${fmtNumber(m.incomplete)}</b></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>الطلب</th><th>الحالة</th><th>القيمة</th><th>التاريخ</th></tr></thead><tbody>${m.rows.length?m.rows.slice().sort((a,b)=>(reportOrderDate(b)||0)-(reportOrderDate(a)||0)).map(r=>`<tr><td>${escapeHtml(String(pick(r,['order_number','id'],'—')))}</td><td>${escapeHtml(reportStatusLabel(normalizeStatus(pick(r,['status','order_status'],''))))}</td><td>${fmtMoney(reportOrderAmount(r))}</td><td>${reportOrderDate(r)?fmtDate(reportOrderDate(r)):'—'}</td></tr>`).join(''):'<tr><td colspan="4" class="muted-cell">لا توجد طلبات في هذا الشهر.</td></tr>'}</tbody></table></div>`;
  document.getElementById('closeMonthlyReportDetail')?.addEventListener('click',()=>host.hidden=true);host.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function performanceMetrics(rows){
  const delivered=rows.filter(r=>normalizeStatus(pick(r,['status','order_status'],''))==='delivered');
  const cancelled=rows.filter(r=>['cancelled','rejected'].includes(normalizeStatus(pick(r,['status','order_status'],''))));
  const assigned=rows.filter(r=>Boolean(r.driver_id));
  const durations=[];
  for(const r of delivered){const start=new Date(pick(r,['created_at','placed_at','ordered_at'],''));const end=new Date(pick(r,['delivered_at'],''));if(!Number.isNaN(start.getTime())&&!Number.isNaN(end.getTime())&&end>=start)durations.push((end-start)/60000);}
  return {
    deliveryRate: reportCount(rows) ? reportCount(delivered)/reportCount(rows)*100 : 0,
    cancelRate: reportCount(rows) ? reportCount(cancelled)/reportCount(rows)*100 : 0,
    assignedRate: rows.some(r=>r.archived) ? null : (rows.length ? assigned.length/rows.length*100 : 0),
    avgMinutes: durations.length ? durations.reduce((a,b)=>a+b,0)/durations.length : null
  };
}
// Discover date coverage without transferring every historical report row.
// If the deployed view has legacy/null dates, retain the old full-read path.
async function discoverReportYears(){
  const nowYear=new Date().getFullYear();
  try{
    const table='ht_order_report_rows_v1';
    const [first,last,undated]=await Promise.all([
      supabase.from(table).select('report_day').not('report_day','is',null).order('report_day',{ascending:true}).limit(1),
      supabase.from(table).select('report_day').not('report_day','is',null).order('report_day',{ascending:false}).limit(1),
      supabase.from(table).select('id').is('report_day',null).limit(1)
    ]);
    if(first.error||last.error||undated.error||undated.data?.length)return null;
    if(!first.data?.length&&!last.data?.length)return [nowYear];
    const a=String(first.data?.[0]?.report_day||''),b=String(last.data?.[0]?.report_day||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(a)||!/^\d{4}-\d{2}-\d{2}$/.test(b))return null;
    const min=Math.min(Number(a.slice(0,4)),nowYear),max=Math.max(Number(b.slice(0,4)),nowYear);
    if(min<1900||max-min>100)return null;
    return Array.from({length:max-min+1},(_,i)=>max-i);
  }catch(_){return null;}
}
async function loadCombinedReportRows(year=null,isCurrent=()=>true){
  const rows=[];const size=500;
  try{
    for(let offset=0;;){
      if(!isCurrent())return {ok:false,error:'READ_SUPERSEDED'};
      let query=supabase.from('ht_order_report_rows_v1').select('*');
      if(year!==null)query=query.gte('report_day',`${year}-01-01`).lt('report_day',`${year+1}-01-01`);
      const r=await query.order('report_day',{ascending:true}).order('id',{ascending:true}).range(offset,offset+size-1);
      if(r.error)return {ok:false,error:r.error.message};
      const batch=r.data||[];if(!batch.length)return {ok:true,rows};
      rows.push(...batch);offset+=batch.length;
    }
  }catch(e){return {ok:false,error:String(e)}}
}
async function loadReportsData(requestedYear=null,knownYears=null,isCurrent=()=>true){
  const reportRead=(async()=>{
    const years=knownYears||await discoverReportYears();
    const year=years?(years.includes(requestedYear)?requestedYear:(years.includes(new Date().getFullYear())?new Date().getFullYear():years[0])):null;
    const rows=await loadCombinedReportRows(year,isCurrent);
    return {...rows,years,year};
  })();
  const [ordersR,storesR,profilesR,zonesR,areasR]=await Promise.all([reportRead,fetchAdminRows('stores'),fetchAdminRows('partner_profiles'),fetchAdminRows('hala_zones'),fetchAdminRows('hala_zone_areas')]);
  if(!ordersR.ok)return {ok:false,error:ordersR.error};
  const stores=new Map((storesR.ok?storesR.rows:[]).map(r=>[String(r.id),r]));
  const profiles=new Map((profilesR.ok?profilesR.rows:[]).map(r=>[String(r.id),r]));
  const zones=new Map((zonesR.ok?zonesR.rows:[]).map(r=>[String(r.id),r]));
  const areas=new Map((areasR.ok?areasR.rows:[]).map(r=>[String(r.id),r]));
  const dateField=detectDateField(ordersR.rows);
  return {ok:true,orders:ordersR.rows,stores,profiles,zones,areas,dateField,years:ordersR.years,year:ordersR.year};
}
function reportsFilters(){return {
  from:document.getElementById('reportFrom')?.value||'',to:document.getElementById('reportTo')?.value||'',
  status:document.getElementById('reportStatus')?.value||'all',payment:document.getElementById('reportPayment')?.value||'all',
  store:document.getElementById('reportStore')?.value||'all',area:(document.getElementById('reportArea')?.value||'').trim().toLowerCase()
};}
function filterReportRows(rows,f){
  const from=f.from?new Date(`${f.from}T00:00:00`):null;const to=f.to?new Date(`${f.to}T23:59:59.999`):null;
  return rows.filter(r=>{const d=reportOrderDate(r);const st=normalizeStatus(pick(r,['status','order_status'],''));const pay=reportPayment(r);const area=reportArea(r).toLowerCase();
    return (!from||!d||d>=from)&&(!to||!d||d<=to)&&(f.status==='all'||st===f.status)&&(f.payment==='all'||pay===f.payment)&&(f.store==='all'||String(r.store_id||'')===f.store)&&(!f.area||area.includes(f.area));});
}
function renderReportsAnalytics(){
  const content=document.getElementById('reportsResults');if(!content)return;
  const rows=filterReportRows(reportsPageState.orders,reportsFilters());reportsPageState.filtered=rows;
  const revenue=rows.reduce((s,r)=>s+reportOrderAmount(r),0);const avg=reportCount(rows)?revenue/reportCount(rows):0;
  const uniqueStores=new Set(rows.map(r=>r.store_id).filter(Boolean)).size;const uniqueDrivers=new Set(rows.map(r=>r.driver_id).filter(Boolean)).size;
  const daily=aggregateAmount(rows,r=>{const d=reportOrderDate(r);return d?reportDateKey(d):'بدون تاريخ';}).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))).slice(-14);
  const statuses=aggregateCount(rows,r=>normalizeStatus(pick(r,['status','order_status'],'غير محدد'))||'غير محدد');
  const stores=aggregateAmount(rows,r=>reportStoreName(r));const drivers=aggregateCount(rows,r=>reportDriverName(r)).filter(([k])=>k!=='غير مسند');const areas=aggregateCount(rows,r=>reportArea(r));
  const perf=performanceMetrics(rows);
  content.innerHTML=`
    <section id="monthlyStoreReports"></section>
    <section class="report-metrics-grid">
      ${actionMetricCard('الطلبات',fmtNumber(reportCount(rows)),'ضمن الفلاتر الحالية','📦','reports','orders')}
      ${actionMetricCard('إجمالي القيمة',fmtMoney(revenue),'مجموع إجمالي الطلبات','💰','reports','revenue')}
      ${actionMetricCard('متوسط الطلب',fmtMoney(avg),'متوسط قيمة الطلب','🧮','reports','average')}
      ${actionMetricCard('متاجر نشطة',fmtNumber(uniqueStores),'لديها طلبات ضمن الفترة','🏪','reports','stores')}
      ${actionMetricCard('سائقون نشطون',fmtNumber(uniqueDrivers),'مسند لهم طلبات ضمن الفترة','🚚','reports','drivers')}
    </section>
    <section class="reports-grid">
      <article class="panel report-panel report-wide"><div class="panel-head"><div><span>الاتجاه الزمني</span><h3>قيمة الطلبات حسب اليوم</h3></div><span class="tag">آخر 14 يومًا ضمن النطاق</span></div><div class="report-bars">${reportBarRows(daily,{money:true,maxItems:14})}</div></article>
      <article class="panel report-panel"><div class="panel-head"><div><span>التوزيع</span><h3>حالات الطلبات</h3></div></div><div class="report-bars">${reportBarRows(statuses,{labelFn:reportStatusLabel,classFn:statusColorClass,maxItems:10})}</div></article>
      <article class="panel report-panel"><div class="panel-head"><div><span>الأداء</span><h3>مؤشرات التشغيل</h3></div></div><div class="performance-list">
        <div><span>نسبة التسليم</span><b>${perf.deliveryRate.toFixed(1)}%</b></div><div><span>نسبة الإلغاء</span><b>${perf.cancelRate.toFixed(1)}%</b></div><div><span>نسبة إسناد سائق</span><b>${perf.assignedRate==null?'غير متاح':perf.assignedRate.toFixed(1)+'%'}</b></div><div><span>متوسط زمن التسليم</span><b>${perf.avgMinutes==null?'غير متاح':`${Math.round(perf.avgMinutes)} دقيقة`}</b></div>
      </div></article>
      <article class="panel report-panel"><div class="panel-head"><div><span>الأفضل</span><h3>أفضل المتاجر بالقيمة</h3></div></div><div class="rank-list">${stores.slice(0,8).map(([n,v],i)=>`<div><span><b>${i+1}</b>${escapeHtml(n)}</span><strong>${fmtMoney(v.amount)} <small>(${fmtNumber(v.count)} طلب)</small></strong></div>`).join('')||'<div class="report-empty">لا توجد بيانات.</div>'}</div></article>
      <article class="panel report-panel"><div class="panel-head"><div><span>السائقون</span><h3>الأكثر ظهورًا في الطلبات</h3></div></div><div class="rank-list">${drivers.slice(0,8).map(([n,v],i)=>`<div><span><b>${i+1}</b>${escapeHtml(n)}</span><strong>${fmtNumber(v)} طلب</strong></div>`).join('')||'<div class="report-empty">لا توجد بيانات.</div>'}</div></article>
      <article class="panel report-panel"><div class="panel-head"><div><span>المناطق</span><h3>الطلبات حسب منطقة التوصيل المحفوظة</h3></div></div><div class="report-bars">${reportBarRows(areas,{maxItems:8})}</div></article>
    </section><section id="reportMetricDetail" class="panel report-metric-detail" hidden></section>`;
  const count=document.getElementById('reportFilteredCount');if(count)count.textContent=`${fmtNumber(reportCount(rows))} طلب`;
  renderMonthlyStoreReports();
  document.querySelectorAll('[data-metric-action="reports"]').forEach(b=>b.addEventListener('click',()=>showReportMetricDetail(b.dataset.metricValue,rows,revenue,avg)));
}
function showReportMetricDetail(type,rows,revenue,avg){const host=document.getElementById('reportMetricDetail');if(!host)return;let title='تفاصيل';let html='';if(type==='orders'){title='الطلبات ضمن الفلاتر';html=`<div class="table-wrap"><table class="data-table"><thead><tr><th>الطلب</th><th>المتجر</th><th>الحالة</th><th>القيمة</th><th>التاريخ</th></tr></thead><tbody>${rows.filter(r=>!r.archived).slice(0,50).map(r=>`<tr><td>${escapeHtml(String(pick(r,['order_number','id'],'—')))}</td><td>${escapeHtml(reportStoreName(r))}</td><td>${escapeHtml(reportStatusLabel(normalizeStatus(pick(r,['status','order_status'],''))))}</td><td>${fmtMoney(reportOrderAmount(r))}</td><td>${reportOrderDate(r)?fmtDate(reportOrderDate(r)):'—'}</td></tr>`).join('')||'<tr><td colspan="5" class="muted-cell">لا توجد طلبات.</td></tr>'}</tbody></table></div>`;}else if(type==='revenue'){title='تفصيل إجمالي القيمة';html=`<p>إجمالي القيمة هو مجموع قيمة <b>${fmtNumber(reportCount(rows))}</b> طلب ضمن الفلاتر الحالية.</p><div class="big-detail-value">${fmtMoney(revenue)}</div>`;}else if(type==='average'){title='كيف حُسب متوسط الطلب؟';html=`<p>متوسط الطلب = إجمالي القيمة ÷ عدد الطلبات.</p><div class="calculation-box">${fmtMoney(revenue)} ÷ ${fmtNumber(reportCount(rows))} = <b>${fmtMoney(avg)}</b></div>`;}else if(type==='stores'){title='المتاجر النشطة';const a=aggregateCount(rows,r=>reportStoreName(r));html=`<div class="rank-list">${a.map(([n,v])=>`<div><span>${escapeHtml(n)}</span><strong>${fmtNumber(v)} طلب</strong></div>`).join('')||'<div class="report-empty">لا توجد بيانات.</div>'}</div>`;}else if(type==='drivers'){title='السائقون النشطون';const a=aggregateCount(rows,r=>reportDriverName(r)).filter(([n])=>n!=='غير مسند');html=`<div class="rank-list">${a.map(([n,v])=>`<div><span>${escapeHtml(n)}</span><strong>${fmtNumber(v)} طلب</strong></div>`).join('')||'<div class="report-empty">لا توجد بيانات.</div>'}</div>`;}host.hidden=false;host.innerHTML=`<div class="panel-head"><div><span>تفاصيل المؤشر</span><h3>${title}</h3></div><button type="button" class="secondary-btn compact" id="closeReportMetricDetail">إغلاق</button></div>${html}`;document.getElementById('closeReportMetricDetail')?.addEventListener('click',()=>host.hidden=true);host.scrollIntoView({behavior:'smooth',block:'start'});}
function reportPaymentLabel(v){
  const p=String(v||'غير محدد').toLowerCase();
  if(p==='cash') return 'نقدًا';
  if(p==='card') return 'بطاقة';
  if(p==='online') return 'دفع إلكتروني';
  return p==='غير محدد'?'غير محدد':v;
}
function reportRangeLabel(){
  const f=reportsFilters();
  const store=f.store==='all'?'كل المتاجر':(reportsPageState.stores.get(String(f.store))?.name||'متجر محدد');
  const status=f.status==='all'?'كل الحالات':reportStatusLabel(f.status);
  const payment=f.payment==='all'?'كل طرق الدفع':reportPaymentLabel(f.payment);
  const area=f.area?`العنوان يحتوي: ${f.area}`:'كل المناطق';
  return `${f.from||'—'} إلى ${f.to||'—'} • ${store} • ${status} • ${payment} • ${area}`;
}
function exportReportsCsv(){
  const rows=reportsPageState.filtered||[];const headers=['رقم الطلب','التاريخ','المتجر','السائق','الحالة','طريقة الدفع','منطقة التوصيل','الإجمالي','عدد الطلبات','مؤرشف'];
  const q=v=>`"${String(v??'').replace(/"/g,'""')}"`;
  const lines=[headers.map(q).join(',')];for(const r of rows){lines.push([r.archived?'':pick(r,['order_number','id'],''),reportOrderDate(r)?.toLocaleString('ar-IQ')||'',reportStoreName(r),reportDriverName(r),reportStatusLabel(pick(r,['status','order_status'],'')),reportPaymentLabel(reportPayment(r)),reportSavedDeliveryAreaName(r),reportOrderAmount(r),Number(r.order_count??1),r.archived?'نعم':'لا'].map(q).join(','));}
  const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`hala-talab-report-${dateInputValue(new Date())}.csv`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
function exportReportsPdf(){
  const oldTitle=document.title;
  const stamp=dateInputValue(new Date());
  document.title=`Hala-Talab-Report-${stamp}`;
  document.body.classList.add('report-export-mode');
  const note=document.getElementById('reportPrintSummary');if(note){note.textContent=reportRangeLabel();note.hidden=false;}
  setTimeout(()=>{window.print();setTimeout(()=>{document.title=oldTitle;document.body.classList.remove('report-export-mode');if(note)note.hidden=true;},350);},180);
}
function setReportQuickRange(kind){
  const from=document.getElementById('reportFrom'),to=document.getElementById('reportTo');if(!from||!to)return;
  const now=new Date();let start=new Date(now);
  if(kind==='today'){start=new Date(now.getFullYear(),now.getMonth(),now.getDate());}
  else if(kind==='week'){start=new Date(now);start.setDate(now.getDate()-6);}
  else if(kind==='month'){start=new Date(now.getFullYear(),now.getMonth(),1);}
  from.value=dateInputValue(start);to.value=dateInputValue(now);renderReportsAnalytics();
  const label=kind==='today'?'اليوم':kind==='week'?'آخر 7 أيام':'هذا الشهر';
  const el=document.getElementById('reportFilterStatus');if(el)el.textContent=`✓ تم اختيار: ${label}`;
}
function simpleReportRowsForStoreYear(storeId,year){
  return reportsPageState.orders.filter(row=>{
    const d=reportOrderDate(row);if(!d||d.getFullYear()!==Number(year))return false;
    return monthlyReportStoreId(row)===String(storeId);
  });
}
function simpleReportStats(rows){
  let delivered=0,cancelled=0,incomplete=0,amount=0;
  for(const row of rows){
    const st=normalizeStatus(pick(row,['status','order_status'],''));
    const n=Number(row.order_count??1);if(st==='delivered')delivered+=n;else if(['cancelled','rejected'].includes(st))cancelled+=n;else incomplete+=n;
    amount+=reportOrderAmount(row);
  }
  return {total:reportCount(rows),delivered,cancelled,incomplete,amount};
}
function simpleReportStores(year){
  const map=new Map();
  for(const [id,store] of reportsPageState.stores.entries())map.set(String(id),{id:String(id),name:pick(store,['name'],'متجر'),zone:reportStoreOriginZoneName(id)});
  for(const row of reportsPageState.orders){
    const d=reportOrderDate(row);if(!d||d.getFullYear()!==Number(year))continue;
    const id=monthlyReportStoreId(row);if(!map.has(id))map.set(id,{id,name:reportStoreName(row),zone:reportStoreOriginZoneName(id)});
  }
  const filter=reportsPageState.zoneFilter||'all';
  return [...map.values()].filter(store=>{
    if(filter==='bakhdida')return store.zone==='بخديدا';
    if(filter==='bartella')return store.zone==='برطلة';
    if(filter==='unknown')return store.zone==='منطقة المتجر غير محددة';
    return true;
  }).map(store=>{
    const rows=simpleReportRowsForStoreYear(store.id,year);return {...store,stats:simpleReportStats(rows)};
  }).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'ar'));
}
function renderZoneReportSummary(year){
  const data=zoneReportBuckets(year);
  const card=(title,note,rows)=> {
    const money=zoneMoney(rows);
    return `<article class="panel"><div class="panel-head"><div><span>${escapeHtml(note)}</span><h3>${escapeHtml(title)}</h3></div></div><div class="simple-report-metrics"><div><span>الطلبات</span><b>${fmtNumber(money.count)}</b></div><div><span>القيمة</span><b>${fmtMoney(money.amount)}</b></div><div><span>أجور التوصيل</span><b>${fmtMoney(money.fee)}</b></div></div></article>`;
  };
  const filters=[['all','كل المناطق'],['bakhdida','بخديدا'],['bartella','برطلة'],['unknown','منطقة غير محددة']];
  // Additional administration-wide summary; store annual/monthly reports remain unchanged.
  // Monetary figures are order values, not net profit or settlement balances.
  const combined=zoneMoney(data.rows);
  const originAudit=zoneOriginAudit(data.rows);
  const auditNotice=originAudit.inferred||originAudit.missing ? `<p class="muted-cell" role="status">تنبيه تدقيق المناطق: ${fmtNumber(originAudit.inferred)} طلب تاريخي مصنّف وفق منطقة المتجر الحالية لعدم توفر لقطة منطقة وقت الطلب، و${fmtNumber(originAudit.missing)} طلب بلا منطقة أصل يمكن تحديدها. هذه الأرقام ضمن الإجمالي وليست طلبات إضافية؛ يُرجى عدم اعتماد الفصل التاريخي للمحاسبة قبل التحقق.</p>` : '';
  const allCard=card('الإجمالي العام','جميع طلبات المناطق — بدون تكرار كارملش',data.rows);
  const zoneAccountingRows=[
    ['بخديدا',data.buckets.bakhdida],
    ['برطلة',data.buckets.bartella],
    ['منطقة المتجر غير محددة',data.buckets.unknown],
  ];
  // Read-only reconciliation: Karamlesh is a delivery destination, not an extra origin.
  const karamleshByOrigin=[
    ['بخديدا',data.karamlesh.filter(row=>reportStoreOriginZoneName(row.store_id,row)==='بخديدا')],
    ['برطلة',data.karamlesh.filter(row=>reportStoreOriginZoneName(row.store_id,row)==='برطلة')],
    ['غير محددة',data.karamlesh.filter(row=>!['بخديدا','برطلة'].includes(reportStoreOriginZoneName(row.store_id,row)))],
  ];
  const zoneCountSum=reportCount(data.buckets.bakhdida)+reportCount(data.buckets.bartella)+reportCount(data.buckets.unknown);
  const zoneCountAudit=zoneCountSum===reportCount(data.rows)
    ? `<p class="muted-cell" role="status">✓ مطابقة أعداد المناطق: ${fmtNumber(zoneCountSum)} طلب، بدون تكرار كارملش.</p>`
    : `<p class="muted-cell" role="alert">⚠ اختلاف في مطابقة أعداد المناطق: ${fmtNumber(zoneCountSum)} مقابل ${fmtNumber(reportCount(data.rows))}. لا تعتمد هذا التقرير للمحاسبة.</p>`;
  // Stage 10: read-only money reconciliation across mutually exclusive origin buckets.
  const zoneMoneyParts=zoneAccountingRows.map(([,rows])=>zoneMoney(rows));
  const summedAmount=zoneMoneyParts.reduce((sum,m)=>sum+m.amount,0);
  const summedFee=zoneMoneyParts.reduce((sum,m)=>sum+m.fee,0);
  const moneyMatches=Number.isFinite(combined.amount)&&Number.isFinite(combined.fee)
    && Number.isFinite(summedAmount)&&Number.isFinite(summedFee)
    && Math.abs(combined.amount-summedAmount)<0.01
    && Math.abs(combined.fee-summedFee)<0.01;
  const zoneMoneyAudit=moneyMatches
    ? `<p class="muted-cell" role="status">✓ مطابقة المبالغ وأجور التوصيل بين إجمالي المناطق والتفصيل، بدون إضافة كارملش مرتين.</p>`
    : `<p class="muted-cell" role="alert">⚠ اختلاف أو قيمة غير صالحة في مطابقة المبالغ أو أجور التوصيل. لا تعتمد الأرقام للمحاسبة قبل التحقق.</p>`;
  const karamleshBreakdown=`<article class="panel" style="margin:14px 0"><div class="panel-head"><div><span>تفصيل إضافي للعرض فقط — لا يُضاف للإجمالي العام</span><h3>توصيل كارملش حسب منطقة المتجر</h3></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>منطقة المتجر</th><th>طلبات كارملش</th><th>أجور توصيل كارملش</th></tr></thead><tbody>${karamleshByOrigin.map(([name,rows])=>`<tr><td>${escapeHtml(name)}</td><td>${fmtNumber(reportCount(rows))}</td><td>${fmtMoney(zoneMoney(rows).fee)}</td></tr>`).join('')}</tbody></table></div><p class="muted-cell">هذا تفصيل فرعي للطلبات نفسها، وليس إيراداً إضافياً أو صافي ربح.</p></article>`;
  const accountingTable=`<article class="panel" style="margin:14px 0"><div class="panel-head"><div><span>ملخص إداري إضافي — لا يغيّر تقارير المتاجر</span><h3>حسابات المناطق للسنة ${Number(year)}</h3></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>منطقة المتجر</th><th>الطلبات</th><th>المكتملة</th><th>الملغاة</th><th>غير المكتملة</th><th>قيمة الطلبات</th><th>أجور التوصيل</th></tr></thead><tbody>${zoneAccountingRows.map(([label,rows])=>{
    const stats=simpleReportStats(rows);const money=zoneMoney(rows);
    return `<tr><td>${escapeHtml(label)}</td><td>${fmtNumber(stats.total)}</td><td>${fmtNumber(stats.delivered)}</td><td>${fmtNumber(stats.cancelled)}</td><td>${fmtNumber(stats.incomplete)}</td><td>${fmtMoney(money.amount)}</td><td>${fmtMoney(money.fee)}</td></tr>`;
  }).join('')}<tr><th>الإجمالي العام</th><th>${fmtNumber(reportCount(data.rows))}</th><th>${fmtNumber(simpleReportStats(data.rows).delivered)}</th><th>${fmtNumber(simpleReportStats(data.rows).cancelled)}</th><th>${fmtNumber(simpleReportStats(data.rows).incomplete)}</th><th>${fmtMoney(combined.amount)}</th><th>${fmtMoney(combined.fee)}</th></tr></tbody></table></div><p class="muted-cell">كارملش تظهر كمؤشر توصيل منفصل أعلاه، ولا تُضاف كمنطقة متاجر ثالثة. قيمة الطلبات ليست صافي أرباح أو مستحقات مالية. تصنيف الطلبات التاريخية بلا لقطة منطقة قد يتأثر بنقل المتجر.</p></article>`;
  return `${allCard}${auditNotice}${zoneCountAudit}${zoneMoneyAudit}<section class="reports-grid">${card('بخديدا','متاجر منطقة بخديدا',data.buckets.bakhdida)}${card('برطلة','متاجر منطقة برطلة',data.buckets.bartella)}${card('كارملش','توصيل كارملش ضمن الطلب نفسه',data.karamlesh)}${card('غير محددة','طلب بلا منطقة توصيل محفوظة',data.rows.filter(row=>reportSavedDeliveryAreaName(row)==='غير محددة'))}</section>${accountingTable}${karamleshBreakdown}<p class="muted-cell">طلبات كارملش محسوبة ضمن منطقة المتجر، وتظهر هنا كمؤشر توصيل منفصل ولا تُضاف إلى إجمالي المناطق مرة ثانية. تصنيف الطلبات التاريخية حسب منطقة المتجر الحالية يحتاج لقطة منطقة وقت إنشاء الطلب.</p><div class="simple-report-back-row">${filters.map(([id,label])=>`<button type="button" class="${reportsPageState.zoneFilter===id?'primary-btn':'secondary-btn'} compact" data-zone-filter="${id}">${label}</button>`).join('')}</div>`;
}
function renderSimpleReportStoreList(year){
  const root=document.getElementById('simpleReportsRoot');if(!root)return;
  const stores=simpleReportStores(year);
  root.innerHTML=`${renderZoneReportSummary(year)}<section class="simple-report-store-grid">${stores.length?stores.map(store=>`<article class="panel simple-store-report-card"><div class="simple-store-report-main"><div><span class="simple-report-kicker">${escapeHtml(store.zone)}</span><h3>${escapeHtml(store.name||'غير معروف')}</h3><p>إجمالي طلبات ${year}</p></div><strong>${fmtNumber(store.stats.total)} <small>طلب</small></strong></div><button type="button" class="primary-btn simple-open-report" data-simple-store="${escapeHtml(store.id)}" data-simple-year="${year}">فتح التقرير</button></article>`).join(''):`<article class="panel report-empty">لا توجد متاجر لعرضها.</article>`}</section>`;
  root.querySelectorAll('[data-zone-filter]').forEach(btn=>btn.addEventListener('click',()=>{reportsPageState.zoneFilter=btn.dataset.zoneFilter;renderSimpleReportStoreList(year);}));
  root.querySelectorAll('[data-simple-store]').forEach(btn=>btn.addEventListener('click',()=>renderSimpleStoreReport(btn.dataset.simpleStore,Number(btn.dataset.simpleYear))));
}
function renderSimpleStoreReport(storeId,year){
  const root=document.getElementById('simpleReportsRoot');if(!root)return;
  const store=simpleReportStores(year).find(s=>String(s.id)===String(storeId));if(!store)return;
  const rows=simpleReportRowsForStoreYear(storeId,year);const annual=simpleReportStats(rows);const areas=aggregateCount(rows,reportSavedDeliveryAreaName);
  const months=Array.from({length:12},(_,i)=>{
    const monthRows=rows.filter(r=>reportOrderDate(r)?.getMonth()===i);return {index:i,rows:monthRows,stats:simpleReportStats(monthRows)};
  });
  root.innerHTML=`<section class="simple-report-page"><div class="simple-report-back-row"><button type="button" class="secondary-btn compact" id="backToSimpleStores">← كل المتاجر</button><span class="tag">${year}</span></div><article class="panel simple-store-report-header"><span class="simple-report-kicker">${escapeHtml(store.zone||reportStoreOriginZoneName(store.id))}</span><h2>${escapeHtml(store.name||'غير معروف')}</h2></article><article class="panel simple-annual-report"><div class="panel-head"><div><span>التقرير السنوي</span><h3>ملخص سنة ${year}</h3></div></div><div class="simple-report-metrics"><div><span>كل الطلبات</span><b>${fmtNumber(annual.total)}</b></div><div><span>المكتملة</span><b>${fmtNumber(annual.delivered)}</b></div><div><span>الملغاة</span><b>${fmtNumber(annual.cancelled)}</b></div><div><span>غير المكتملة</span><b>${fmtNumber(annual.incomplete)}</b></div></div><div class="report-bars">${reportBarRows(areas,{maxItems:6})}</div></article><section class="simple-months-section"><div class="simple-section-title"><span>التقارير الشهرية</span><h3>الأشهر 1 إلى 12</h3></div><div class="simple-month-grid">${months.map(m=>`<article class="panel simple-month-card"><div><span>شهر ${m.index+1}</span><strong>${fmtNumber(m.stats.total)} <small>طلب</small></strong></div><button type="button" class="secondary-btn compact" data-simple-month="${m.index}" data-simple-store-month="${escapeHtml(store.id)}" data-simple-month-year="${year}">فتح</button></article>`).join('')}</div></section></section>`;
  document.getElementById('backToSimpleStores')?.addEventListener('click',()=>renderSimpleReportStoreList(year));
  root.querySelectorAll('[data-simple-month]').forEach(btn=>btn.addEventListener('click',()=>renderSimpleMonthReport(btn.dataset.simpleStoreMonth,Number(btn.dataset.simpleMonth),Number(btn.dataset.simpleMonthYear))));
  root.scrollIntoView({behavior:'smooth',block:'start'});
}
function renderSimpleMonthReport(storeId,monthIndex,year){
  const root=document.getElementById('simpleReportsRoot');if(!root)return;
  const store=simpleReportStores(year).find(s=>String(s.id)===String(storeId));if(!store)return;
  const rows=simpleReportRowsForStoreYear(storeId,year).filter(r=>reportOrderDate(r)?.getMonth()===monthIndex).sort((a,b)=>(reportOrderDate(b)||0)-(reportOrderDate(a)||0));
  const stats=simpleReportStats(rows);const month=monthIndex+1;const liveRows=rows.filter(r=>!r.archived);
  root.innerHTML=`<section class="simple-report-page"><div class="simple-report-back-row"><button type="button" class="secondary-btn compact" id="backToSimpleStoreReport">← تقرير المتجر</button><span class="tag">${escapeHtml(store.name||'غير معروف')} · ${year}</span></div><article class="panel simple-store-report-header"><span class="simple-report-kicker">${escapeHtml(store.zone||reportStoreOriginZoneName(store.id))}</span><h2>شهر ${month}</h2><p>${escapeHtml(store.name||'غير معروف')}</p></article><div class="simple-report-metrics month-detail-metrics"><div><span>كل الطلبات</span><b>${fmtNumber(stats.total)}</b></div><div><span>المكتملة</span><b>${fmtNumber(stats.delivered)}</b></div><div><span>الملغاة</span><b>${fmtNumber(stats.cancelled)}</b></div><div><span>غير المكتملة</span><b>${fmtNumber(stats.incomplete)}</b></div></div><article class="panel"><div class="panel-head"><div><span>طلبات الشهر</span><h3>${fmtNumber(liveRows.length)} طلب متاح التفاصيل من ${fmtNumber(stats.total)} إجمالاً</h3></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>الطلب</th><th>الحالة</th><th>منطقة التوصيل</th><th>أجرة التوصيل</th><th>القيمة</th><th>التاريخ</th></tr></thead><tbody>${liveRows.length?liveRows.map(r=>`<tr><td>${escapeHtml(String(pick(r,['order_number','id'],'—')))}</td><td>${escapeHtml(reportStatusLabel(normalizeStatus(pick(r,['status','order_status'],''))))}</td><td>${escapeHtml(reportSavedDeliveryAreaName(r))}</td><td>${fmtMoney(Number(r.delivery_fee||0))}</td><td>${fmtMoney(reportOrderAmount(r))}</td><td>${reportOrderDate(r)?fmtDate(reportOrderDate(r)):'—'}</td></tr>`).join(''):'<tr><td colspan="6" class="muted-cell">لا توجد تفاصيل طلبات متاحة في هذا الشهر.</td></tr>'}</tbody></table></div></article></section>`;
  document.getElementById('backToSimpleStoreReport')?.addEventListener('click',()=>renderSimpleStoreReport(storeId,year));
  root.scrollIntoView({behavior:'smooth',block:'start'});
}
async function renderReportsPage(requestedYear=null,knownYears=null){
  const isCurrent=beginAdminPageRead('reports');
  const content=document.getElementById('content');content.innerHTML=`<section class="loading-panel"><div class="spinner"></div><h2>جارٍ تجهيز تقارير المتاجر...</h2><p>يتم تحميل الطلبات وحساب التقرير الشهري والسنوي لكل متجر.</p></section>`;
  const r=await loadReportsData(requestedYear,knownYears,isCurrent);if(!isCurrent())return;if(!r.ok){content.innerHTML=`<section class="empty-state"><div class="empty-icon">📊</div><span class="pill">إدارة هلا طلب</span><h2>تعذر تحميل التقارير</h2><p>${escapeHtml(r.error||'خطأ غير معروف')}</p><p>تأكد من تنفيذ SQL ربط التقارير ومن صلاحية القراءة.</p></section>`;return;}
  reportsPageState.orders=r.orders;reportsPageState.stores=r.stores;reportsPageState.profiles=r.profiles;reportsPageState.zones=r.zones;reportsPageState.areas=r.areas;reportsPageState.dateField=r.dateField;
  const years=r.years||monthlyReportYears(r.orders);const selected=r.year??(years[0]||new Date().getFullYear());
  content.innerHTML=`<section class="dashboard-hero simple-reports-hero"><div><span class="pill">إدارة هلا طلب</span><h2>تقارير المتاجر</h2><p>كل متجر له تقرير مستقل. افتح المتجر لمشاهدة التقرير السنوي ثم افتح أي شهر لمشاهدة طلباته.</p></div><label class="simple-report-year">السنة<select id="simpleReportYear">${years.map(y=>`<option value="${y}" ${y===selected?'selected':''}>${y}</option>`).join('')}</select></label></section><div id="simpleReportsRoot"></div>`;
  document.getElementById('simpleReportYear')?.addEventListener('change',e=>{const year=Number(e.target.value);if(r.years)renderReportsPage(year,r.years);else renderSimpleReportStoreList(year);});
  renderSimpleReportStoreList(selected);
}


// إدارة هلا طلب — System Management (integrated; no dynamic import)
let systemSupportRealtimeChannel = null;
let systemSupportRealtimeTimer = null;
let systemSupportRealtimeRetryTimer = null;
let systemSupportRealtimeSafetyTimer = null;
let systemSupportRealtimeStatus = 'idle';

const systemPageState = {
  tab: 'home',
  categories: [], clientCategories: [], coupons: [], platformCoupons: [], couponSettlements: [], promotions: [], platformOffers: [], support: [], partnerSupport: [], pinResets: [], phoneVerifications: [], commissions: [], subscriptions: [], settings: [], audit: [], stores: [],
  categoryTable: null, clientCategoryTable: null, couponTable: null, platformCouponTable: null, promotionTable: null, supportTable: null, partnerSupportTable: null, pinResetTable: null, phoneVerificationTable: null,
  offerFilter: 'all', offerSearch: '', editingPlatformCouponId:null, editingPlatformOfferId:null, settlementFilter:'all', settlementSearch:'',
  categorySearch:'', categoryStoreFilter:'all', categoryStatusFilter:'all', editingCategoryId:null,
  clientCategorySearch:'', clientCategoryStatusFilter:'all', editingClientCategoryId:null,
  financeSearch:'', financeStoreFilter:'all', financeStatusFilter:'all', editingCommissionId:null, editingSubscriptionId:null,
  pinPartnerFilter:'all', securityHistory:{},
};
const SYSTEM_TABS = [
  ['overview','نظرة عامة'], ['home-groups','مجموعات الصفحة الرئيسية'], ['client-categories','تصنيفات العميل'], ['categories','أقسام منتجات المتاجر'], ['offers','الكوبونات والعروض'], ['external-ads','إعلانات الروابط الخارجية'],
  ['finance','العمولات والاشتراكات'], ['christmas','الكريسماس'], ['customer-update','تحديث تطبيق العميل'], ['pin-customers','استرجاع PIN العملاء'], ['phone-verification','تأكيد أرقام العملاء'], ['pin-partners','استرجاع PIN الشركاء'], ['support','الدعم'], ['settings','إعدادات النظام'], ['audit','سجل العمليات']
];
const SYSTEM_GROUPS = [
  {id:'accounts', title:'العملاء والحسابات', icon:'users', description:'تأكيد الأرقام، استرجاع الحسابات والدعم', tools:[
    ['phone-verification','phone'],['pin-customers','lock'],['pin-partners','lock'],['support','support'],['customer-update','update']]},
  {id:'content', title:'المتاجر والمحتوى', icon:'stores', description:'تنظيم المتاجر وتصنيفات التطبيق والعمولات', tools:[
    ['home-groups','grid'],['client-categories','list'],['categories','list'],['finance','finance']]},
  {id:'marketing', title:'التسويق والحملات', icon:'marketing', description:'السحوبات والجوائز والإعلانات وإشعارات العملاء', tools:[
    ['draws','gift','سحوبات هلا طلب','draws.html'],['prize-contests','gift','المسابقات والجوائز','prize-contests.html'],['video-campaigns','video','إعلانات الفيديو','video-campaigns.html'],['teaser-ads','marketing','الإعلانات التشويقية','teaser-ads.html'],['customer-campaigns','bell','إرسال إشعارات للعملاء','customer-campaigns.html'],['offers','gift'],['external-ads','link'],['christmas','season']]},
  {id:'operations', title:'النظام والإعدادات', icon:'system', description:'متابعة المنصة وإعداداتها وتخصيص السائقين', tools:[
    ['overview','monitor'],['settings','system'],['audit','list']]},
];
function systemToolGroup(tab){return SYSTEM_GROUPS.find(g=>g.tools.some(t=>t[0]===tab));}
function systemToolTitle(tab){return SYSTEM_TABS.find(t=>t[0]===tab)?.[1]||tab;}
function systemNavCard({id,icon,title,description='',href}){
  const body=`<span class="admin-hub-icon">${adminNavIcon(icon)}</span><span class="admin-hub-card-text"><strong>${escapeHtml(title)}</strong>${description?`<small>${escapeHtml(description)}</small>`:''}</span><span class="admin-hub-arrow">${adminNavIcon('arrow')}</span>`;
  return href?`<a class="admin-hub-card" href="./${href}">${body}</a>`:`<button type="button" class="admin-hub-card" data-system-tab="${id}">${body}</button>`;
}
function systemSectionHeader(title,description,back,backLabel){return `<header class="admin-hub-header"><div><span class="admin-hub-kicker">هلا طلب / إدارة النظام</span><h2>${escapeHtml(title)}</h2>${description?`<p>${escapeHtml(description)}</p>`:''}</div>${back?`<button type="button" class="admin-hub-back" data-system-tab="${back}">${adminNavIcon('back')}${escapeHtml(backLabel)}</button>`:''}</header>`;}
function renderSystemDirectory(group){
  const content=document.getElementById('content');
  content.innerHTML=`<div class="admin-hub">${systemSectionHeader(group?group.title:'إدارة النظام',group?group.description:'اختر القسم للوصول إلى أدوات الإدارة.',group?'home':null,'إدارة النظام')}<div class="admin-hub-grid ${group?'admin-hub-tools':''}">${group?group.tools.map(([id,icon,title,href])=>systemNavCard({id,icon,title:title||systemToolTitle(id),href})).join(''):SYSTEM_GROUPS.map(g=>systemNavCard({...g})).join('')}</div></div>`;
  wireSystemTabs();
}
async function systemSafeRows(table, limit=5000) {
  try {
    const { data, error } = await supabase.from(table).select('*').limit(limit);
    return error ? { ok:false, rows:[], error:error.message } : { ok:true, rows:data || [] };
  } catch (e) { return { ok:false, rows:[], error:String(e) }; }
}
async function systemFirstRows(list) {
  for (const table of list) {
    const r = await systemSafeRows(table);
    if (r.ok) return { ...r, table };
  }
  return { ok:false, rows:[], table:null };
}
// Read all phone verification requests in deterministic, newest-first pages.
// A single un-ordered .limit(5000) is capped by Supabase and hides new requests.
function securityRequestKey(r,kind){
  // Keep different account roles independent. Prefer the registered account ID.
  const role=kind==='pin'?String(r.account_role||''): 'customer';
  const identity=r.auth_user_id?`user:${r.auth_user_id}`:r.phone_e164?`phone:${normalizePhoneForWhatsApp(r.phone_e164)}`:`id:${r.id}`;
  return `${role}:${identity}`;
}
function latestSecurityRequests(rows,kind){
  const sorted=[...rows].sort((a,b)=>(Date.parse(b.requested_at)||0)-(Date.parse(a.requested_at)||0)||String(b.id).localeCompare(String(a.id)));
  const seen=new Set();
  return sorted.filter(r=>{const key=securityRequestKey(r,kind);if(seen.has(key))return false;seen.add(key);return true;});
}
function pendingSecurityRequests(rows,kind){
  return latestSecurityRequests(rows,kind).filter(r=>String(r.status).toLowerCase()==='pending' && !r.issued_at);
}
async function readSecurityRequestRows(kind){
  const table=kind==='pin'?'phone_pin_reset_requests':'customer_phone_verification_requests';
  const fields='id,auth_user_id,phone_e164,status,requested_at,issued_at,code_expires_at'+(kind==='pin'?',account_role':'');
  const size=500, all=[];
  try{
    for(let offset=0;;offset+=size){
      const {data,error}=await supabase.from(table).select(fields).order('requested_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+size-1);
      if(error)throw Error(error.message);
      const rows=data||[];all.push(...rows);
      if(rows.length<size)return {ok:true,rows:all,table};
    }
  }catch(e){return {ok:false,rows:[],table,error:e.message||String(e)};}
}
let securityReadQueue=Promise.resolve();
function loadSecuritySnapshot(){
  // Serialize snapshots so a stale response cannot overwrite newer state.
  const run=async()=>{
    const [pin,phone]=await Promise.all([readSecurityRequestRows('pin'),readSecurityRequestRows('phone')]);
    for(const [r,rowsKey,tableKey,errorKey] of [[pin,'pinResets','pinResetTable','pinResetLoadError'],[phone,'phoneVerifications','phoneVerificationTable','phoneVerificationLoadError']]){
      systemPageState[errorKey]=r.ok?'':r.error;
      if(r.ok){systemPageState[rowsKey]=r.rows;systemPageState[tableKey]=r.table;}
    }
    return {pin,phone};
  };
  const result=securityReadQueue.then(run,run);
  securityReadQueue=result.catch(()=>{});
  return result;
}
async function loadSystemSecurityRequests(tab){await loadAdminNotifications();}
// Tool-scoped reads, including after save. No unrelated finance, support or offers fetches.
async function loadSystemData(tab=systemPageState.tab) {
  const keys={
    'home-groups':['clientCategories','stores','homeMappings','homeOrder'],
    'client-categories':['clientCategories','homeMappings'],
    'categories':['categories','stores'],
    'offers':['coupons','platformCoupons','couponSettlements','promotions','stores'],
    'finance':['commissions','subscriptions','stores'],
    'settings':['settings','stores'],
    'audit':['audit','stores'],
    'overview':['categories','clientCategories','coupons','promotions','support','settings']
  }[tab]||[];
  const readers={
    categories:()=>systemFirstRows(['product_categories','store_categories']),
    clientCategories:()=>systemFirstRows(['system_categories']),
    coupons:()=>systemFirstRows(['coupons']),
    platformCoupons:()=>systemFirstRows(['platform_coupon_campaigns']),
    couponSettlements:()=>systemFirstRows(['platform_coupon_settlements']),
    promotions:()=>systemFirstRows(['store_promotions','promotions']),
    support:()=>systemFirstRows(['customer_support_conversations','support_tickets']),
    commissions:()=>systemSafeRows('admin_commission_rules'),
    subscriptions:()=>systemSafeRows('admin_subscriptions'),
    settings:()=>systemSafeRows('admin_system_settings'),
    audit:()=>systemSafeRows('admin_audit_log',1000),
    stores:()=>systemSafeRows('stores'),
    homeMappings:()=>loadHomeGroupMappings(),
    homeOrder:()=>supabase.from('home_store_group_store_orders').select('store_id,sort_order').limit(5000)
  };
  const generation=adminPageReadGeneration;
  const results=Object.fromEntries(await Promise.all(keys.map(async key=>[key,await readers[key]()] )));
  if(generation!==adminPageReadGeneration||tab!==systemPageState.tab)return;
  const tables={categories:'categoryTable',clientCategories:'clientCategoryTable',coupons:'couponTable',platformCoupons:'platformCouponTable',promotions:'promotionTable',support:'supportTable'};
  for(const [key,result] of Object.entries(results)){
    if(key==='homeMappings'||key==='homeOrder')continue;
    systemPageState[key]=result.rows||[];
    if(tables[key])systemPageState[tables[key]]=result.table||null;
  }
  if(results.promotions)systemPageState.platformOffers=systemPageState.promotions.filter(r=>String(r.source||'').toLowerCase()==='admin');
  if(results.homeOrder){
    const orderMap=new Map((results.homeOrder.data||[]).map(r=>[String(r.store_id),Number(r.sort_order)]));
    systemPageState.stores=systemPageState.stores.map(st=>({...st,_home_store_order:orderMap.get(String(st.id))??null}));
  }
  // Do not show a default/off setting as if it were confirmed when reading fails.
  if(results.settings&&!results.settings.ok)throw Error(results.settings.error||'تعذر قراءة إعدادات النظام');
}

function systemBool(value) { return value === true || value === 1 || String(value).toLowerCase() === 'true'; }
function systemShort(value) { const s=String(value || '—'); return s.length>14 ? `${s.slice(0,8)}…${s.slice(-4)}` : s; }
function systemStoreName(id) {
  if (!id) return 'عام';
  const row = systemPageState.stores.find((x) => String(x.id) === String(id));
  return row && row.name ? row.name : systemShort(id);
}
function systemSetting(key, fallback='') {
  const row = systemPageState.settings.find((x) => x.setting_key === key);
  return row && row.setting_value !== undefined && row.setting_value !== null ? row.setting_value : fallback;
}
function systemSourceCard(label,count,table,icon) {
  return `<article class="system-source-card"><div class="system-source-icon">${icon}</div><div><span>${label}</span><strong>${fmtNumber(count)}</strong><small>بيانات مرتبطة ومحدّثة</small></div></article>`;
}
function renderSystemOverview() {
  const driverApprovalRaw=String(systemSetting('driver_approval_required','false')).toLowerCase();
  const driverApprovalRequired=['true','1','yes','on'].includes(driverApprovalRaw);
  return `<section class="panel driver-signup-quick-control">
    <div class="panel-head"><div><span>تحكم سريع</span><h3>تسجيل السائقين</h3></div><span class="status-chip ${driverApprovalRequired?'status-pending':'status-ready'}">${driverApprovalRequired?'موافقة الإدارة مطلوبة':'مفتوح مباشرة'}</span></div>
    <p>${driverApprovalRequired?'أي سائق جديد يبقى قيد المراجعة حتى توافق الإدارة عليه.':'أي سائق جديد يدخل مباشرة بعد إكمال التسجيل.'}</p>
    <div class="inline-actions"><button type="button" class="${driverApprovalRequired?'secondary-btn':'primary-btn'} compact" id="overviewDriverApprovalToggle" data-driver-approval-toggle="${driverApprovalRequired?'false':'true'}">${driverApprovalRequired?'فتح التسجيل المباشر':'تفعيل موافقة الإدارة'}</button><button type="button" class="secondary-btn compact" id="openSystemSettingsFromOverview">فتح كل إعدادات النظام</button></div>
    <div id="overviewDriverApprovalMessage"></div>
  </section>
  <section class="system-overview-grid">
    ${systemSourceCard('تصنيفات العميل',systemPageState.clientCategories.length,systemPageState.clientCategoryTable,'🏠')}
    ${systemSourceCard('أقسام المنتجات',systemPageState.categories.length,systemPageState.categoryTable,'🗂')}
    ${systemSourceCard('الكوبونات',systemPageState.coupons.length,systemPageState.couponTable,'🎟')}
    ${systemSourceCard('العروض',systemPageState.promotions.length,systemPageState.promotionTable,'🏷')}
    ${systemSourceCard('محادثات الدعم',systemPageState.support.length,systemPageState.supportTable,'🎧')}
  </section><article class="panel system-intro polish4-simple"><div class="panel-head"><div><span>إدارة هلا طلب</span><h3>إدارة المنصة بشكل مبسّط</h3></div><span class="dot online"></span></div><p>من هنا تراجع أقسام منتجات المتاجر، الكوبونات والعروض، الدعم وإعدادات المنصة. الأدوات المالية المتقدمة محفوظة في تبويب مستقل للاستخدام عند الحاجة مستقبلًا.</p></article>`;
}
function wireSystemOverview(){
  document.getElementById('openSystemSettingsFromOverview')?.addEventListener('click',()=>{
    openSystemSection('settings');
  });
  document.getElementById('overviewDriverApprovalToggle')?.addEventListener('click',async e=>{
    const value=e.currentTarget.dataset.driverApprovalToggle;
    const enabling=value==='true';
    const message=enabling
      ? 'بعد التفعيل، أي سائق جديد سيبقى قيد المراجعة حتى توافق الإدارة. السائقون المقبولون سابقًا يستمرون طبيعيًا. هل تريد المتابعة؟'
      : 'فتح تسجيل السائقين مباشرة؟ السائق الجديد سيدخل فور إكمال التسجيل بدون انتظار موافقة الإدارة.';
    if(!confirm(message))return;
    const box=document.getElementById('overviewDriverApprovalMessage');
    if(box)box.innerHTML='<div class="alert info">جارٍ حفظ الإعداد...</div>';
    if(await updateSystemSettingValue('driver_approval_required',value)){
      await systemAudit(enabling?'enable_driver_approval':'disable_driver_approval','system_setting','driver_approval_required',{value});
      renderSystemTab();
    }else if(box){box.innerHTML='<div class="alert error">تعذر حفظ الإعداد.</div>';}
  });
}

let HOME_GROUP_OPTIONS=[];
function homeGroupSelector(selected){return `<option value="">اختر المجموعة الرئيسية</option>`+HOME_GROUP_OPTIONS.map(([id,label])=>`<option value="${id}" ${selected===id?'selected':''}>${label}</option>`).join('');}
async function loadHomeGroupMappings(){
  const generation=adminPageReadGeneration;
  const [groupsResult,mappingsResult]=await Promise.all([
    supabase.from('home_store_groups').select('id,title_ar,sort_order').order('sort_order',{ascending:true}),
    supabase.from('home_store_group_categories').select('category_id,group_id')
  ]);
  if(generation!==adminPageReadGeneration)return;
  if(groupsResult.error){HOME_GROUP_OPTIONS=[];systemPageState.homeGroupsError=groupsResult.error.message;systemPageState.homeGroupMappings={};return;}
  HOME_GROUP_OPTIONS=(groupsResult.data||[]).map(g=>[String(g.id),String(g.title_ar)]);
  const {data,error}=mappingsResult;
  if(error){systemPageState.homeGroupMappings={};systemPageState.homeGroupsError=error.message;return;}
  systemPageState.homeGroupMappings=Object.fromEntries((data||[]).map(r=>[String(r.category_id),r.group_id]));
  systemPageState.homeGroupsError=null;
}
// NOTE 2: standalone home-group management. Does not modify legacy categories or store order.
function renderHomeGroupsManagement(){
  if(systemPageState.homeGroupsError || !HOME_GROUP_OPTIONS.length) return `<section class="panel"><h3>مجموعات الصفحة الرئيسية</h3><div class="alert warning">المجموعات الجديدة غير مفعلة في Supabase بعد. لا يمكن الحفظ قبل تشغيل SQL المعتمد. ${escapeHtml(systemPageState.homeGroupsError||'')}</div></section>`;
  const mappings=systemPageState.homeGroupMappings||{};
  const categories=systemPageState.clientCategories||[];
  const stores=systemPageState.stores||[];
  const selected=systemPageState.homeGroupSelected||HOME_GROUP_OPTIONS[0][0];
  const groupCards=HOME_GROUP_OPTIONS.map(([id,name])=>`<button type="button" class="system-tab ${id===selected?'active':''}" data-home-group-select="${escapeHtml(id)}">${escapeHtml(name)} (${categories.filter(c=>String(mappings[String(c.id)]||'')===id).length} تصنيف)</button>`).join('');
  const categoryRows=categories.map(c=>`<tr><td>${escapeHtml(clientCategoryName(c))}</td><td><select data-home-category="${escapeHtml(String(c.id))}">${homeGroupSelector(mappings[String(c.id)]||'')}</select></td><td><button type="button" class="secondary-btn compact" data-home-category-save="${escapeHtml(String(c.id))}">حفظ المجموعة</button></td></tr>`).join('');
  const eligible=stores.filter(st=>String(mappings[String(st.system_category_id)]||'other')===selected);
  const storeRows=eligible.sort((a,b)=>Number(a._home_store_order??999999)-Number(b._home_store_order??999999)).map(st=>`<tr><td>${escapeHtml(String(st.name_ar||st.name||st.store_name||st.id))}</td><td><input type="number" min="0" step="1" value="${Number(st._home_store_order??0)}" data-home-store-order="${escapeHtml(String(st.id))}" style="width:95px"></td><td><button type="button" class="secondary-btn compact" data-home-store-save="${escapeHtml(String(st.id))}">حفظ الترتيب</button></td></tr>`).join('');
  return `<section class="panel"><div class="system-section-head"><div><h3>مجموعات الصفحة الرئيسية الخمس</h3><p>اختَر المجموعة لكل تصنيف موجود، ثم رتّب متاجر المجموعة. لا حاجة لإضافة المتاجر أو التصنيفات مرة أخرى. الترتيب القديم لا يتغير.</p></div></div><div id="homeGroupMessage" aria-live="polite"></div><div class="system-tabs">${groupCards}</div><h3>تبعية التصنيفات</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>التصنيف الحالي</th><th>المجموعة الرئيسية</th><th>حفظ</th></tr></thead><tbody>${categoryRows||'<tr><td colspan="3">لا توجد تصنيفات</td></tr>'}</tbody></table></div><h3>ترتيب المتاجر — ${escapeHtml(HOME_GROUP_OPTIONS.find(g=>g[0]===selected)?.[1]||'')}</h3><p>الأرقام الأقل تظهر أولاً. التصنيفات غير الموزعة تظهر مؤقتاً ضمن «متاجر أخرى» إلى أن تحدد مجموعتها. الرقم 0 يعني ترتيب تلقائي.</p><div class="table-wrap"><table class="data-table"><thead><tr><th>المتجر</th><th>ترتيبه الجديد</th><th>حفظ</th></tr></thead><tbody>${storeRows||'<tr><td colspan="3">لا توجد متاجر مرتبطة بهذه المجموعة بعد</td></tr>'}</tbody></table></div></section>`;
}
function wireHomeGroupsManagement(){
  const msg=document.getElementById('homeGroupMessage');
  document.querySelectorAll('[data-home-group-select]').forEach(b=>b.addEventListener('click',()=>{systemPageState.homeGroupSelected=b.dataset.homeGroupSelect;renderSystemTab();}));
  document.querySelectorAll('[data-home-category-save]').forEach(b=>b.addEventListener('click',async()=>{
    const id=b.dataset.homeCategorySave, select=document.querySelector(`[data-home-category="${id}"]`), group=select?.value;
    if(!group){msg.textContent='اختر مجموعة رئيسية أولاً';return;}
    b.disabled=true;const {error}=await supabase.rpc('admin_set_home_category_group_v1',{p_category_id:id,p_group_id:group});b.disabled=false;
    if(error){msg.textContent='فشل حفظ المجموعة: '+error.message;return;}
    systemPageState.homeGroupMappings[id]=group;await loadSystemData();renderSystemTab();
  }));
  document.querySelectorAll('[data-home-store-save]').forEach(b=>b.addEventListener('click',async()=>{
    const id=b.dataset.homeStoreSave, input=document.querySelector(`[data-home-store-order="${id}"]`), order=Number(input?.value);
    if(!Number.isInteger(order)||order<0){msg.textContent='أدخل رقم ترتيب صحيحاً';return;}
    b.disabled=true;const {error}=await supabase.rpc('admin_set_home_store_order_v1',{p_store_id:id,p_sort_order:order});b.disabled=false;
    if(error){msg.textContent='فشل حفظ الترتيب: '+error.message;return;}
    const st=(systemPageState.stores||[]).find(x=>String(x.id)===id);if(st)st._home_store_order=order;
    await loadSystemData();renderSystemTab();
  }));
}
function clientCategoryName(r){ return pick(r,['name_ar','name','title'],'تصنيف'); }
function clientCategoryActive(r){ return systemBool(pick(r,['is_active','active','enabled'],true)); }
function clientCategoryDisplayStatus(r){
  const raw=String(r?.display_status||'').trim().toLowerCase();
  if(['active','coming_soon','hidden'].includes(raw)) return raw;
  return clientCategoryActive(r)?'active':'hidden';
}
function clientCategoryStatusLabel(r){ const st=clientCategoryDisplayStatus(r); return st==='coming_soon'?'قريبًا':(st==='hidden'?'مخفي':'فعال'); }
function clientCategoryOrder(r){ return Number(pick(r,['sort_order','position','order_index','display_order'],0)||0); }
function filteredClientCategoryRows(){
  const q=String(systemPageState.clientCategorySearch||'').trim().toLowerCase();
  const st=systemPageState.clientCategoryStatusFilter||'all';
  return systemPageState.clientCategories.filter(r=>{
    const status=clientCategoryDisplayStatus(r);
    const matchQ=!q||[clientCategoryName(r),r.name_ku||'',r.name_en||'',r.icon||''].join(' ').toLowerCase().includes(q);
    const matchStatus=st==='all'||st===status;
    return matchQ&&matchStatus;
  }).sort((a,b)=>clientCategoryOrder(a)-clientCategoryOrder(b));
}
function renderClientCategories(){
  if(!systemPageState.clientCategoryTable) return `<section class="empty-state compact-empty"><div class="empty-icon">🏠</div><h3>جدول تصنيفات العميل غير جاهز بعد</h3><p>شغّل ملف SQL الخاص بهذه المرحلة مرة واحدة، ثم اضغط تحديث البيانات.</p></section>`;
  const rows=filteredClientCategoryRows();
  const homeMappings=systemPageState.homeGroupMappings||{};
  const all=systemPageState.clientCategories;
  const editingId=systemPageState.editingClientCategoryId;
  const editing=all.find(r=>String(r.id)===String(editingId||''));
  const editorOpen=!!editingId;
  return `<div class="system-section-head"><div><h3>تصنيفات واجهة العميل</h3><p>هذه هي التصنيفات الرئيسية التي تظهر للعميل مثل مطاعم، بقالة، حلويات وصيدليات. التصنيف الفعّال يصبح متاحًا للتطبيق مباشرة من Supabase.</p></div><button type="button" id="newClientCategory" class="primary-btn compact">＋ إضافة تصنيف جديد</button></div>
  <section class="management-toolbar panel client-category-toolbar"><label class="search-box">🔎<input id="clientCategorySearch" type="search" value="${escapeHtml(systemPageState.clientCategorySearch||'')}" placeholder="ابحث باسم التصنيف..."></label><label>الحالة<select id="clientCategoryStatusFilter"><option value="all" ${systemPageState.clientCategoryStatusFilter==='all'?'selected':''}>كل الحالات</option><option value="active" ${systemPageState.clientCategoryStatusFilter==='active'?'selected':''}>فعال</option><option value="coming_soon" ${systemPageState.clientCategoryStatusFilter==='coming_soon'?'selected':''}>قريبًا</option><option value="hidden" ${systemPageState.clientCategoryStatusFilter==='hidden'?'selected':''}>مخفي</option></select></label><button type="button" class="secondary-btn compact" id="resetClientCategoryFilters">إعادة الضبط</button></section>
  <article class="panel category-editor" id="clientCategoryEditor" ${editorOpen?'':'hidden'}><div class="panel-head"><div><span>${editing?'تعديل التصنيف':'تصنيف جديد'}</span><h3>${editing?'تعديل تصنيف العميل':'إضافة تصنيف جديد'}</h3></div>${editing?'<span class="tag status-pending">وضع التعديل</span>':''}</div><form id="clientCategoryForm" class="category-create-form" autocomplete="off"><div class="settings-form-grid category-form-grid">
  <div class="category-field"><label for="clientCategoryNameAr">الاسم بالعربية <span class="required-mark">*</span></label><input id="clientCategoryNameAr" type="text" required value="${escapeHtml(editing?clientCategoryName(editing):'')}" placeholder="مثال: مطاعم"></div>
  <div class="category-field"><label for="clientCategoryNameKu">الاسم بالكردية</label><input id="clientCategoryNameKu" type="text" value="${escapeHtml(editing?.name_ku||'')}" placeholder="اختياري"></div>
  <div class="category-field"><label for="clientCategoryNameEn">الاسم بالإنجليزية</label><input id="clientCategoryNameEn" type="text" value="${escapeHtml(editing?.name_en||'')}" placeholder="Restaurants"></div>
  <div class="category-field"><label for="clientCategoryIcon">الأيقونة</label><input id="clientCategoryIcon" type="text" value="${escapeHtml(editing?.icon||'')}" placeholder="مثال: 🍔"><small class="field-hint">يمكنك لصق Emoji مباشرة مثل 🍔 🛒 🍰 ☕ 💐</small></div>
  <div class="category-field category-image-field"><label>صورة التصنيف</label><div class="category-image-upload-row"><input id="clientCategoryImageFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"><button type="button" id="uploadClientCategoryImage" class="secondary-btn compact">⬆ رفع صورة</button></div><input id="clientCategoryImage" type="url" value="${escapeHtml(editing?.image_url||'')}" placeholder="يُملأ الرابط تلقائيًا بعد رفع الصورة"><small class="field-hint">اختر الصورة من الجهاز، وسيتم رفعها إلى Supabase Storage وحفظ الرابط تلقائيًا.</small>${editing?.image_url?`<div class="category-image-preview"><img src="${escapeHtml(editing.image_url)}" alt="صورة التصنيف"></div>`:''}</div>
  <div class="category-field"><label for="clientCategoryColor">اللون</label><input id="clientCategoryColor" type="text" value="${escapeHtml(editing?.color_hex||'#FF7A00')}" placeholder="#FF7A00"></div>
  <div class="category-field"><label for="clientCategoryHomeGroup">المجموعة الرئيسية للصفوف الخمسة *</label><select id="clientCategoryHomeGroup" required>${homeGroupSelector(editing?homeMappings[String(editing.id)]:'')}</select></div>
  <div class="category-field"><label for="clientCategoryOrder">الترتيب</label><input id="clientCategoryOrder" type="number" min="1" step="1" value="${escapeHtml(String(editing?clientCategoryOrder(editing):all.length+1))}"></div>
  <div class="category-field"><label for="clientCategoryDisplayStatus">حالة الظهور <strong style="color:#ff6b00">(جديد)</strong></label><select id="clientCategoryDisplayStatus"><option value="active" ${!editing||clientCategoryDisplayStatus(editing)==='active'?'selected':''}>فعال</option><option value="coming_soon" ${editing&&clientCategoryDisplayStatus(editing)==='coming_soon'?'selected':''}>قريبًا — يظهر وغير قابل للدخول</option><option value="hidden" ${editing&&clientCategoryDisplayStatus(editing)==='hidden'?'selected':''}>مخفي</option></select></div></div>
  <div class="category-actions"><button id="saveClientCategory" type="submit" class="primary-btn compact">${editing?'✓ حفظ التعديل':'＋ حفظ التصنيف'}</button><button id="cancelClientCategory" type="button" class="secondary-btn compact">إلغاء</button><span id="clientCategoryMessage" class="panel-note" aria-live="polite"></span></div></form></article>
  <div class="table-wrap"><table class="data-table"><thead><tr><th>التصنيف</th><th>الصورة</th><th>الترجمة</th><th>الأيقونة</th><th>الحالة</th><th>الترتيب</th><th>الإجراءات</th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr><td><strong>${escapeHtml(clientCategoryName(r))}</strong><br><small class="muted-cell">ID ثابت: ${escapeHtml(String(r.id).slice(0,8))}…</small></td><td>${r.image_url?`<img src="${escapeHtml(r.image_url)}?admin_preview=${Date.now()}" alt="صورة ${escapeHtml(clientCategoryName(r))}" style="width:52px;height:52px;object-fit:cover;border-radius:14px;border:1px solid var(--border-color);">`:'—'}</td><td><small>${escapeHtml(r.name_ku||'—')} / ${escapeHtml(r.name_en||'—')}</small></td><td>${escapeHtml(r.icon||'—')}</td><td><span class="status-chip ${clientCategoryDisplayStatus(r)==='active'?'status-ready':(clientCategoryDisplayStatus(r)==='coming_soon'?'status-pending':'status-cancelled')}">${clientCategoryStatusLabel(r)}</span></td><td>${clientCategoryOrder(r)}</td><td><div class="inline-actions wrap-actions"><button class="primary-btn tiny" data-client-category-edit="${escapeHtml(String(r.id))}">✏ تعديل</button><button class="danger-btn tiny" data-client-category-delete="${escapeHtml(String(r.id))}">حذف</button></div></td></tr>`).join(''):`<tr><td colspan="7" class="muted-cell">لا توجد تصنيفات بعد. اضغط «إضافة تصنيف جديد».</td></tr>`}</tbody></table></div>`;
}
function openNewClientCategory(){ systemPageState.editingClientCategoryId='__new__'; renderSystemTab(); setTimeout(()=>document.getElementById('clientCategoryNameAr')?.focus(),30); }

async function optimizeCategoryImage(file){
  // Stage 39: compress public category artwork before upload so Client loads it faster.
  // Animated GIFs stay untouched because Canvas would remove animation.
  if(!file || file.type==='image/gif') return file;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)) return file;
  try{
    const bitmap=await createImageBitmap(file);
    // Keep the exact artwork and aspect ratio: only downscale + compress, never crop.
    const maxSide=160;
    const scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
    const width=Math.max(1,Math.round(bitmap.width*scale));
    const height=Math.max(1,Math.round(bitmap.height*scale));
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{alpha:true});
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(bitmap,0,0,width,height);bitmap.close?.();
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.52));
    if(!blob) return file;
    if(scale===1 && blob.size>=file.size) return file;
    const base=(file.name||'category').replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]+/g,'_')||'category';
    return new File([blob],`${base}.webp`,{type:'image/webp',lastModified:Date.now()});
  }catch(_){return file;}
}

async function uploadClientCategoryImage(){
  const fileInput=document.getElementById('clientCategoryImageFile');
  const urlInput=document.getElementById('clientCategoryImage');
  const msg=document.getElementById('clientCategoryMessage');
  const originalFile=fileInput?.files?.[0];
  if(!originalFile){if(msg)msg.textContent='اختر صورة من الجهاز أولًا.';return;}
  if(originalFile.size>8*1024*1024){if(msg)msg.textContent='حجم الصورة الأصلي يجب ألا يتجاوز 8 MB.';return;}
  const allowed=['image/png','image/jpeg','image/webp','image/gif'];
  if(!allowed.includes(originalFile.type)){if(msg)msg.textContent='الصيغة غير مدعومة. استخدم PNG أو JPG أو WEBP أو GIF.';return;}
  if(msg)msg.textContent='جارٍ تحسين الصورة ورفعها...';
  const file=await optimizeCategoryImage(originalFile);
  const {data:{user},error:userError}=await supabase.auth.getUser();
  if(userError||!user){if(msg)msg.textContent='تعذر التحقق من حساب الإدارة. سجل الدخول من جديد.';return;}
  const ext=(file.name.split('.').pop()||'webp').toLowerCase().replace(/[^a-z0-9]/g,'')||'webp';
  const path=`${user.id}/${Date.now()}_${Math.random().toString(36).slice(2,9)}.${ext}`;
  const {error:uploadError}=await supabase.storage.from('system-category-images').upload(path,file,{cacheControl:'31536000',upsert:false,contentType:file.type});
  if(uploadError){if(msg)msg.textContent='تعذر رفع الصورة: '+uploadError.message;return;}
  const {data:publicData}=supabase.storage.from('system-category-images').getPublicUrl(path);
  const publicUrl=publicData?.publicUrl||'';
  if(!publicUrl){if(msg)msg.textContent='تم الرفع لكن تعذر إنشاء رابط الصورة.';return;}
  if(urlInput)urlInput.value=publicUrl;
  const holder=document.querySelector('.category-image-preview');
  if(holder){holder.innerHTML=`<img src="${escapeHtml(publicUrl)}?admin_preview=${Date.now()}" alt="صورة التصنيف">`;}

  const editId=systemPageState.editingClientCategoryId;
  const saved=Math.max(0,originalFile.size-file.size);
  const sizeNote=saved>0?` (${Math.round(originalFile.size/1024)}KB ← ${Math.round(file.size/1024)}KB)`:'';
  if(editId && editId!=='__new__') {
    const {error:saveImageError}=await supabase.rpc('admin_update_system_category_image_v1',{p_id:editId,p_image_url:publicUrl});
    if(saveImageError){if(msg)msg.textContent='تم رفع الصورة، لكن تعذر حفظ رابطها: '+saveImageError.message;return;}
    if(msg)msg.textContent=`تم تحسين الصورة وحفظها للتصنيف ✓${sizeNote}`;
    await loadSystemData();
  } else if(msg) {
    msg.textContent=`تم تحسين الصورة ورفعها ✓${sizeNote} وسيُحفظ رابطها عند حفظ التصنيف.`;
  }
}

async function saveClientCategory(){
  const msg=document.getElementById('clientCategoryMessage');
  const nameAr=document.getElementById('clientCategoryNameAr')?.value.trim()||'';
  if(!nameAr){if(msg)msg.textContent='اكتب اسم التصنيف بالعربية.';return;}
  const editId=systemPageState.editingClientCategoryId;
  const status=document.getElementById('clientCategoryDisplayStatus')?.value||'active';
  const groupId=document.getElementById('clientCategoryHomeGroup')?.value||'';
  if(!HOME_GROUP_OPTIONS.some(([id])=>id===groupId)){if(msg)msg.textContent='اختر المجموعة الرئيسية أولاً.';return;}
  // Do not save the legacy category if the new mapping storage is unavailable.
  if(systemPageState.homeGroupsError){if(msg)msg.textContent='ربط المجموعات غير جاهز في Supabase؛ لم يُحفظ التصنيف: '+systemPageState.homeGroupsError;return;}

  const args={
    p_id:editId&&editId!=='__new__'?editId:null,
    p_name_ar:nameAr,
    p_name_ku:document.getElementById('clientCategoryNameKu')?.value.trim()||null,
    p_name_en:document.getElementById('clientCategoryNameEn')?.value.trim()||null,
    p_icon:document.getElementById('clientCategoryIcon')?.value.trim()||null,
    p_image_url:document.getElementById('clientCategoryImage')?.value.trim()||null,
    p_color_hex:document.getElementById('clientCategoryColor')?.value.trim()||'#FF7A00',
    p_sort_order:Math.max(1,Number(document.getElementById('clientCategoryOrder')?.value||1)),
    p_display_status:status
  };
  if(msg)msg.textContent='جارٍ الحفظ...';
  // One database transaction: category + home group either both commit or both roll back.
  const {data,error}=await supabase.rpc('admin_save_system_category_with_home_group_v1',{
    ...args,p_group_id:groupId
  });
  if(error){if(msg)msg.textContent='تعذر حفظ التصنيف والمجموعة: '+error.message;return;}
  const categoryId=String(data||'');
  if(!categoryId){if(msg)msg.textContent='لم يرجع معرّف التصنيف؛ لم يتم تأكيد الحفظ.';return;}
  await systemAudit(editId&&editId!=='__new__'?'edit_client_category':'create_client_category','system_category',data||editId||nameAr,{name_ar:nameAr,display_status:status,sort_order:args.p_sort_order});
  systemPageState.editingClientCategoryId=null;await loadSystemData();renderSystemTab();
}
async function toggleClientCategory(id,current){const {error}=await supabase.rpc('admin_set_system_category_active',{p_id:id,p_is_active:!current});if(error){alert('تعذر تحديث التصنيف: '+error.message);return;}await loadSystemData();renderSystemTab();}
async function deleteClientCategory(id){if(!confirm('حذف هذا التصنيف من واجهة العميل؟'))return;const {error}=await supabase.rpc('admin_delete_system_category',{p_id:id});if(error){alert('تعذر حذف التصنيف: '+error.message);return;}await loadSystemData();renderSystemTab();}
function wireClientCategories(){
  document.getElementById('newClientCategory')?.addEventListener('click',openNewClientCategory);
  document.getElementById('clientCategoryForm')?.addEventListener('submit',e=>{e.preventDefault();saveClientCategory();});
  document.getElementById('uploadClientCategoryImage')?.addEventListener('click',uploadClientCategoryImage);
  document.getElementById('cancelClientCategory')?.addEventListener('click',()=>{systemPageState.editingClientCategoryId=null;renderSystemTab();});
  document.getElementById('clientCategorySearch')?.addEventListener('input',e=>{systemPageState.clientCategorySearch=e.target.value;renderSystemTab();});
  document.getElementById('clientCategoryStatusFilter')?.addEventListener('change',e=>{systemPageState.clientCategoryStatusFilter=e.target.value;renderSystemTab();});
  document.getElementById('resetClientCategoryFilters')?.addEventListener('click',()=>{systemPageState.clientCategorySearch='';systemPageState.clientCategoryStatusFilter='all';renderSystemTab();});
  document.querySelectorAll('[data-client-category-edit]').forEach(b=>b.addEventListener('click',()=>{systemPageState.editingClientCategoryId=b.dataset.clientCategoryEdit;renderSystemTab();setTimeout(()=>{document.getElementById('clientCategoryEditor')?.scrollIntoView({behavior:'smooth',block:'start'});document.getElementById('clientCategoryNameAr')?.focus();},40);}));
  document.querySelectorAll('[data-client-category-delete]').forEach(b=>b.addEventListener('click',()=>deleteClientCategory(b.dataset.clientCategoryDelete)));
}

function systemCategoryName(r){ return pick(r,['name','title','name_ar','category_name'],'قسم'); }
function systemCategoryActive(r){ return systemBool(pick(r,['is_active','active','enabled'],true)); }
function systemCategoryOrder(r){ return pick(r,['sort_order','position','order_index','display_order'],0); }
function filteredCategoryRows(){
  const q=String(systemPageState.categorySearch||'').trim().toLowerCase();
  const sf=systemPageState.categoryStoreFilter||'all';
  const st=systemPageState.categoryStatusFilter||'all';
  return systemPageState.categories.filter(r=>{
    const active=systemCategoryActive(r);
    const matchQ=!q||[systemCategoryName(r),systemStoreName(r.store_id)].join(' ').toLowerCase().includes(q);
    const matchStore=sf==='all'||String(r.store_id)===String(sf);
    const matchStatus=st==='all'||st===status;
    return matchQ&&matchStore&&matchStatus;
  });
}
function renderSystemCategories() {
  if (!systemPageState.categoryTable) return `<section class="empty-state compact-empty"><div class="empty-icon">🗂</div><h3>لم نجد جدول أقسام قابلًا للقراءة</h3></section>`;
  const rows=filteredCategoryRows();
  const allRows=systemPageState.categories;
  const editing=allRows.find(r=>String(r.id)===String(systemPageState.editingCategoryId||''));
  const storeOptions=systemPageState.stores.map(s=>`<option value="${escapeHtml(String(s.id))}" ${editing&&String(editing.store_id)===String(s.id)?'selected':''}>${escapeHtml(s.name||systemShort(s.id))}</option>`).join('');
  const filterStoreOptions=systemPageState.stores.map(st=>`<option value="${escapeHtml(String(st.id))}" ${String(systemPageState.categoryStoreFilter)===String(st.id)?'selected':''}>${escapeHtml(st.name||systemShort(st.id))}</option>`).join('');
  const storeWarning = systemPageState.stores.length ? '' : `<div class="inline-alert warning">لم يتم تحميل أي متجر. اضغط تحديث البيانات بعد التأكد من تشغيل SQL الخاص بهذه النسخة.</div>`;
  return `${storeWarning}<div class="system-section-head"><div><h3>أقسام منتجات المتاجر</h3><p>إدارة الأقسام الداخلية لمنتجات كل متجر، مع بحث وفلاتر سريعة وتعديل مباشر.</p></div><span class="tag">${fmtNumber(rows.length)} من ${fmtNumber(allRows.length)} قسم</span></div>
  <section class="management-toolbar panel"><label class="search-box">🔎<input id="categorySearch" type="search" value="${escapeHtml(systemPageState.categorySearch||'')}" placeholder="ابحث باسم القسم أو المتجر..."></label><label>المتجر<select id="categoryStoreFilter"><option value="all">كل المتاجر</option>${filterStoreOptions}</select></label><label>الحالة<select id="categoryStatusFilter"><option value="all" ${systemPageState.categoryStatusFilter==='all'?'selected':''}>كل الحالات</option><option value="active" ${systemPageState.categoryStatusFilter==='active'?'selected':''}>فعال</option><option value="paused" ${systemPageState.categoryStatusFilter==='paused'?'selected':''}>موقوف</option></select></label><button type="button" class="secondary-btn compact" id="resetCategoryFilters">إعادة الضبط</button></section>
  <article class="panel category-editor"><div class="panel-head"><div><span>${editing?'تعديل القسم':'قسم جديد'}</span><h3>${editing?'تعديل قسم منتجات':'إضافة قسم منتجات'}</h3></div>${editing?'<span class="tag status-pending">وضع التعديل</span>':''}</div><form id="categoryCreateForm" class="category-create-form" autocomplete="off"><div class="settings-form-grid category-form-grid"><div class="category-field"><label for="categoryName">اسم القسم</label><input id="categoryName" name="categoryName" type="text" value="${escapeHtml(editing?systemCategoryName(editing):'')}" placeholder="مثال: البرغر"></div><div class="category-field"><label for="categoryStore">المتجر <span class="required-mark">*</span></label><select id="categoryStore" required><option value="" disabled ${editing?'':'selected'}>اختر متجرًا</option>${storeOptions}</select></div><div class="category-field"><label for="categoryOrder">الترتيب</label><input id="categoryOrder" type="number" value="${escapeHtml(String(editing?systemCategoryOrder(editing):0))}" min="0"></div><label class="check-label"><input id="categoryActive" type="checkbox" ${editing?systemCategoryActive(editing)?'checked':'':'checked'}> فعال</label></div><div class="category-actions"><button id="saveCategoryBtn" type="submit" class="primary-btn compact">${editing?'✓ حفظ التعديل':'＋ إضافة القسم'}</button>${editing?'<button id="cancelCategoryEdit" type="button" class="secondary-btn compact">إلغاء التعديل</button>':''}<span id="categoryMessage" class="panel-note" aria-live="polite"></span></div></form></article>
  <div class="table-wrap"><table class="data-table"><thead><tr><th>القسم</th><th>المتجر</th><th>الحالة</th><th>الترتيب</th><th>الإجراءات</th></tr></thead><tbody>${rows.length ? rows.map(r=>`<tr><td><strong>${escapeHtml(systemCategoryName(r))}</strong></td><td>${escapeHtml(systemStoreName(r.store_id))}</td><td><span class="status-chip ${systemCategoryActive(r)?'status-ready':'status-cancelled'}">${systemCategoryActive(r)?'فعال':'موقوف'}</span></td><td>${escapeHtml(String(systemCategoryOrder(r)))}</td><td><div class="inline-actions wrap-actions"><button class="secondary-btn tiny" data-category-edit="${escapeHtml(String(r.id||''))}">تعديل</button><button class="secondary-btn tiny" data-category-toggle="${escapeHtml(String(r.id||''))}" data-category-active="${systemCategoryActive(r)?'1':'0'}">${systemCategoryActive(r)?'إيقاف':'تفعيل'}</button><button class="danger-btn tiny" data-category-delete="${escapeHtml(String(r.id||''))}">حذف</button></div></td></tr>`).join('') : `<tr><td colspan="5" class="muted-cell">لا توجد أقسام مطابقة للبحث والفلاتر الحالية.</td></tr>`}</tbody></table></div>`;
}
async function systemSaveCategory(){
  const name=document.getElementById('categoryName')?.value.trim();
  const storeId=document.getElementById('categoryStore')?.value||'';
  const sortOrder=Number(document.getElementById('categoryOrder')?.value||0);
  const active=!!document.getElementById('categoryActive')?.checked;
  const msg=document.getElementById('categoryMessage');
  if(!name){if(msg)msg.textContent='اكتب اسم القسم أولًا.';return;}
  if(!storeId){if(msg)msg.textContent='اختر المتجر أولًا.';return;}
  if(msg)msg.textContent='جارٍ الحفظ...';
  const id=systemPageState.editingCategoryId;
  const req=id?supabase.rpc('admin_update_product_category',{p_id:id,p_name:name,p_store_id:storeId,p_sort_order:sortOrder,p_is_active:active}):supabase.rpc('admin_create_product_category',{p_name:name,p_store_id:storeId,p_sort_order:sortOrder,p_is_active:active});
  const {error}=await req;
  if(error){if(msg)msg.textContent='تعذر الحفظ: '+error.message;return;}
  await systemAudit(id?'edit_category':'create_category','product_category',id||name,{store_id:storeId,sort_order:sortOrder,is_active:active});
  systemPageState.editingCategoryId=null;await loadSystemData();renderSystemTab();
}
async function systemToggleCategory(id,current){if(!id)return;const {error}=await supabase.rpc('admin_update_product_category',{p_id:id,p_name:null,p_store_id:null,p_sort_order:null,p_is_active:!current});if(error){alert('تعذر تحديث القسم: '+error.message);return;}await systemAudit('toggle_category','product_category',id,{is_active:!current});await loadSystemData();renderSystemTab();}
async function systemDeleteCategory(id){if(!id||!confirm('حذف هذا القسم؟'))return;const {error}=await supabase.rpc('admin_delete_product_category',{p_id:id});if(error){alert('تعذر حذف القسم: '+error.message);return;}await systemAudit('delete_category','product_category',id);await loadSystemData();renderSystemTab();}
function wireSystemCategories(){
  document.getElementById('categoryCreateForm')?.addEventListener('submit',e=>{e.preventDefault();systemSaveCategory();});
  document.getElementById('cancelCategoryEdit')?.addEventListener('click',()=>{systemPageState.editingCategoryId=null;renderSystemTab();});
  document.getElementById('categorySearch')?.addEventListener('input',e=>{systemPageState.categorySearch=e.target.value;renderSystemTab();setTimeout(()=>{const el=document.getElementById('categorySearch');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);}},0);});
  document.getElementById('categoryStoreFilter')?.addEventListener('change',e=>{systemPageState.categoryStoreFilter=e.target.value;renderSystemTab();});
  document.getElementById('categoryStatusFilter')?.addEventListener('change',e=>{systemPageState.categoryStatusFilter=e.target.value;renderSystemTab();});
  document.getElementById('resetCategoryFilters')?.addEventListener('click',()=>{systemPageState.categorySearch='';systemPageState.categoryStoreFilter='all';systemPageState.categoryStatusFilter='all';renderSystemTab();});
  document.querySelectorAll('[data-category-edit]').forEach(b=>b.addEventListener('click',()=>{systemPageState.editingCategoryId=b.dataset.categoryEdit;renderSystemTab();setTimeout(()=>document.getElementById('categoryName')?.focus(),50);}));
  document.querySelectorAll('[data-category-toggle]').forEach(b=>b.addEventListener('click',()=>systemToggleCategory(b.dataset.categoryToggle,b.dataset.categoryActive==='1')));
  document.querySelectorAll('[data-category-delete]').forEach(b=>b.addEventListener('click',()=>systemDeleteCategory(b.dataset.categoryDelete)));
}
function offerActiveField(r){return ['is_active','active','enabled'].find(k=>Object.prototype.hasOwnProperty.call(r,k))||null;}
function offerStartValue(r){return pick(r,['starts_at','start_at','start_date','valid_from','starts_on'],'');}
function offerEndValue(r){return pick(r,['ends_at','end_at','end_date','valid_until','expires_at','expires_on'],'');}
function offerDiscountValue(r){return pick(r,['discount_value','discount_amount','value','percentage','percent'],'—');}
function offerStatusKey(r){
  const active=systemBool(pick(r,['is_active','active','enabled'],true));
  if(!active) return 'paused';
  const end=offerEndValue(r); if(end){const d=new Date(end);if(!Number.isNaN(d.getTime())&&d.getTime()<Date.now())return 'expired';}
  return 'active';
}
function offerStatusLabel(r){return ({active:'فعال',paused:'موقوف',expired:'منتهي'})[offerStatusKey(r)]||'فعال';}
function offerStatusClass(r){return ({active:'status-ready',paused:'status-cancelled',expired:'status-pending'})[offerStatusKey(r)]||'status-ready';}
function couponTitle(r){return pick(r,['code','coupon_code','name'],'—');}
function promoTitle(r){return pick(r,['title','name','description'],'عرض');}
function offerMatches(r,title){const q=String(systemPageState.offerSearch||'').trim().toLowerCase();if(!q)return true;return [title,systemStoreName(r.store_id),offerDiscountValue(r),offerStatusLabel(r)].join(' ').toLowerCase().includes(q);}
function filteredOfferRows(rows,titleFn){return rows.filter(r=>{const f=systemPageState.offerFilter||'all';return (f==='all'||offerStatusKey(r)===f)&&offerMatches(r,titleFn(r));});}
function offerDateLabel(v){if(!v)return '—';return fmtDate(v);}
function offerDetailsHtml(r,kind){
  const title=kind==='coupon'?couponTitle(r):promoTitle(r);
  return `<div class="details-grid offer-details-grid">${detailItem(kind==='coupon'?'الكود':'العرض',title)}${detailItem('المصدر','المتجر')}${detailItem('المتجر',systemStoreName(r.store_id))}${detailItem('الخصم',offerDiscountValue(r))}${detailItem('الاستخدام',kind==='coupon'?'مرة واحدة لكل عميل':(r.per_user_limit?`حد العميل: ${r.per_user_limit}`:'متكرر حتى الانتهاء'))}${detailItem('الحالة',offerStatusLabel(r))}${detailItem('البداية',offerDateLabel(offerStartValue(r)))}${detailItem('النهاية',offerDateLabel(offerEndValue(r)))}</div><details class="raw-details"><summary>بيانات إضافية</summary><div class="raw-grid">${Object.entries(r).map(([k,v])=>detailItem(k,typeof v==='object'?JSON.stringify(v):v)).join('')}</div></details>`;
}
function openOfferDetails(r,kind){
  const overlay=document.createElement('div');overlay.className='modal-overlay';overlay.id='offerModal';
  overlay.innerHTML=`<section class="modal-card compact-modal"><div class="modal-head"><div><span class="pill">${kind==='coupon'?'كوبون':'عرض متجر'}</span><h2>${escapeHtml(kind==='coupon'?couponTitle(r):promoTitle(r))}</h2><p class="modal-subtitle">تفاصيل واضحة للإدارة بدون إظهار أسماء الجداول التقنية.</p></div><button class="icon-btn" id="closeOfferModal">✕</button></div>${offerDetailsHtml(r,kind)}</section>`;
  document.body.appendChild(overlay);const close=()=>overlay.remove();document.getElementById('closeOfferModal').onclick=close;overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
}
async function toggleOffer(r,kind){
  const table=kind==='coupon'?systemPageState.couponTable:systemPageState.promotionTable;const field=offerActiveField(r);
  if(!table||!field){alert('هذا العنصر لا يحتوي حقل تفعيل يمكن تعديله.');return;}
  const next=!systemBool(r[field]);if(!confirm(`${next?'تفعيل':'إيقاف'} ${kind==='coupon'?'الكوبون':'العرض'}؟`))return;
  const rpc=kind==='coupon'?'admin_set_store_coupon_active_v39':'admin_set_store_offer_active_v39';
  const params=kind==='coupon'?{p_coupon_id:r.id,p_is_active:next}:{p_offer_id:r.id,p_is_active:next};
  const {error}=await supabase.rpc(rpc,params);if(error){alert('تعذر تحديث الحالة: '+error.message);return;}
  await systemAudit(next?'activate_offer':'pause_offer',kind,r.id,{table,source:'store'});await loadSystemData();renderSystemTab();
}
async function deleteOffer(r,kind){
  const table=kind==='coupon'?systemPageState.couponTable:systemPageState.promotionTable;if(!table||!r.id)return;
  const name=kind==='coupon'?couponTitle(r):promoTitle(r);if(!confirm(`حذف ${kind==='coupon'?'الكوبون':'العرض'} "${name}" الذي أنشأه المتجر؟ لا يمكن التراجع.`))return;
  const rpc=kind==='coupon'?'admin_delete_store_coupon_v39':'admin_delete_store_offer_v39';
  const params=kind==='coupon'?{p_coupon_id:r.id}:{p_offer_id:r.id};
  const {error}=await supabase.rpc(rpc,params);if(error){alert('تعذر الحذف: '+error.message);return;}
  await systemAudit('delete_offer',kind,r.id,{table,name,source:'store'});await loadSystemData();renderSystemTab();
}

async function editOffer(r,kind){
  const table=kind==='coupon'?systemPageState.couponTable:systemPageState.promotionTable;if(!table||!r.id)return;
  const payload={};
  const titleField=(kind==='coupon'?['code','coupon_code','name']:['title','name','description']).find(k=>Object.prototype.hasOwnProperty.call(r,k));
  const discountField=['discount_value','discount_amount','value','percentage','percent'].find(k=>Object.prototype.hasOwnProperty.call(r,k));
  const startField=['starts_at','start_at','start_date','valid_from','starts_on'].find(k=>Object.prototype.hasOwnProperty.call(r,k));
  const endField=['ends_at','end_at','end_date','valid_until','expires_at','expires_on'].find(k=>Object.prototype.hasOwnProperty.call(r,k));
  if(titleField){const v=prompt(kind==='coupon'?'كود / اسم الكوبون':'اسم العرض',String(r[titleField]??''));if(v===null)return;if(v.trim())payload[titleField]=v.trim();}
  if(discountField){const v=prompt('قيمة الخصم',String(r[discountField]??''));if(v===null)return;if(v.trim()!=='')payload[discountField]=v.trim();}
  if(startField){const v=prompt('بداية العرض / الكوبون (اتركه كما هو إذا لا تريد التغيير)',String(r[startField]??''));if(v===null)return;if(v.trim()!=='')payload[startField]=v.trim();}
  if(endField){const v=prompt('نهاية العرض / الكوبون (اتركه كما هو إذا لا تريد التغيير)',String(r[endField]??''));if(v===null)return;if(v.trim()!=='')payload[endField]=v.trim();}
  if(!Object.keys(payload).length){alert('لا توجد حقول قابلة للتعديل في هذا العنصر.');return;}
  if(!confirm('حفظ التعديلات؟'))return;
  const {error}=await supabase.from(table).update(payload).eq('id',r.id);if(error){alert('تعذر حفظ التعديل: '+error.message);return;}
  await systemAudit('edit_offer',kind,r.id,{table,fields:Object.keys(payload)});await loadSystemData();renderSystemTab();
}
function renderOfferActions(r,kind){const active=offerStatusKey(r)==='active';return `<div class="inline-actions wrap-actions offer-actions"><button class="secondary-btn tiny" data-offer-action="details" data-offer-kind="${kind}" data-offer-id="${escapeHtml(String(r.id||''))}">تفاصيل</button><button class="secondary-btn tiny" data-offer-action="edit" data-offer-kind="${kind}" data-offer-id="${escapeHtml(String(r.id||''))}">تعديل</button>${offerActiveField(r)?`<button class="secondary-btn tiny" data-offer-action="toggle" data-offer-kind="${kind}" data-offer-id="${escapeHtml(String(r.id||''))}">${active?'إيقاف':'تفعيل'}</button>`:''}<button class="danger-btn tiny" data-offer-action="delete" data-offer-kind="${kind}" data-offer-id="${escapeHtml(String(r.id||''))}">حذف</button></div>`;}

function platformCouponStatusKey(r){
  const active=systemBool(r.is_active);
  if(!active)return 'paused';
  const end=r.end_at||r.ends_at;if(end){const d=new Date(end);if(!Number.isNaN(d.getTime())&&d.getTime()<Date.now())return 'expired';}
  return 'active';
}
function platformCouponStatusLabel(r){return ({active:'فعال',paused:'موقوف',expired:'منتهي'})[platformCouponStatusKey(r)]||'فعال';}
function platformCouponStatusClass(r){return ({active:'status-ready',paused:'status-cancelled',expired:'status-pending'})[platformCouponStatusKey(r)]||'status-ready';}
function platformCouponUsageLabel(r){const used=Number(r.used_count||0);const limit=r.usage_limit==null?'∞':fmtNumber(r.usage_limit);return `${fmtNumber(used)} / ${limit}`;}
function platformCouponDiscountLabel(r){const v=fmtNumber(r.discount_value||0);return r.discount_type==='percentage'?`${v}%`:`${v} د.ع`;}
function platformCouponMatches(r){const q=String(systemPageState.offerSearch||'').trim().toLowerCase();if(!q)return true;return [r.code,r.title,platformCouponDiscountLabel(r),platformCouponStatusLabel(r)].join(' ').toLowerCase().includes(q);}
function filteredPlatformCoupons(){return systemPageState.platformCoupons.filter(r=>{const f=systemPageState.offerFilter||'all';return (f==='all'||platformCouponStatusKey(r)===f)&&platformCouponMatches(r);});}
function platformCouponFormHtml(){
  const r=systemPageState.platformCoupons.find(x=>String(x.id)===String(systemPageState.editingPlatformCouponId||''));
  const now=new Date();const month=new Date(now.getTime()+30*24*3600*1000);
  const dt=v=>{const d=v?new Date(v):null;if(!d||Number.isNaN(d.getTime()))return '';const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;};
  return `<article class="panel platform-coupon-editor simple-coupon-editor"><div class="panel-head"><div><span>عروض هلا طلب</span><h3>${r?'تعديل الكوبون':'إنشاء كوبون'}</h3><p class="panel-note">كوبون بسيط لكل المتاجر: اكتب الكود والخصم وعدد العملاء فقط، والباقي اختياري.</p></div>${r?'<span class="tag status-pending">تعديل</span>':''}</div>
  <form id="platformCouponForm"><div class="platform-coupon-grid simple-coupon-grid">
    <label>رمز الكوبون<input id="pcCode" required maxlength="32" value="${escapeHtml(r?.code||'')}" placeholder="مثال HALLA20"></label>
    <label>نوع الخصم<select id="pcDiscountType"><option value="percentage" ${r?.discount_type==='percentage'||!r?'selected':''}>نسبة مئوية</option><option value="fixed" ${r?.discount_type==='fixed'?'selected':''}>مبلغ ثابت</option></select></label>
    <label><span id="pcDiscountValueLabel">قيمة الخصم${r?.discount_type==='fixed'?' (د.ع)':' (%)'}</span><input id="pcDiscountValue" type="number" min="1" ${r?.discount_type==='fixed'?'step="1"':'max="100" step="1"'} required value="${escapeHtml(String(r?.discount_value??10))}"></label>
    <label>عدد العملاء المستفيدين<input id="pcUsageLimit" type="number" min="1" step="1" value="${escapeHtml(String(r?.usage_limit??20))}" required placeholder="مثال 20"></label>
    <label>الحد الأدنى للطلب <small>(اختياري)</small><input id="pcMinimumOrder" type="number" min="0" step="1" value="${escapeHtml(String(r?.minimum_order??0))}" placeholder="0 = بدون حد"></label>
    <label>البداية<input id="pcStartAt" type="datetime-local" value="${escapeHtml(dt(r?.start_at)||dt(now))}" required></label>
    <label>النهاية<input id="pcEndAt" type="datetime-local" value="${escapeHtml(dt(r?.end_at)||dt(month))}" required></label>
    <label class="check-card"><input id="pcFirstOrderOnly" type="checkbox" ${r?.first_order_only?'checked':''}><span><b>للعميل الجديد فقط</b><small>فعّله فقط إذا تريد العرض لأول طلب.</small></span></label>
    <input id="pcPerCustomer" type="hidden" value="1">
  </div>
  <div class="inline-actions"><button class="primary-btn compact" type="submit">${r?'✓ حفظ التعديل':'＋ إنشاء الكوبون'}</button>${r?'<button type="button" id="cancelPlatformCouponEdit" class="secondary-btn compact">إلغاء</button>':''}<span id="platformCouponMessage" class="panel-note"></span></div></form></article>`;
}
async function savePlatformCoupon(){
  const msg=document.getElementById('platformCouponMessage');const v=id=>document.getElementById(id)?.value;const id=systemPageState.editingPlatformCouponId;
  const code=(v('pcCode')||'').trim().toUpperCase();
  const params={p_code:code,p_title:`كوبون ${code}`,p_discount_type:v('pcDiscountType')||'percentage',p_discount_value:Number(v('pcDiscountValue')||0),p_minimum_order:Number(v('pcMinimumOrder')||0),p_max_discount:null,p_usage_limit:Number(v('pcUsageLimit')||0)||null,p_per_customer_limit:1,p_first_order_only:document.getElementById('pcFirstOrderOnly')?.checked===true,p_start_at:new Date(v('pcStartAt')).toISOString(),p_end_at:new Date(v('pcEndAt')).toISOString(),p_is_active:true};
  if(!params.p_code||params.p_discount_value<=0||!params.p_usage_limit){if(msg)msg.textContent='أكمل رمز الكوبون وقيمة الخصم وعدد العملاء المستفيدين.';return;}
  if(params.p_discount_type==='percentage' && params.p_discount_value>100){if(msg)msg.textContent='قيمة الخصم بالنسبة المئوية لازم تكون من 1 إلى 100 فقط. مثال: اكتب 20 حتى يكون الخصم 20٪.';return;}
  if(params.p_discount_type==='fixed' && params.p_discount_value<1){if(msg)msg.textContent='مبلغ الخصم لازم يكون أكبر من صفر.';return;}
  if(!Number.isInteger(params.p_usage_limit)||params.p_usage_limit<1){if(msg)msg.textContent='عدد العملاء المستفيدين لازم يكون رقم صحيح أكبر من صفر.';return;}
  params.p_per_customer_limit=1;
  if(new Date(params.p_end_at)<=new Date(params.p_start_at)){if(msg)msg.textContent='تاريخ النهاية لازم يكون بعد البداية.';return;}
  const rpc=id?'admin_update_platform_coupon_campaign':'admin_create_platform_coupon_campaign';if(id)params.p_campaign_id=id;
  if(msg)msg.textContent='جارٍ الحفظ...';
  const {error}=await supabase.rpc(rpc,params);
  if(error){
    // أحيانًا ترجع الواجهة خطأ بعد أن يكون الكوبون قد حُفظ فعليًا/تزامن مع المتاجر.
    // قبل إظهار رسالة فشل، نتحقق من السجل النهائي نفسه حتى لا نعطي الإدارة نتيجة خاطئة.
    let persisted=null;
    try{
      const check=await supabase.from('platform_coupon_campaigns').select('id,code,discount_type,discount_value,usage_limit,minimum_order,start_at,end_at,is_active').eq('code',params.p_code).order('created_at',{ascending:false}).limit(1).maybeSingle();
      if(!check.error&&check.data){
        const sameType=String(check.data.discount_type||'')===String(params.p_discount_type||'');
        const sameValue=Math.abs(Number(check.data.discount_value||0)-Number(params.p_discount_value||0))<0.0001;
        const sameLimit=Number(check.data.usage_limit||0)===Number(params.p_usage_limit||0);
        if(sameType&&sameValue&&sameLimit)persisted=check.data;
      }
    }catch(_e){}
    if(!persisted){
      if(msg){const em=String(error.message||'');msg.textContent=em.includes('INVALID_DISCOUNT_VALUE')?'قيمة الخصم غير صحيحة. إذا اخترت نسبة مئوية اكتب رقمًا من 1 إلى 100، وإذا اخترت مبلغًا ثابتًا اكتب المبلغ بالدينار.':em.includes('INVALID_USAGE_LIMIT')?'عدد العملاء المستفيدين لازم يكون أكبر من صفر.':em.includes('CAMPAIGN_CODE_EXISTS')?'رمز الكوبون مستخدم مسبقًا. اختر رمزًا آخر.':'تعذر حفظ الكوبون. لم يتم اعتماد العملية، جرّب مرة ثانية.';}
      return;
    }
  }
  await systemAudit(id?'edit_platform_coupon':'create_platform_coupon','platform_coupon',id||params.p_code,{code:params.p_code,usage_limit:params.p_usage_limit,first_order_only:params.p_first_order_only});
  systemPageState.editingPlatformCouponId=null;
  await loadSystemData();
  renderSystemTab();
  setTimeout(()=>{const success=document.getElementById('platformCouponMessage');if(success){success.textContent=id?'تم حفظ تعديل الكوبون بنجاح.':'تم إنشاء الكوبون وحفظه بنجاح.';success.classList.add('success-text');}},0);
}
async function togglePlatformCoupon(r){const {error}=await supabase.rpc('admin_set_platform_coupon_campaign_active',{p_campaign_id:r.id,p_is_active:!systemBool(r.is_active)});if(error)return alert('تعذر تحديث الكوبون: '+error.message);await systemAudit('toggle_platform_coupon','platform_coupon',r.id,{is_active:!systemBool(r.is_active)});await loadSystemData();renderSystemTab();}
async function deletePlatformCoupon(r){if(!confirm(`حذف كوبون هلا طلب "${r.code}"؟ سيُلغى من كل المتاجر.`))return;const {error}=await supabase.rpc('admin_delete_platform_coupon_campaign',{p_campaign_id:r.id});if(error)return alert('تعذر الحذف: '+error.message);await systemAudit('delete_platform_coupon','platform_coupon',r.id,{code:r.code});await loadSystemData();renderSystemTab();}
function platformCouponRowsHtml(rows){return rows.length?rows.map(r=>`<tr><td><strong>${escapeHtml(r.code||'—')}</strong><small class="table-subtitle">${escapeHtml(r.title||'')}</small></td><td><span class="status-chip status-ready">كل المتاجر</span></td><td><strong>${escapeHtml(platformCouponDiscountLabel(r))}</strong></td><td>${escapeHtml(platformCouponUsageLabel(r))}</td><td>${r.first_order_only?'عميل جديد / أول طلب':'كل العملاء'}</td><td><small>${escapeHtml(offerDateLabel(r.start_at))} → ${escapeHtml(offerDateLabel(r.end_at))}</small></td><td><span class="status-chip ${platformCouponStatusClass(r)}">${platformCouponStatusLabel(r)}</span></td><td><div class="inline-actions wrap-actions"><button class="secondary-btn tiny" data-pc-edit="${r.id}">تعديل</button><button class="secondary-btn tiny" data-pc-toggle="${r.id}">${systemBool(r.is_active)?'إيقاف':'تفعيل'}</button><button class="danger-btn tiny" data-pc-delete="${r.id}">حذف</button></div></td></tr>`).join(''):'<tr><td colspan="8" class="muted-cell">لا توجد كوبونات مركزية مطابقة.</td></tr>';}


function settlementStatusLabel(v){return ({pending:'بانتظار إكمال الطلب',payable:'مستحق للدفع',paid:'تم الدفع',void:'ملغي / لا يستحق'})[String(v||'pending')]||String(v||'—');}
function settlementStatusClass(v){return ({pending:'status-pending',payable:'status-ready',paid:'status-ready',void:'status-cancelled'})[String(v||'pending')]||'status-pending';}
function settlementRows(){const q=String(systemPageState.settlementSearch||'').trim().toLowerCase();const f=systemPageState.settlementFilter||'all';return (systemPageState.couponSettlements||[]).filter(r=>(f==='all'||String(r.settlement_status)===f)&&(!q||[r.order_number,r.store_name,systemStoreName(r.store_id),r.coupon_code].join(' ').toLowerCase().includes(q))).sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));}
function settlementMoneySum(status){return (systemPageState.couponSettlements||[]).filter(r=>String(r.settlement_status)===status).reduce((n,r)=>n+Number(r.discount_amount||0),0);}
async function toggleSettlementPaid(r){const makePaid=String(r.settlement_status)!=='paid';const note=makePaid?prompt(`تأكيد دفع ${fmtMoney(r.discount_amount)} إلى ${r.store_name||systemStoreName(r.store_id)}. ملاحظة اختيارية:`,''):null;if(makePaid&&note===null)return;if(!makePaid&&!confirm('إلغاء علامة "تم الدفع" وإرجاعها إلى مستحق؟'))return;const {error}=await supabase.rpc('admin_set_platform_coupon_settlement_paid',{p_settlement_id:r.id,p_paid:makePaid,p_note:note||null});if(error){const m=String(error.message||'');return alert(m.includes('ORDER_NOT_DELIVERED')?'لا يمكن تعليمها مدفوعة قبل اكتمال/تسليم الطلب.':m.includes('CANCELLED_ORDER_NOT_PAYABLE')?'الطلب ملغي ولا توجد تسوية مستحقة.':'تعذر تحديث التسوية: '+m);}await systemAudit(makePaid?'pay_coupon_settlement':'reopen_coupon_settlement','coupon_settlement',r.id,{order_id:r.order_id,store_id:r.store_id,amount:r.discount_amount});await loadSystemData();renderSystemTab();}
function platformSettlementsHtml(){const rows=settlementRows();const due=settlementMoneySum('payable'),paid=settlementMoneySum('paid'),pending=settlementMoneySum('pending');return `<article class="panel coupon-settlements-panel"><div class="panel-head"><div><span>محاسبة هلا طلب</span><h3>تسويات كوبونات هلا طلب مع المتاجر</h3><p class="panel-note">تعرف لكل طلب أي متجر استلم الخصم وكم المبلغ الذي يجب تعويضه. الطلب الملغي لا يدخل بالمستحقات، والدفع يتاح بعد التسليم فقط.</p></div><span class="tag">${fmtNumber(rows.length)} سجل</span></div><div class="settlement-metrics"><div><span>مستحق للدفع</span><strong>${fmtMoney(due)}</strong></div><div><span>تم دفعه</span><strong>${fmtMoney(paid)}</strong></div><div><span>بانتظار التسليم</span><strong>${fmtMoney(pending)}</strong></div></div><div class="settlement-toolbar"><label class="search-box">🔎<input id="settlementSearch" type="search" value="${escapeHtml(systemPageState.settlementSearch||'')}" placeholder="رقم الطلب، المتجر أو الكوبون..."></label><select id="settlementFilter"><option value="all" ${systemPageState.settlementFilter==='all'?'selected':''}>كل الحالات</option><option value="payable" ${systemPageState.settlementFilter==='payable'?'selected':''}>مستحق للدفع</option><option value="paid" ${systemPageState.settlementFilter==='paid'?'selected':''}>تم الدفع</option><option value="pending" ${systemPageState.settlementFilter==='pending'?'selected':''}>بانتظار التسليم</option><option value="void" ${systemPageState.settlementFilter==='void'?'selected':''}>ملغي</option></select></div><div class="table-wrap"><table class="data-table"><thead><tr><th>الطلب</th><th>المتجر</th><th>الكوبون</th><th>خصم هلا طلب</th><th>إجمالي الطلب</th><th>حالة الطلب</th><th>التسوية</th><th>التاريخ</th><th>الإجراء</th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr><td><strong>#${escapeHtml(String(r.order_number||systemShort(r.order_id)))}</strong></td><td><strong>${escapeHtml(r.store_name||systemStoreName(r.store_id))}</strong></td><td>${escapeHtml(r.coupon_code||'—')}</td><td><strong>${fmtMoney(r.discount_amount||0)}</strong></td><td>${fmtMoney(r.order_total||0)}</td><td>${escapeHtml((typeof orderStatusLabel==='function'?orderStatusLabel(r.order_status):r.order_status)||'—')}</td><td><span class="status-chip ${settlementStatusClass(r.settlement_status)}">${settlementStatusLabel(r.settlement_status)}</span></td><td><small>${escapeHtml(offerDateLabel(r.created_at))}</small></td><td>${String(r.settlement_status)==='payable'?`<button class="primary-btn tiny" data-settlement-paid="${r.id}">تم الدفع</button>`:String(r.settlement_status)==='paid'?`<button class="secondary-btn tiny" data-settlement-paid="${r.id}">إلغاء علامة الدفع</button>`:'<span class="muted-cell">—</span>'}</td></tr>`).join(''):'<tr><td colspan="9" class="muted-cell">لا توجد تسويات كوبونات بعد.</td></tr>'}</tbody></table></div></article>`;}


function isAdminOwnedPromotion(r){return String(r?.source||'').toLowerCase()==='admin';}
function storeOwnedPromotions(){return systemPageState.promotions.filter(r=>!isAdminOwnedPromotion(r));}
function platformOfferMatches(r){const q=String(systemPageState.offerSearch||'').trim().toLowerCase();if(!q)return true;return [promoTitle(r),systemStoreName(r.store_id),offerDiscountValue(r),offerStatusLabel(r)].join(' ').toLowerCase().includes(q);}
function filteredPlatformOffers(){return (systemPageState.platformOffers||[]).filter(r=>{const f=systemPageState.offerFilter||'all';return (f==='all'||offerStatusKey(r)===f)&&platformOfferMatches(r);});}
function platformOfferFormHtml(){
  if(!systemPageState.promotionTable)return '';
  const r=(systemPageState.platformOffers||[]).find(x=>String(x.id)===String(systemPageState.editingPlatformOfferId||''));
  const now=new Date();const month=new Date(now.getTime()+30*24*3600*1000);
  const local=v=>{const d=v?new Date(v):null;if(!d||Number.isNaN(d.getTime()))return '';const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;};
  const opts=systemPageState.stores.map(st=>`<option value="${escapeHtml(String(st.id))}" ${r&&String(r.store_id)===String(st.id)?'selected':''}>${escapeHtml(st.name||systemShort(st.id))}</option>`).join('');
  return `<article class="panel platform-offer-editor"><div class="panel-head"><div><span>عروض هلا طلب</span><h3>${r?'تعديل عرض الإدارة':'إنشاء عرض من الإدارة'}</h3><p class="panel-note">العرض يبقى مملوكًا لهلا طلب، ويُطبّق على المتجر المحدد بدون أن يظهر لصاحب المتجر كعرض أنشأه بنفسه.</p></div>${r?'<span class="tag status-pending">تعديل</span>':''}</div>
  <form id="platformOfferForm"><div class="platform-coupon-grid">
    <label>المتجر<select id="poStore" required><option value="">اختر المتجر</option>${opts}</select></label>
    <label>اسم العرض<input id="poTitle" required maxlength="120" value="${escapeHtml(r?.title||'')}" placeholder="مثال خصم هلا طلب"></label>
    <label>نوع الخصم<select id="poDiscountType"><option value="percentage" ${r?.discount_type==='percentage'||!r?'selected':''}>نسبة مئوية</option><option value="fixed" ${r?.discount_type==='fixed'?'selected':''}>مبلغ ثابت</option></select></label>
    <label>قيمة الخصم<input id="poDiscountValue" type="number" min="1" step="1" required value="${escapeHtml(String(r?.discount_value??10))}"></label>
    <label>الحد الأدنى للطلب<input id="poMinimumOrder" type="number" min="0" step="1" value="${escapeHtml(String(r?.minimum_order??0))}"></label>
    <label>البداية<input id="poStartAt" type="datetime-local" required value="${escapeHtml(local(r?.start_at)||local(now))}"></label>
    <label>النهاية<input id="poEndAt" type="datetime-local" required value="${escapeHtml(local(r?.end_at)||local(month))}"></label>
    <label class="check-card"><input id="poActive" type="checkbox" ${r?.is_active===false?'':'checked'}><span><b>العرض فعال</b><small>يمكن إيقافه لاحقًا من القائمة.</small></span></label>
  </div><label class="full-field">وصف اختياري<textarea id="poDescription" rows="2" maxlength="500" placeholder="تفاصيل مختصرة للعرض">${escapeHtml(r?.description||'')}</textarea></label>
  <section class="note3-preview-panel" aria-label="معاينة تصميم العرض"><strong>معاينة الإعلان قبل الحفظ</strong><p class="panel-note">هذه معاينة للطبقات والنصوص، وليست صورة مولّدة أو عرضًا منشورًا.</p><div class="note3-preview-card" id="note3OfferPreview"><div class="note3-preview-content"><span class="note3-preview-store" id="note3PreviewStore">اسم المتجر</span><h3 id="note3PreviewTitle">عنوان العرض</h3><strong id="note3PreviewDiscount">خصم 10%</strong><span class="note3-preview-cta">اطلب الآن</span></div></div></section>
  <div class="inline-actions"><button class="primary-btn compact" type="submit">${r?'✓ حفظ التعديل':'＋ إنشاء العرض'}</button>${r?'<button type="button" id="cancelPlatformOfferEdit" class="secondary-btn compact">إلغاء</button>':''}<span id="platformOfferMessage" class="panel-note"></span></div></form></article>`;
}
async function savePlatformOffer(){
  const msg=document.getElementById('platformOfferMessage');const val=id=>document.getElementById(id)?.value;const id=systemPageState.editingPlatformOfferId;
  const payload={p_store_id:val('poStore')||null,p_title:(val('poTitle')||'').trim(),p_description:(val('poDescription')||'').trim()||null,p_discount_type:val('poDiscountType')||'percentage',p_discount_value:Number(val('poDiscountValue')||0),p_minimum_order:Number(val('poMinimumOrder')||0),p_start_at:new Date(val('poStartAt')).toISOString(),p_end_at:new Date(val('poEndAt')).toISOString(),p_is_active:document.getElementById('poActive')?.checked===true};
  if(!payload.p_store_id||!payload.p_title||payload.p_discount_value<=0){if(msg)msg.textContent='اختر المتجر واكتب اسم العرض وقيمة الخصم.';return;}
  if(payload.p_discount_type==='percentage'&&payload.p_discount_value>100){if(msg)msg.textContent='النسبة المئوية يجب أن تكون من 1 إلى 100.';return;}
  if(new Date(payload.p_end_at)<=new Date(payload.p_start_at)){if(msg)msg.textContent='تاريخ النهاية يجب أن يكون بعد البداية.';return;}
  const rpc=id?'admin_update_platform_offer':'admin_create_platform_offer';if(id)payload.p_offer_id=id;
  if(msg)msg.textContent='جارٍ الحفظ...';
  const {error}=await supabase.rpc(rpc,payload);
  if(error){if(msg)msg.textContent=String(error.message||'').includes('function')?'شغّل ملف Stage 38 SQL في Supabase مرة واحدة أولًا.':'تعذر حفظ العرض: '+error.message;return;}
  await systemAudit(id?'edit_platform_offer':'create_platform_offer','platform_offer',id||payload.p_title,{store_id:payload.p_store_id});
  systemPageState.editingPlatformOfferId=null;await loadSystemData();renderSystemTab();
}
async function togglePlatformOffer(r){const {error}=await supabase.rpc('admin_set_platform_offer_active',{p_offer_id:r.id,p_is_active:!systemBool(r.is_active)});if(error)return alert('تعذر تحديث العرض: '+error.message);await systemAudit('toggle_platform_offer','platform_offer',r.id,{is_active:!systemBool(r.is_active)});await loadSystemData();renderSystemTab();}
async function deletePlatformOffer(r){if(!confirm(`حذف عرض هلا طلب "${promoTitle(r)}"؟`))return;const {error}=await supabase.rpc('admin_delete_platform_offer',{p_offer_id:r.id});if(error)return alert('تعذر حذف العرض: '+error.message);await systemAudit('delete_platform_offer','platform_offer',r.id,{store_id:r.store_id});await loadSystemData();renderSystemTab();}
function platformOfferRowsHtml(rows){return rows.length?rows.map(r=>`<tr><td><strong>${escapeHtml(promoTitle(r))}</strong><small class="table-subtitle">هلا طلب / الإدارة</small></td><td>${escapeHtml(systemStoreName(r.store_id))}</td><td>${escapeHtml(String(offerDiscountValue(r)))}${String(r.discount_type)==='percentage'?'%':' د.ع'}</td><td><small>${escapeHtml(offerDateLabel(offerStartValue(r)))} → ${escapeHtml(offerDateLabel(offerEndValue(r)))}</small></td><td><span class="status-chip ${offerStatusClass(r)}">${offerStatusLabel(r)}</span></td><td><div class="inline-actions wrap-actions"><button class="secondary-btn tiny" data-po-edit="${r.id}">تعديل</button><button class="secondary-btn tiny" data-po-toggle="${r.id}">${offerStatusKey(r)==='active'?'إيقاف':'تفعيل'}</button><button class="danger-btn tiny" data-po-delete="${r.id}">حذف</button></div></td></tr>`).join(''):'<tr><td colspan="6" class="muted-cell">لا توجد عروض من الإدارة مطابقة.</td></tr>';}

function renderSystemOffers() {
  const platformRows=filteredPlatformCoupons();
  const platformOfferRows=filteredPlatformOffers();
  const couponRows=filteredOfferRows(systemPageState.coupons.filter(r=>!r.platform_campaign_id),couponTitle);
  const promoRows=filteredOfferRows(storeOwnedPromotions(),promoTitle);
  const total=platformRows.length+platformOfferRows.length+couponRows.length+promoRows.length;
  return `<div class="system-section-head offers-head"><div><h3>الكوبونات والعروض</h3><p>محتوى هلا طلب منفصل عن محتوى المتاجر: الإدارة تملك كوبوناتها وعروضها، والمتجر يملك ما أنشأه فقط.</p></div><span class="tag">${fmtNumber(total)} نتيجة</span></div>
  ${platformCouponFormHtml()}
  ${platformOfferFormHtml()}
  ${platformSettlementsHtml()}
  <section class="offers-toolbar panel"><label class="search-box">🔎<input id="offersSearch" type="search" value="${escapeHtml(systemPageState.offerSearch||'')}" placeholder="ابحث بالكود، العرض أو المتجر..."></label><div class="offer-filter-buttons"><button class="secondary-btn compact ${systemPageState.offerFilter==='all'?'active-filter':''}" data-offer-filter="all">الكل</button><button class="secondary-btn compact ${systemPageState.offerFilter==='active'?'active-filter':''}" data-offer-filter="active">فعال</button><button class="secondary-btn compact ${systemPageState.offerFilter==='paused'?'active-filter':''}" data-offer-filter="paused">موقوف</button><button class="secondary-btn compact ${systemPageState.offerFilter==='expired'?'active-filter':''}" data-offer-filter="expired">منتهي</button></div></section>
  <div class="offers-stack">
  <article class="panel platform-campaigns-panel"><div class="panel-head"><div><span>هلا طلب / الإدارة</span><h3>كوبونات هلا طلب</h3><p class="panel-note">مملوكة للإدارة وتُطبّق مركزيًا. النسخ المتزامنة لا تُعرض لصاحب المتجر ضمن كوبوناته.</p></div><span class="tag">${fmtNumber(platformRows.length)}</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>الكود</th><th>النطاق</th><th>الخصم</th><th>العملاء المستفيدون</th><th>الأهلية</th><th>الفترة</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>${platformCouponRowsHtml(platformRows)}</tbody></table></div></article>
  <article class="panel platform-campaigns-panel"><div class="panel-head"><div><span>هلا طلب / الإدارة</span><h3>عروض هلا طلب</h3><p class="panel-note">عروض تنشئها الإدارة لمتجر محدد، وتبقى ملكيتها للإدارة.</p></div><span class="tag">${fmtNumber(platformOfferRows.length)}</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>العرض</th><th>المتجر المستهدف</th><th>الخصم</th><th>الفترة</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>${platformOfferRowsHtml(platformOfferRows)}</tbody></table></div></article>
  <article class="panel"><div class="panel-head"><div><span>المتاجر</span><h3>كوبونات المتاجر</h3><p class="panel-note">يظهر هنا فقط ما أنشأه أصحاب المتاجر. الإدارة تستطيع الإيقاف أو الحذف مع بقاء المصدر واضحًا.</p></div><span class="tag">${fmtNumber(couponRows.length)}</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>الكود</th><th>المصدر</th><th>المتجر</th><th>الخصم</th><th>الاستخدام</th><th>الفترة</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>${couponRows.length?couponRows.map(r=>`<tr><td><strong>${escapeHtml(couponTitle(r))}</strong></td><td><span class="tag">متجر</span></td><td>${escapeHtml(systemStoreName(r.store_id))}</td><td>${escapeHtml(String(offerDiscountValue(r)))}</td><td><small>مرة واحدة لكل عميل</small></td><td><small>${escapeHtml(offerDateLabel(offerStartValue(r)))} → ${escapeHtml(offerDateLabel(offerEndValue(r)))}</small></td><td><span class="status-chip ${offerStatusClass(r)}">${offerStatusLabel(r)}</span></td><td>${renderOfferActions(r,'coupon')}</td></tr>`).join(''):`<tr><td colspan="8" class="muted-cell">لا توجد كوبونات متجر مطابقة.</td></tr>`}</tbody></table></div></article>
  <article class="panel"><div class="panel-head"><div><span>المتاجر</span><h3>عروض المتاجر</h3><p class="panel-note">يظهر هنا فقط ما أنشأه أصحاب المتاجر. العرض يبقى متكررًا حتى انتهائه ما لم يحدد له حد استخدام لكل عميل.</p></div><span class="tag">${fmtNumber(promoRows.length)}</span></div>${systemPageState.promotionTable?`<div class="table-wrap"><table class="data-table"><thead><tr><th>العرض</th><th>المصدر</th><th>المتجر</th><th>الخصم</th><th>الاستخدام</th><th>الفترة</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>${promoRows.length?promoRows.map(r=>`<tr><td><strong>${escapeHtml(promoTitle(r))}</strong></td><td><span class="tag">متجر</span></td><td>${escapeHtml(systemStoreName(r.store_id))}</td><td>${escapeHtml(String(offerDiscountValue(r)))}</td><td><small>${r.per_user_limit?`حد العميل: ${escapeHtml(String(r.per_user_limit))}`:'متكرر حتى الانتهاء'}</small></td><td><small>${escapeHtml(offerDateLabel(offerStartValue(r)))} → ${escapeHtml(offerDateLabel(offerEndValue(r)))}</small></td><td><span class="status-chip ${offerStatusClass(r)}">${offerStatusLabel(r)}</span></td><td>${renderOfferActions(r,'promotion')}</td></tr>`).join(''):`<tr><td colspan="8" class="muted-cell">لا توجد عروض متجر مطابقة.</td></tr>`}</tbody></table></div>`:`<div class="muted-cell system-pad">لا يوجد جدول عروض متاح حاليًا.</div>`}</article></div>`;
}
function findOfferRow(kind,id){const rows=kind==='coupon'?systemPageState.coupons:systemPageState.promotions;return rows.find(r=>String(r.id)===String(id));}
function wireNote3OfferPreview(){
  const root=document.getElementById('platformOfferForm');if(!root)return;
  const update=()=>{
    const read=id=>root.querySelector('#'+id)?.value||'';
    const selected=root.querySelector('#poStore')?.selectedOptions?.[0];
    const store=selected?.value?selected.textContent:'اسم المتجر';
    const title=read('poTitle').trim()||'عنوان العرض';
    const value=Number(read('poDiscountValue'))||0;
    const suffix=read('poDiscountType')==='fixed'?' د.ع':'%';
    const set=(id,value)=>{const el=root.querySelector('#'+id);if(el)el.textContent=value;};
    set('note3PreviewStore',store);
    set('note3PreviewTitle',title);
    set('note3PreviewDiscount',value>0?'خصم '+value.toLocaleString('ar-IQ')+suffix:'قيمة الخصم');
  };
  ['poStore','poTitle','poDiscountType','poDiscountValue'].forEach(id=>{
    const field=root.querySelector('#'+id);
    field?.addEventListener('input',update);
    field?.addEventListener('change',update);
  });update();
}
function wireSystemOffers(){
  wireNote3OfferPreview();
  document.getElementById('platformCouponForm')?.addEventListener('submit',e=>{e.preventDefault();savePlatformCoupon();});
  document.getElementById('cancelPlatformCouponEdit')?.addEventListener('click',()=>{systemPageState.editingPlatformCouponId=null;renderSystemTab();});
  document.getElementById('platformOfferForm')?.addEventListener('submit',e=>{e.preventDefault();savePlatformOffer();});
  document.getElementById('cancelPlatformOfferEdit')?.addEventListener('click',()=>{systemPageState.editingPlatformOfferId=null;renderSystemTab();});
  document.querySelectorAll('[data-po-edit]').forEach(b=>b.addEventListener('click',()=>{systemPageState.editingPlatformOfferId=b.dataset.poEdit;renderSystemTab();setTimeout(()=>document.getElementById('poTitle')?.focus(),40);}));
  document.querySelectorAll('[data-po-toggle]').forEach(b=>b.addEventListener('click',()=>{const r=(systemPageState.platformOffers||[]).find(x=>String(x.id)===String(b.dataset.poToggle));if(r)togglePlatformOffer(r);}));
  document.querySelectorAll('[data-po-delete]').forEach(b=>b.addEventListener('click',()=>{const r=(systemPageState.platformOffers||[]).find(x=>String(x.id)===String(b.dataset.poDelete));if(r)deletePlatformOffer(r);}));
  document.getElementById('pcDiscountType')?.addEventListener('change',e=>{const input=document.getElementById('pcDiscountValue');const label=document.getElementById('pcDiscountValueLabel');if(!input)return;const pct=e.target.value==='percentage';input.min='1';input.step='1';if(pct){input.max='100';if(Number(input.value)>100)input.value='10';}else{input.removeAttribute('max');if(Number(input.value)<=100)input.value='3000';}if(label)label.textContent=pct?'قيمة الخصم (%)':'قيمة الخصم (د.ع)';});
  document.querySelectorAll('[data-pc-edit]').forEach(b=>b.addEventListener('click',()=>{systemPageState.editingPlatformCouponId=b.dataset.pcEdit;renderSystemTab();setTimeout(()=>document.getElementById('pcCode')?.focus(),40);}));
  document.querySelectorAll('[data-pc-toggle]').forEach(b=>b.addEventListener('click',()=>{const r=systemPageState.platformCoupons.find(x=>String(x.id)===String(b.dataset.pcToggle));if(r)togglePlatformCoupon(r);}));
  document.querySelectorAll('[data-pc-delete]').forEach(b=>b.addEventListener('click',()=>{const r=systemPageState.platformCoupons.find(x=>String(x.id)===String(b.dataset.pcDelete));if(r)deletePlatformCoupon(r);}));
  document.getElementById('settlementSearch')?.addEventListener('input',e=>{systemPageState.settlementSearch=e.target.value;renderSystemTab();setTimeout(()=>document.getElementById('settlementSearch')?.focus(),0);});
  document.getElementById('settlementFilter')?.addEventListener('change',e=>{systemPageState.settlementFilter=e.target.value;renderSystemTab();});
  document.querySelectorAll('[data-settlement-paid]').forEach(b=>b.addEventListener('click',()=>{const r=(systemPageState.couponSettlements||[]).find(x=>String(x.id)===String(b.dataset.settlementPaid));if(r)toggleSettlementPaid(r);}));
  document.getElementById('offersSearch')?.addEventListener('input',e=>{systemPageState.offerSearch=e.target.value;renderSystemTab();setTimeout(()=>document.getElementById('offersSearch')?.focus(),0);});
  document.querySelectorAll('[data-offer-filter]').forEach(b=>b.addEventListener('click',()=>{systemPageState.offerFilter=b.dataset.offerFilter;renderSystemTab();}));
  document.querySelectorAll('[data-offer-action]').forEach(b=>b.addEventListener('click',async()=>{const r=findOfferRow(b.dataset.offerKind,b.dataset.offerId);if(!r)return;const a=b.dataset.offerAction;if(a==='details')openOfferDetails(r,b.dataset.offerKind);else if(a==='edit')await editOffer(r,b.dataset.offerKind);else if(a==='toggle')await toggleOffer(r,b.dataset.offerKind);else if(a==='delete')await deleteOffer(r,b.dataset.offerKind);}));
}
function financeStatusLabel(v){return ({active:'فعال',paused:'موقوف',expired:'منتهي',true:'فعال',false:'موقوف'})[String(v)]||String(v||'—');}
function financeMatchesStore(storeId){return systemPageState.financeStoreFilter==='all'||String(storeId)===String(systemPageState.financeStoreFilter);}
function financeMatchesSearch(r){const q=String(systemPageState.financeSearch||'').trim().toLowerCase();return !q||[systemStoreName(r.store_id),r.plan_name,r.note,r.commission_value].join(' ').toLowerCase().includes(q);}
function filteredCommissions(){return systemPageState.commissions.filter(r=>financeMatchesStore(r.store_id)&&financeMatchesSearch(r)&&(systemPageState.financeStatusFilter==='all'||(systemPageState.financeStatusFilter==='active'&&r.is_active)||(systemPageState.financeStatusFilter==='paused'&&!r.is_active)));}
function filteredSubscriptions(){return systemPageState.subscriptions.filter(r=>financeMatchesStore(r.store_id)&&financeMatchesSearch(r)&&(systemPageState.financeStatusFilter==='all'||String(r.status||'active')===systemPageState.financeStatusFilter));}
function renderSystemFinance() {
  const editC=systemPageState.commissions.find(r=>String(r.id)===String(systemPageState.editingCommissionId||''));
  const editS=systemPageState.subscriptions.find(r=>String(r.id)===String(systemPageState.editingSubscriptionId||''));
  const storeOptionsFor=(selected)=>systemPageState.stores.map(s=>`<option value="${escapeHtml(String(s.id))}" ${selected&&String(selected)===String(s.id)?'selected':''}>${escapeHtml(s.name||systemShort(s.id))}</option>`).join('');
  const filterStores=systemPageState.stores.map(s=>`<option value="${escapeHtml(String(s.id))}" ${String(systemPageState.financeStoreFilter)===String(s.id)?'selected':''}>${escapeHtml(s.name||systemShort(s.id))}</option>`).join('');
  const commissionRows=filteredCommissions();const subscriptionRows=filteredSubscriptions();
  return `<div class="inline-alert info polish4-future-note"><b>العمولات والاشتراكات</b><span>إدارة قواعد العمولة واشتراكات المتاجر مع بحث وفلاتر وتعديل مباشر.</span></div>
  <section class="management-toolbar panel"><label class="search-box">🔎<input id="financeSearch" type="search" value="${escapeHtml(systemPageState.financeSearch||'')}" placeholder="ابحث باسم المتجر أو الخطة..."></label><label>المتجر<select id="financeStoreFilter"><option value="all">كل المتاجر</option>${filterStores}</select></label><label>الحالة<select id="financeStatusFilter"><option value="all" ${systemPageState.financeStatusFilter==='all'?'selected':''}>كل الحالات</option><option value="active" ${systemPageState.financeStatusFilter==='active'?'selected':''}>فعال</option><option value="paused" ${systemPageState.financeStatusFilter==='paused'?'selected':''}>موقوف</option><option value="expired" ${systemPageState.financeStatusFilter==='expired'?'selected':''}>منتهي</option></select></label><button id="resetFinanceFilters" type="button" class="secondary-btn compact">إعادة الضبط</button></section>
  <div class="finance-admin-grid">
    <article class="panel finance-editor"><div class="panel-head"><div><span>${editC?'تعديل قاعدة':'قاعدة جديدة'}</span><h3>${editC?'تعديل قاعدة عمولة':'إضافة قاعدة عمولة'}</h3></div>${editC?'<span class="tag status-pending">وضع التعديل</span>':''}</div><form id="commissionForm"><div class="settings-form-grid"><label>المتجر<select id="commissionStore" required><option value="">اختر متجرًا</option>${storeOptionsFor(editC?.store_id)}</select></label><label>نوع العمولة<select id="commissionType"><option value="percent" ${editC?.commission_type==='percent'?'selected':''}>نسبة مئوية</option><option value="fixed" ${editC?.commission_type==='fixed'?'selected':''}>مبلغ ثابت</option></select></label><label>القيمة<input id="commissionValue" type="number" min="0" step="0.01" value="${escapeHtml(String(editC?.commission_value??0))}" required></label><label>الحالة<select id="commissionActive"><option value="true" ${editC?.is_active!==false?'selected':''}>فعال</option><option value="false" ${editC?.is_active===false?'selected':''}>متوقف</option></select></label><label class="wide-field">ملاحظة<input id="commissionNote" type="text" value="${escapeHtml(editC?.note||'')}" placeholder="ملاحظة داخلية اختيارية"></label></div><div class="inline-actions"><button class="primary-btn compact" type="submit">${editC?'✓ حفظ التعديل':'＋ إضافة قاعدة العمولة'}</button>${editC?'<button id="cancelCommissionEdit" class="secondary-btn compact" type="button">إلغاء التعديل</button>':''}<span id="commissionMessage" class="panel-note"></span></div></form></article>
    <article class="panel finance-editor"><div class="panel-head"><div><span>${editS?'تعديل اشتراك':'اشتراك جديد'}</span><h3>${editS?'تعديل اشتراك متجر':'إضافة اشتراك متجر'}</h3></div>${editS?'<span class="tag status-pending">وضع التعديل</span>':''}</div><form id="subscriptionForm"><div class="settings-form-grid"><label>المتجر<select id="subscriptionStore" required><option value="">اختر متجرًا</option>${storeOptionsFor(editS?.store_id)}</select></label><label>اسم الخطة<input id="subscriptionPlan" type="text" value="${escapeHtml(editS?.plan_name||'شهري')}" required></label><label>القيمة<input id="subscriptionAmount" type="number" min="0" step="1" value="${escapeHtml(String(editS?.amount??0))}" required></label><label>الحالة<select id="subscriptionStatus"><option value="active" ${editS?.status==='active'||!editS?'selected':''}>فعال</option><option value="paused" ${editS?.status==='paused'?'selected':''}>متوقف</option><option value="expired" ${editS?.status==='expired'?'selected':''}>منتهي</option></select></label><label>تاريخ البداية<input id="subscriptionStart" type="date" value="${escapeHtml(String(editS?.starts_at||'').slice(0,10))}"></label><label>تاريخ النهاية<input id="subscriptionEnd" type="date" value="${escapeHtml(String(editS?.ends_at||'').slice(0,10))}"></label><label class="wide-field">ملاحظات<input id="subscriptionNote" type="text" value="${escapeHtml(editS?.note||'')}" placeholder="ملاحظات اختيارية"></label></div><div class="inline-actions"><button class="primary-btn compact" type="submit">${editS?'✓ حفظ التعديل':'＋ إضافة الاشتراك'}</button>${editS?'<button id="cancelSubscriptionEdit" class="secondary-btn compact" type="button">إلغاء التعديل</button>':''}<span id="subscriptionMessage" class="panel-note"></span></div></form></article>
  </div>
  <div class="finance-lists-grid"><article class="panel"><div class="panel-head"><div><span>العمولات</span><h3>قواعد العمولة</h3></div><span class="tag">${fmtNumber(commissionRows.length)} من ${fmtNumber(systemPageState.commissions.length)}</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>المتجر</th><th>نوع العمولة</th><th>القيمة / النسبة</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>${commissionRows.length?commissionRows.map(r=>`<tr><td><strong>${escapeHtml(systemStoreName(r.store_id))}</strong></td><td>${r.commission_type==='fixed'?'مبلغ ثابت':'نسبة مئوية'}</td><td><strong>${fmtNumber(r.commission_value)}${r.commission_type==='fixed'?' د.ع':'%'}</strong></td><td><span class="status-chip ${r.is_active?'status-ready':'status-cancelled'}">${r.is_active?'فعال':'موقوف'}</span></td><td><div class="inline-actions wrap-actions"><button class="secondary-btn tiny" data-commission-edit="${r.id}">تعديل</button><button class="secondary-btn tiny" data-commission-toggle="${r.id}" data-active="${r.is_active?'1':'0'}">${r.is_active?'إيقاف':'تفعيل'}</button><button class="danger-btn tiny" data-commission-delete="${r.id}">حذف</button></div></td></tr>`).join(''):'<tr><td colspan="5" class="muted-cell">لا توجد قواعد مطابقة.</td></tr>'}</tbody></table></div></article>
  <article class="panel"><div class="panel-head"><div><span>الاشتراكات</span><h3>اشتراكات المتاجر</h3></div><span class="tag">${fmtNumber(subscriptionRows.length)} من ${fmtNumber(systemPageState.subscriptions.length)}</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>المتجر</th><th>الخطة</th><th>القيمة</th><th>البداية</th><th>النهاية</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>${subscriptionRows.length?subscriptionRows.map(r=>`<tr><td><strong>${escapeHtml(systemStoreName(r.store_id))}</strong></td><td>${escapeHtml(r.plan_name||'خطة')}</td><td><strong>${fmtMoney(r.amount||0)}</strong></td><td>${r.starts_at?fmtDate(r.starts_at):'—'}</td><td>${r.ends_at?fmtDate(r.ends_at):'—'}</td><td><span class="status-chip ${r.status==='active'?'status-ready':r.status==='expired'?'status-pending':'status-cancelled'}">${financeStatusLabel(r.status||'active')}</span></td><td><div class="inline-actions wrap-actions"><button class="secondary-btn tiny" data-subscription-edit="${r.id}">تعديل</button><button class="secondary-btn tiny" data-subscription-pause="${r.id}" data-status="${escapeHtml(r.status||'active')}">${r.status==='paused'?'تفعيل':'إيقاف'}</button><button class="danger-btn tiny" data-subscription-delete="${r.id}">حذف</button></div></td></tr>`).join(''):'<tr><td colspan="7" class="muted-cell">لا توجد اشتراكات مطابقة.</td></tr>'}</tbody></table></div></article></div>`;
}
async function systemSaveCommission(){const store_id=document.getElementById('commissionStore')?.value;const commission_type=document.getElementById('commissionType')?.value||'percent';const commission_value=Number(document.getElementById('commissionValue')?.value||0);const is_active=document.getElementById('commissionActive')?.value==='true';const note=document.getElementById('commissionNote')?.value.trim()||null;const msg=document.getElementById('commissionMessage');if(!store_id)return msg&&(msg.textContent='اختر متجرًا.');const id=systemPageState.editingCommissionId;const q=id?supabase.from('admin_commission_rules').update({store_id,commission_type,commission_value,is_active,note,updated_at:new Date().toISOString()}).eq('id',id).select().single():supabase.from('admin_commission_rules').insert({store_id,commission_type,commission_value,is_active,note}).select().single();const {data,error}=await q;if(error){if(msg)msg.textContent='تعذر الحفظ: '+error.message;return;}await systemAudit(id?'edit_commission':'create_commission','commission_rule',data?.id||id,{store_id,commission_type,commission_value});systemPageState.editingCommissionId=null;await loadSystemData();renderSystemTab();}
async function systemToggleCommission(id,current){const {error}=await supabase.from('admin_commission_rules').update({is_active:!current,updated_at:new Date().toISOString()}).eq('id',id);if(error)return alert('تعذر تحديث العمولة: '+error.message);await systemAudit('toggle_commission','commission_rule',id,{is_active:!current});await loadSystemData();renderSystemTab();}
async function systemDeleteCommission(id){if(!confirm('حذف قاعدة العمولة؟'))return;const {error}=await supabase.from('admin_commission_rules').delete().eq('id',id);if(error)return alert('تعذر الحذف: '+error.message);await systemAudit('delete_commission','commission_rule',id);await loadSystemData();renderSystemTab();}
async function systemSaveSubscription(){const store_id=document.getElementById('subscriptionStore')?.value;const plan_name=document.getElementById('subscriptionPlan')?.value.trim();const amount=Number(document.getElementById('subscriptionAmount')?.value||0);const status=document.getElementById('subscriptionStatus')?.value||'active';const starts_at=document.getElementById('subscriptionStart')?.value||null;const ends_at=document.getElementById('subscriptionEnd')?.value||null;const note=document.getElementById('subscriptionNote')?.value.trim()||null;const msg=document.getElementById('subscriptionMessage');if(!store_id||!plan_name)return msg&&(msg.textContent='اختر المتجر واكتب اسم الخطة.');const id=systemPageState.editingSubscriptionId;const payload={store_id,plan_name,amount,status,starts_at,ends_at,note};if(id)payload.updated_at=new Date().toISOString();const q=id?supabase.from('admin_subscriptions').update(payload).eq('id',id).select().single():supabase.from('admin_subscriptions').insert(payload).select().single();const {data,error}=await q;if(error){if(msg)msg.textContent='تعذر الحفظ: '+error.message;return;}await systemAudit(id?'edit_subscription':'create_subscription','subscription',data?.id||id,{store_id,plan_name,amount,status});systemPageState.editingSubscriptionId=null;await loadSystemData();renderSystemTab();}
async function systemToggleSubscription(id,status){const next=status==='paused'?'active':'paused';const {error}=await supabase.from('admin_subscriptions').update({status:next,updated_at:new Date().toISOString()}).eq('id',id);if(error)return alert('تعذر تحديث الاشتراك: '+error.message);await systemAudit('toggle_subscription','subscription',id,{status:next});await loadSystemData();renderSystemTab();}
async function systemDeleteSubscription(id){if(!confirm('حذف الاشتراك؟'))return;const {error}=await supabase.from('admin_subscriptions').delete().eq('id',id);if(error)return alert('تعذر الحذف: '+error.message);await systemAudit('delete_subscription','subscription',id);await loadSystemData();renderSystemTab();}
function wireSystemFinance(){
  document.getElementById('commissionForm')?.addEventListener('submit',e=>{e.preventDefault();systemSaveCommission();});document.getElementById('subscriptionForm')?.addEventListener('submit',e=>{e.preventDefault();systemSaveSubscription();});
  document.getElementById('cancelCommissionEdit')?.addEventListener('click',()=>{systemPageState.editingCommissionId=null;renderSystemTab();});document.getElementById('cancelSubscriptionEdit')?.addEventListener('click',()=>{systemPageState.editingSubscriptionId=null;renderSystemTab();});
  document.getElementById('financeSearch')?.addEventListener('input',e=>{systemPageState.financeSearch=e.target.value;renderSystemTab();setTimeout(()=>{const el=document.getElementById('financeSearch');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);}},0);});document.getElementById('financeStoreFilter')?.addEventListener('change',e=>{systemPageState.financeStoreFilter=e.target.value;renderSystemTab();});document.getElementById('financeStatusFilter')?.addEventListener('change',e=>{systemPageState.financeStatusFilter=e.target.value;renderSystemTab();});document.getElementById('resetFinanceFilters')?.addEventListener('click',()=>{systemPageState.financeSearch='';systemPageState.financeStoreFilter='all';systemPageState.financeStatusFilter='all';renderSystemTab();});
  document.querySelectorAll('[data-commission-edit]').forEach(b=>b.addEventListener('click',()=>{systemPageState.editingCommissionId=b.dataset.commissionEdit;renderSystemTab();}));document.querySelectorAll('[data-commission-toggle]').forEach(b=>b.addEventListener('click',()=>systemToggleCommission(b.dataset.commissionToggle,b.dataset.active==='1')));document.querySelectorAll('[data-commission-delete]').forEach(b=>b.addEventListener('click',()=>systemDeleteCommission(b.dataset.commissionDelete)));
  document.querySelectorAll('[data-subscription-edit]').forEach(b=>b.addEventListener('click',()=>{systemPageState.editingSubscriptionId=b.dataset.subscriptionEdit;renderSystemTab();}));document.querySelectorAll('[data-subscription-pause]').forEach(b=>b.addEventListener('click',()=>systemToggleSubscription(b.dataset.subscriptionPause,b.dataset.status)));document.querySelectorAll('[data-subscription-delete]').forEach(b=>b.addEventListener('click',()=>systemDeleteSubscription(b.dataset.subscriptionDelete)));
}

let supportUnreadState={count:0, groups:[],error:'',loaded:false};
let supportUnreadQueue=Promise.resolve();
function supportUnreadCount(source,id){return Number(supportUnreadState.groups.find(g=>g.source===source&&String(g.conversation_id)===String(id))?.count||0);}
function updateSupportBell(){
  const badge=document.getElementById('supportBellBadge'); if(!badge)return;
  const {count,error}=supportUnreadState;
  badge.textContent=error?'!':count>99?'99+':String(count);
  badge.title=error?'تعذر تحديث عداد الدعم':`${count} رسالة دعم غير مقروءة`;
  badge.classList.toggle('hidden',!error&&count===0);
  document.getElementById('supportBellBtn')?.setAttribute('aria-label',error?'الدعم — تعذر تحديث العداد':`الدعم — ${count} رسالة غير مقروءة`);
}
function refreshSupportUnread(){
  const run=async()=>{
    if(!document.getElementById('supportBellBtn'))return;
    try{
      const {data,error}=await supabase.rpc('hala_admin_support_unread_r19');
      if(error)throw Error(error.message);
      if(!data||!Array.isArray(data.groups)||!Number.isSafeInteger(Number(data.count))||Number(data.count)<0)throw Error('INVALID_SUPPORT_COUNT');
      supportUnreadState={count:Number(data.count),groups:data.groups,error:'',loaded:true};
    }catch(e){supportUnreadState={...supportUnreadState,error:e.message||String(e)};}
    updateSupportBell();
  };
  const next=supportUnreadQueue.then(run,run);supportUnreadQueue=next.catch(()=>{});return next;
}
// R23: resolve only accounts referenced by the support list; never persist names locally.
async function resolveSupportAccountNames(customerRows,partnerRows){
  const uuid=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
  const ids=values=>[...new Set(values.filter(uuid).map(String))];
  const cleanName=v=>String(v||'').trim();
  const chunks=async(values,query)=>{
    const results=[];
    for(let i=0;i<values.length;i+=100){
      try{const {data,error}=await query(values.slice(i,i+100));if(error)throw error;results.push(...(Array.isArray(data)?data:[]));}
      catch(e){console.warn('Support identity lookup failed:',e.message||String(e));}
    }
    return results;
  };
  const userIds=ids(customerRows.map(r=>r.customer_id).concat(partnerRows.map(r=>r.user_id)));
  const partnerIds=ids(partnerRows.map(r=>r.user_id));
  const storeIds=ids(partnerRows.map(r=>r.store_id));
  const [identity,profiles,stores]=await Promise.all([
    chunks(userIds,async group=>{
      let result=await supabase.rpc('admin_customer_identity_v57').select('user_id,metadata_full_name,account_role').in('user_id',group);
      if(result.error&&['PGRST202','42883'].includes(result.error.code))result=await supabase.rpc('admin_account_identity_v39').select('user_id,metadata_full_name,account_role').in('user_id',group);
      return result;
    }),
    chunks(partnerIds,group=>supabase.from('partner_profiles').select('id,full_name,partner_type').in('id',group)),
    chunks(storeIds,group=>supabase.from('stores').select('id,owner_id,name').in('id',group))
  ]);
  const byUser=new Map(identity.map(r=>[String(r.user_id),r]));
  const byPartner=new Map(profiles.map(r=>[String(r.id),r]));
  const byStore=new Map(stores.map(r=>[String(r.id),r]));
  for(const row of customerRows){
    row.__supportName=cleanName(byUser.get(String(row.customer_id))?.metadata_full_name);
  }
  for(const row of partnerRows){
    const user=byUser.get(String(row.user_id));
    const profile=byPartner.get(String(row.user_id));
    const store=byStore.get(String(row.store_id));
    const ownedStore=store&&String(store.owner_id)===String(row.user_id)?store:null;
    const role=String(profile?.partner_type||user?.account_role||'').toLowerCase();
    row.__supportRole=['driver','courier'].includes(role)||String(row.category||'').startsWith('driver_')?'driver':ownedStore||['store','business','merchant','restaurant','store_owner'].includes(role)?'store':role;
    row.__supportName=(row.__supportRole==='store'?cleanName(ownedStore?.name):'')||cleanName(profile?.full_name)||cleanName(user?.metadata_full_name);
  }
}
function supportAccountDisplay(row){
  return row.__supportName||systemShort(pick(row,['customer_id','user_id','partner_id','owner_id','driver_id'],'—'));
}
async function loadSupportOnly(){
  const read=async tables=>{
    for(const table of tables){
      const rows=[];
      try{for(let offset=0;;offset+=500){const {data,error}=await supabase.from(table).select('*').order('id',{ascending:true}).range(offset,offset+499);if(error)throw Error(error.message);rows.push(...(data||[]));if((data||[]).length<500)return {table,rows};}}
      catch(e){console.warn('Support list read failed:',table,e.message);}
    }
    return null;
  };
  const [customer,partner]=await Promise.all([read(['customer_support_conversations','support_tickets']),read(['partner_support_tickets'])]);
  await resolveSupportAccountNames(customer?.rows||[],partner?.rows||[]);
  if(customer){systemPageState.support=customer.rows;systemPageState.supportTable=customer.table;}
  if(partner){systemPageState.partnerSupport=partner.rows;systemPageState.partnerSupportTable=partner.table;}
  systemPageState.supportListError=!customer||!partner;
}
let supportRefreshRunning=false, supportRefreshAgain=false;
async function refreshSupportRealtimeUi() {
  if(supportRefreshRunning){supportRefreshAgain=true;return;}
  supportRefreshRunning=true;
  try {
    const supportOpen=systemPageState.tab==='support'&&document.getElementById('systemTabContent')||document.getElementById('supportConversationModal');
    await Promise.all([loadAdminNotifications(),refreshSupportUnread(),supportOpen?loadSupportOnly():Promise.resolve()]);
    if (['support','pin-customers','pin-partners','phone-verification'].includes(systemPageState.tab) && document.getElementById('systemTabContent')) {
      renderSystemTab();
    }
    if (document.getElementById('adminNotificationPanel')) renderNotificationPanel();
    const modal=document.getElementById('supportConversationModal');
    if (modal) {
      const source=modal.dataset.supportSource||'';
      const id=modal.dataset.supportConversationId||'';
      const found=supportConversationSource(id,source);
      if(found.row){
        const messages=await loadSupportConversationMessages(found.source,found.row);
        const list=document.getElementById('supportMessageList');
        if(list && modal===document.getElementById("supportConversationModal")){
          list.innerHTML=renderSupportMessageRows(messages,found.source,found.row);
          list.scrollTop=list.scrollHeight;
          if(document.visibilityState==='visible') await markAdminSupportRead(found.source,found.row.id,messages);
        }
      }
    }
  } catch (e) {
    console.warn('Support realtime refresh failed:', e?.message||e);
  } finally {supportRefreshRunning=false;if(supportRefreshAgain){supportRefreshAgain=false;scheduleSupportRealtimeRefresh();}}
}
function scheduleSupportRealtimeRefresh(){
  clearTimeout(systemSupportRealtimeTimer);
  systemSupportRealtimeTimer=setTimeout(refreshSupportRealtimeUi,120);
}
function startSystemSupportRealtimeSafetyRefresh(){
  clearInterval(systemSupportRealtimeSafetyTimer);
  // Safety net only: Realtime remains the primary path. This makes PIN requests
  // appear automatically even after a temporary websocket/network interruption.
  systemSupportRealtimeSafetyTimer=setInterval(()=>{
    if(document.visibilityState==='visible') refreshSupportRealtimeUi();
  },12000);
}
function scheduleSystemSupportRealtimeReconnect(){
  clearTimeout(systemSupportRealtimeRetryTimer);
  systemSupportRealtimeRetryTimer=setTimeout(()=>startSystemSupportRealtime(),2500);
}
async function startSystemSupportRealtime(){
  if(!supabase)return;
  clearTimeout(systemSupportRealtimeRetryTimer);
  if(systemSupportRealtimeChannel){
    try{await supabase.removeChannel(systemSupportRealtimeChannel);}catch(_){ }
    systemSupportRealtimeChannel=null;
  }
  systemSupportRealtimeStatus='connecting';
  systemSupportRealtimeChannel=supabase
    .channel('admin-support-realtime')
    .on('postgres_changes',{event:'*',schema:'public',table:'customer_support_conversations'},scheduleSupportRealtimeRefresh)
    .on('postgres_changes',{event:'*',schema:'public',table:'customer_support_messages'},scheduleSupportRealtimeRefresh)
    .on('postgres_changes',{event:'*',schema:'public',table:'partner_support_tickets'},scheduleSupportRealtimeRefresh)
    .on('postgres_changes',{event:'*',schema:'public',table:'partner_support_messages'},scheduleSupportRealtimeRefresh)
    .on('postgres_changes',{event:'*',schema:'public',table:'phone_pin_reset_requests'},scheduleSupportRealtimeRefresh)
    .on('postgres_changes',{event:'*',schema:'public',table:'customer_phone_verification_requests'},scheduleSupportRealtimeRefresh)
    .on('postgres_changes',{event:'*',schema:'public',table:'stores'},scheduleSupportRealtimeRefresh)
    .on('postgres_changes',{event:'*',schema:'public',table:'admin_store_reviews'},scheduleSupportRealtimeRefresh)
    .on('postgres_changes',{event:'*',schema:'public',table:'partner_profiles'},scheduleSupportRealtimeRefresh)
    .on('postgres_changes',{event:'*',schema:'public',table:'admin_driver_reviews'},scheduleSupportRealtimeRefresh)
    .subscribe((status)=>{
      systemSupportRealtimeStatus=String(status||'').toLowerCase();
      if(status==='SUBSCRIBED'){
        refreshSupportRealtimeUi();
        startSystemSupportRealtimeSafetyRefresh();
      }else if(['CHANNEL_ERROR','TIMED_OUT'].includes(status)){
        scheduleSystemSupportRealtimeReconnect();
      }
    });
}
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'){
    refreshSupportRealtimeUi();
    if(!['subscribed','connecting'].includes(systemSupportRealtimeStatus)) startSystemSupportRealtime();
  }
});
window.addEventListener('online',()=>{
  refreshSupportRealtimeUi();
  startSystemSupportRealtime();
});
function renderSupportMessageRows(messages,source,conversation){
  const defaultRole=source==='partner'?supportActorLabel(pick(conversation,['partner_type','role','sender_role'],'partner'),'الشريك'):'العميل';
  const sorted=[...(messages||[])].sort((a,b)=>new Date(a.created_at||0)-new Date(b.created_at||0));
  return sorted.length?sorted.map(m=>{const actor=supportActorLabel(m.role,defaultRole);const isAdmin=actor==='الإدارة';return `<div class="support-message-row ${isAdmin?'admin':'customer'}"><strong>${escapeHtml(actor)}</strong><p>${escapeHtml(m.text||'—')}</p><small>${fmtDate(m.created_at)}</small></div>`;}).join(''):'<div class="muted-cell">لا توجد رسائل داخل هذه المحادثة.</div>';
}

function supportActorLabel(role, fallback='المستخدم') {
  const v=String(role||'').toLowerCase();
  if(['admin','support','management'].includes(v)) return 'الإدارة';
  if(['business','store','store_owner','merchant'].includes(v)) return 'المتجر';
  if(['driver','courier'].includes(v)) return 'السائق';
  if(['customer','client','user'].includes(v)) return 'العميل';
  return fallback;
}
function supportConversationSource(id, requestedSource='') {
  if(requestedSource==='partner') return {source:'partner',row:systemPageState.partnerSupport.find(r=>String(r.id)===String(id))};
  if(requestedSource==='customer') return {source:'customer',row:systemPageState.support.find(r=>String(r.id)===String(id))};
  const customer=systemPageState.support.find(r=>String(r.id)===String(id));
  return customer?{source:'customer',row:customer}:{source:'partner',row:systemPageState.partnerSupport.find(r=>String(r.id)===String(id))};
}
async function readSupportMessagePages(table,foreignKey,id){
  const rows=[];
  for(let offset=0;;offset+=500){
    const {data,error}=await supabase.from(table).select('*').eq(foreignKey,id).order('created_at',{ascending:true}).order('id',{ascending:true}).range(offset,offset+499);
    if(error)throw Object.assign(Error(error.message),{code:error.code});
    rows.push(...(data||[]));if((data||[]).length<500)return rows;
  }
}
async function loadSupportConversationMessages(source, conversation) {
  if(source==='customer') {
    const data=await readSupportMessagePages('customer_support_messages','conversation_id',conversation.id);
    return (data||[]).map(m=>({eventKey:'customer-message:'+m.id,role:pick(m,['sender_type','sender_role'],'customer'),text:pick(m,['message','body','text'],'—'),created_at:pick(m,['created_at','sent_at'],null)}));
  }
  const seed=[];
  const firstText=pick(conversation,['message','body','description','details','content'],'');
  if(firstText) seed.push({eventKey:'partner-ticket:'+conversation.id,role:pick(conversation,['partner_type','role','sender_role','type'],'partner'),text:firstText,created_at:pick(conversation,['created_at'],null)});
  try {
    const data=await readSupportMessagePages('partner_support_messages','ticket_id',conversation.id);
    if(data?.length) return [...seed,...data.map(m=>({eventKey:'partner-message:'+m.id,role:pick(m,['sender_role','sender_type','role'],'partner'),text:pick(m,['message','body','text'],'—'),created_at:pick(m,['created_at','sent_at'],null)}))];
  } catch (e) {if(!['42P01','PGRST205','PGRST204'].includes(e.code))throw e;}
  const adminReply=pick(conversation,['admin_reply','reply','response','admin_response'],'');
  if(adminReply) seed.push({role:'admin',text:adminReply,created_at:pick(conversation,['admin_replied_at','updated_at'],null)});
  return seed;
}
async function sendAdminSupportReply(source, conversation, text) {
  const clean=String(text||'').trim();
  if(!clean) throw new Error('اكتب الرد أولًا.');
  const {data:{user}}=await supabase.auth.getUser();
  if(source==='customer') {
    const payload={conversation_id:conversation.id,sender_type:'support',message:clean};
    if(user?.id) payload.sender_id=user.id;
    let {error}=await supabase.from('customer_support_messages').insert(payload);
    if(error && /sender_id|column/i.test(error.message||'')) {
      delete payload.sender_id;
      ({error}=await supabase.from('customer_support_messages').insert(payload));
    }
    if(error) throw new Error(error.message);
    await supabase.from(systemPageState.supportTable||'customer_support_conversations').update({status:'in_progress',updated_at:new Date().toISOString()}).eq('id',conversation.id);
    return;
  }
  // Stage 18 SQL adds a message table for store/driver support and keeps a latest-reply mirror on the ticket.
  const messagePayload={ticket_id:conversation.id,sender_role:'admin',message:clean};
  if(user?.id) messagePayload.sender_id=user.id;
  const {error:msgError}=await supabase.from('partner_support_messages').insert(messagePayload);
  if(msgError) throw new Error(msgError.message+' — شغّل admin_stage18_support_replies.sql مرة واحدة في Supabase.');
  const update={admin_reply:clean,admin_replied_at:new Date().toISOString(),status:'in_progress',updated_at:new Date().toISOString()};
  const {error:updateError}=await supabase.from('partner_support_tickets').update(update).eq('id',conversation.id);
  if(updateError) console.warn('تم حفظ الرد في سجل الرسائل لكن تعذر تحديث ملخص التذكرة:',updateError.message);
}
async function markAdminSupportRead(source, conversationId, messages=[]){
  if(!conversationId||document.visibilityState!=='visible')return;
  if(supportUnreadState.loaded&&!supportUnreadState.error&&!supportUnreadCount(source,conversationId))return;
  const keys=[...new Set(messages.map(m=>m.eventKey).filter(Boolean))];
  if(!keys.length)return;
  // Shared server receipt, not localStorage. Only displayed event IDs are acknowledged.
  try{
    for(let i=0;i<keys.length;i+=500){
      const {error}=await supabase.rpc('hala_admin_support_mark_read_r19',{p_source:source,p_conversation_id:conversationId,p_event_keys:keys.slice(i,i+500)});
      if(error)throw Error(error.message);
    }
    await refreshSupportUnread();
    if(systemPageState.tab==='support'&&document.getElementById('systemTabContent'))renderSystemTab();
  }catch(e){console.warn('Support receipt failed:',e?.message||e);}
}
async function openSupportConversation(conversationId, requestedSource='') {
  if(!conversationId) return;
  const found=supportConversationSource(conversationId,requestedSource);let conversation=found.row;const source=found.source;
  if(!conversation && ['customer','partner'].includes(requestedSource)){
    const table=requestedSource==='partner'?'partner_support_tickets':'customer_support_conversations';
    const {data,error}=await supabase.from(table).select('*').eq('id',conversationId).maybeSingle();
    if(!error&&data){conversation=data;const key=requestedSource==='partner'?'partnerSupport':'support';systemPageState[key].push(data);}
  }
  if(!conversation){alert('تعذر العثور على التذكرة.');return;}
  if(!conversation.__supportName)await resolveSupportAccountNames(source==='customer'?[conversation]:[],source==='partner'?[conversation]:[]);
  let messages=[];try{messages=await loadSupportConversationMessages(source,conversation);}catch(e){alert('تعذر فتح رسائل الدعم: '+e.message);return;}
  const overlay=document.createElement('div');overlay.className='modal-overlay';overlay.id='supportConversationModal';
  const subject=pick(conversation,['subject_ar','subject','subject_en','title'],'محادثة دعم');
  overlay.dataset.supportSource=source;
  overlay.dataset.supportConversationId=String(conversation.id||'');
  overlay.innerHTML=`<section class="modal-card support-modal"><div class="modal-head"><div><span class="pill">${source==='partner'?'دعم المتجر / السائق':'دعم العميل'}</span><h2>${escapeHtml(subject)}</h2><p class="modal-subtitle">${escapeHtml(supportAccountDisplay(conversation))}</p><p class="modal-subtitle">المحادثة تتحدث تلقائيًا عند وصول أي رسالة جديدة.</p></div><button class="icon-btn" id="closeSupportModal">✕</button></div><div class="support-message-list" id="supportMessageList">${renderSupportMessageRows(messages,source,conversation)}</div><form id="supportReplyForm" class="support-reply-composer"><label>رد الإدارة<textarea id="supportReplyText" rows="4" maxlength="2000" placeholder="اكتب الرد هنا..." required></textarea></label><div class="support-reply-actions"><span id="supportReplyMessage" class="panel-note"></span><button class="primary-btn compact" id="sendSupportReply" type="submit">إرسال الرد</button></div></form></section>`;
  document.getElementById('supportConversationModal')?.remove();
  document.body.appendChild(overlay);
  if(document.visibilityState==='visible'){
    void markAdminSupportRead(source,conversation.id,messages);
    // Preserve the pre-existing read integration for legacy consumers.
    void (async()=>{try{const {error}=await supabase.rpc('admin_mark_support_ticket_read_v1',{p_source:source,p_id:conversation.id});if(error)console.warn('Legacy support read:',error.message);}catch(e){console.warn('Legacy support read:',e);}})();
  }
  requestAnimationFrame(()=>{const list=document.getElementById('supportMessageList');if(list)list.scrollTop=list.scrollHeight;});
  const close=()=>overlay.remove();document.getElementById('closeSupportModal').onclick=close;overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  document.getElementById('supportReplyForm').addEventListener('submit',async e=>{e.preventDefault();const btn=document.getElementById('sendSupportReply');const msg=document.getElementById('supportReplyMessage');const input=document.getElementById('supportReplyText');const text=input.value.trim();if(!text)return;btn.disabled=true;btn.textContent='جارٍ الإرسال...';msg.textContent='';try{await sendAdminSupportReply(source,conversation,text);messages=await loadSupportConversationMessages(source,conversation);document.getElementById('supportMessageList').innerHTML=renderSupportMessageRows(messages,source,conversation);const list=document.getElementById('supportMessageList');if(list)list.scrollTop=list.scrollHeight;input.value='';msg.textContent='تم إرسال الرد وحفظه بنجاح.';await loadSupportOnly();await markAdminSupportRead(source,conversation.id,messages);}catch(err){msg.textContent='تعذر إرسال الرد: '+err.message;}finally{btn.disabled=false;btn.textContent='إرسال الرد';}});
}

function pinResetRoleLabel(role){return role==='driver'?'سائق':role==='business'?'متجر':'عميل';}
function pinResetStatusLabel(status){return ({pending:'بانتظار الإدارة',issued:'تم إصدار رمز',completed:'مكتمل',rejected:'مرفوض',expired:'منتهي',cancelled:'ملغي'})[String(status||'').toLowerCase()]||String(status||'—');}
function normalizePhoneForCall(phone){
  const raw=String(phone||'').trim();
  if(!raw) return '';
  return raw.replace(/[^\d+]/g,'');
}
function normalizePhoneForWhatsApp(phone){
  let digits=String(phone||'').replace(/\D/g,'');
  if(!digits) return '';
  if(digits.startsWith('00964')) digits=digits.slice(2);
  else if(digits.startsWith('00')) digits=digits.slice(2);
  if(digits.startsWith('964')) return digits;
  if(digits.startsWith('0')) return `964${digits.slice(1)}`;
  return digits;
}
function pinWhatsAppMessage(role,code){
  return `رمز استرجاع PIN الخاص بحساب هلا طلب هو: ${code}\nصلاحية الرمز 30 دقيقة.\nيرجى عدم مشاركة الرمز مع أي شخص.`;
}
function openPhoneCall(phone){
  const value=normalizePhoneForCall(phone);
  if(!value){alert('رقم الهاتف غير متوفر.');return;}
  window.location.href=`tel:${value}`;
}
function openPinWhatsApp(phone,role,code){
  const value=normalizePhoneForWhatsApp(phone);
  if(!value){alert('رقم الهاتف غير متوفر لفتح واتساب.');return;}
  const text=encodeURIComponent(pinWhatsAppMessage(role,code));
  window.open(`https://wa.me/${value}?text=${text}`,'_blank','noopener,noreferrer');
}
function securityHistoryToolbar(tab,error){
  const history=!!systemPageState.securityHistory[tab];
  return `${error?`<div class="inline-alert warning">تعذر تحديث الطلبات: ${escapeHtml(error)}. لا تعتمد على الأعداد حتى إعادة الاتصال.</div>`:''}<div class="pin-recovery-filters"><button type="button" class="system-tab ${!history?'active':''}" data-security-history="pending">بانتظار إصدار الرمز</button><button type="button" class="system-tab ${history?'active':''}" data-security-history="history">آخر الطلبات المعالجة</button></div>${history?'<p class="muted-cell">آخر طلب لكل حساب. إصدار الرمز لا يعني تأكيد تسليمه عبر واتساب. أعد فتح الرمز فقط عند الحاجة.</p>':''}`;
}
function wireSecurityHistory(tab){
  document.querySelectorAll('[data-security-history]').forEach(b=>b.addEventListener('click',()=>{systemPageState.securityHistory[tab]=b.dataset.securityHistory==='history';renderSystemTab();}));
}
const securityActionsInFlight=new Set();
async function verifySecurityAction(kind,id,allowIssued=false){
  await loadAdminNotifications();
  const error=kind==='pin'?systemPageState.pinResetLoadError:systemPageState.phoneVerificationLoadError;
  if(error)throw Error('تعذر التحقق من أحدث حالة الطلب. حاول مرة أخرى.');
  const rows=kind==='pin'?systemPageState.pinResets:systemPageState.phoneVerifications;
  const row=latestSecurityRequests(rows,kind).find(r=>String(r.id)===String(id));
  if(!row)throw Error('يوجد طلب أحدث لهذا الحساب. تم تحديث القائمة.');
  if(row.status==='pending'&&!row.issued_at)return row;
  if(allowIssued&&row.status==='issued')return row;
  throw Error('تمت معالجة هذا الطلب مسبقاً. تم تحديث القائمة.');
}
function securityActionError(e){
  const message=String(e?.message||e);
  return /NEWER_REQUEST_EXISTS|REQUEST_NOT_OPEN|RESET_REQUEST_NOT_OPEN/.test(message)?'يوجد طلب أحدث أو تمت معالجة الطلب. تم تحديث القائمة.':message;
}
async function runSecurityIssue(kind,id,button,issue){
  const key=`${kind}:${id}`;
  if(securityActionsInFlight.has(key))return;
  const history=!!systemPageState.securityHistory[systemPageState.tab];
  if(history&&!confirm(kind==='phone'?'هل تريد عرض رمز التأكيد لهذا الطلب مرة أخرى؟':'إعادة عرض أو إصدار الرمز قد يغير الرمز السابق حسب إعدادات الخادم. هل تريد المتابعة؟'))return;
  securityActionsInFlight.add(key);button.disabled=true;
  try{await verifySecurityAction(kind,id,history);await issue(id);}
  catch(e){alert('تعذر إصدار الرمز: '+securityActionError(e));}
  finally{await loadAdminNotifications();if(['pin-customers','pin-partners','phone-verification'].includes(systemPageState.tab))renderSystemTab();securityActionsInFlight.delete(key);button.disabled=false;}
}
async function issuePinRecoveryCode(requestId){
  const request=(systemPageState.pinResets||[]).find(r=>String(r.id)===String(requestId))||{};
  const phone=String(request.phone_e164||request.phone||request.phone_number||request.mobile||'').trim();
  const role=String(request.account_role||'customer');
  const {data,error}=await supabase.rpc('admin_issue_phone_pin_reset_code',{p_request_id:requestId});
  if(error) throw new Error(error.message);
  const row=Array.isArray(data)?data[0]:data;
  if(!row?.recovery_code) throw new Error('لم يرجع الخادم رمز الاسترجاع.');
  const code=String(row.recovery_code);
  const overlay=document.createElement('div');overlay.className='modal-overlay';
  overlay.innerHTML=`<section class="modal-card small-modal pin-code-modal"><div class="modal-head"><div><span class="pill">استرجاع PIN</span><h2>رمز الاسترجاع: <span dir="ltr">${escapeHtml(code)}</span></h2><p class="modal-subtitle">${escapeHtml(pinResetRoleLabel(role))} · <span dir="ltr">${escapeHtml(phone||'رقم غير متوفر')}</span><br>يبقى نفس الرمز لهذا الحساب لمدة 30 دقيقة من وقت إصداره.</p></div><button class="icon-btn" id="pinCodeClose">×</button></div><div class="pin-ready-message"><strong>رسالة واتساب جاهزة:</strong><p>${escapeHtml(pinWhatsAppMessage(role,code)).replace(/\n/g,'<br>')}</p></div><div class="inline-actions pin-contact-actions"><button class="primary-btn" id="pinWhatsAppBtn">💬 واتساب وإرسال الرمز</button><button class="secondary-btn" id="pinCallBtn">📞 اتصال</button><button class="secondary-btn" id="pinCodeCopy">نسخ الرمز</button></div></section>`;
  document.body.appendChild(overlay);
  const close=()=>overlay.remove();overlay.querySelector('#pinCodeClose').onclick=close;overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  overlay.querySelector('#pinCodeCopy').onclick=async()=>{try{await navigator.clipboard.writeText(code);overlay.querySelector('#pinCodeCopy').textContent='تم النسخ ✓';}catch(_){alert('الرمز: '+code);}};
  overlay.querySelector('#pinCallBtn').onclick=()=>openPhoneCall(phone);
  overlay.querySelector('#pinWhatsAppBtn').onclick=()=>openPinWhatsApp(phone,role,code);
}
async function rejectPinRecovery(requestId){
  if(!confirm('رفض طلب استرجاع PIN؟')) return;
  try{await verifySecurityAction('pin',requestId);const {error}=await supabase.rpc('admin_reject_phone_pin_reset',{p_request_id:requestId});if(error)throw Error(error.message);}catch(e){alert('تعذر رفض الطلب: '+securityActionError(e));}
  await loadAdminNotifications();renderSystemTab();
}
function pinResetRowsFor(scope='customer',source=systemPageState.pinResets){
  let rows=[...source].sort((a,b)=>new Date(b.requested_at||0)-new Date(a.requested_at||0));
  if(scope==='customer') return rows.filter(r=>String(r.account_role||'')==='customer');
  rows=rows.filter(r=>['business','driver'].includes(String(r.account_role||'')));
  const f=systemPageState.pinPartnerFilter||'all';
  return f==='all'?rows:rows.filter(r=>String(r.account_role||'')===f);
}
function renderPinResetRequests(scope='customer'){
  if(!systemPageState.pinResetTable) return `<div class="inline-alert warning">تعذر تحميل طلبات الاسترجاع: ${escapeHtml(systemPageState.pinResetLoadError||'أعد المحاولة')}</div>`;
  const tab=scope==='customer'?'pin-customers':'pin-partners';
  const latest=latestSecurityRequests(systemPageState.pinResets,'pin');
  const open=pinResetRowsFor(scope,pendingSecurityRequests(systemPageState.pinResets,'pin'));
  const rows=systemPageState.securityHistory[tab]?pinResetRowsFor(scope,latest.filter(r=>!pendingSecurityRequests([r],'pin').length)):open;
  const isPartners=scope==='partners';
  const partnerFilters=isPartners?`<div class="pin-recovery-filters"><button class="system-tab ${systemPageState.pinPartnerFilter==='all'?'active':''}" data-pin-partner-filter="all">الكل</button><button class="system-tab ${systemPageState.pinPartnerFilter==='business'?'active':''}" data-pin-partner-filter="business">المتاجر</button><button class="system-tab ${systemPageState.pinPartnerFilter==='driver'?'active':''}" data-pin-partner-filter="driver">السائقون</button></div>`:'';
  const title=isPartners?'استرجاع PIN المتاجر والسائقين':'استرجاع PIN العملاء';
  const note=isPartners?'طلبات استرجاع PIN الخاصة بالشركاء. تحقق من صاحب الحساب قبل إصدار الرمز.':'طلبات استرجاع PIN الخاصة بالعملاء فقط. تحقق من صاحب الرقم قبل إصدار الرمز.';
  return `<div class="pin-recovery-filters"><button type="button" class="system-tab ${scope==='customer'?'active':''}" data-system-tab="pin-customers">العملاء</button><button type="button" class="system-tab ${scope==='partners'?'active':''}" data-system-tab="pin-partners">الشركاء</button></div>${securityHistoryToolbar(tab,systemPageState.pinResetLoadError)}<section class="pin-recovery-hero"><div><span class="pill">استرجاع الحساب</span><h3>${title}</h3><p>${note} الرمز من 6 أرقام، ويبقى نفسه للحساب لمدة 30 دقيقة من وقت إصداره.</p></div><div class="pin-recovery-kpi"><strong>${fmtNumber(open.length)}</strong><span>بانتظار إصدار الرمز</span></div></section>${partnerFilters}<section class="panel"><div class="table-wrap"><table class="data-table"><thead><tr><th>النوع</th><th>رقم الهاتف</th><th>الحالة</th><th>وقت الطلب</th><th>انتهاء الرمز</th><th>الإجراء</th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr data-pin-row="${escapeHtml(String(r.id))}"><td data-label="النوع"><span class="tag">${escapeHtml(pinResetRoleLabel(r.account_role))}</span></td><td data-label="رقم الهاتف" dir="ltr"><strong>${escapeHtml(r.phone_e164||'—')}</strong></td><td data-label="الحالة"><span class="status-chip">${escapeHtml(pinResetStatusLabel(r.status))}</span></td><td data-label="وقت الطلب">${fmtDate(r.requested_at||r.updated_at)}</td><td data-label="انتهاء الرمز">${r.code_expires_at?fmtDate(r.code_expires_at):'—'}</td><td data-label="الإجراء">${['pending','issued'].includes(String(r.status||'').toLowerCase())?`<div class="inline-actions"><button class="primary-btn tiny" data-pin-issue="${escapeHtml(String(r.id))}">${r.status==='issued'?'عرض / إعادة إرسال الرمز':'إصدار رمز'}</button>${r.status==='pending'?`<button class="secondary-btn tiny" data-pin-reject="${escapeHtml(String(r.id))}">رفض</button>`:''}</div>`:'—'}</td></tr>`).join(''):`<tr><td colspan="6" class="muted-cell">لا توجد طلبات استرجاع PIN في هذه الصفحة.</td></tr>`}</tbody></table></div></section>`;
}
function focusPendingPinReset(){
  if(pendingAdminNavigationTarget?.type!=='pin_reset' || !pendingAdminNavigationTarget.id) return;
  const id=String(pendingAdminNavigationTarget.id);
  let row=document.querySelector(`[data-pin-row="${CSS.escape(id)}"]`);
  // A partner filter may hide the exact request opened from a push notification.
  if(!row && systemPageState.tab==='pin-partners' && systemPageState.pinPartnerFilter!=='all'){
    systemPageState.pinPartnerFilter='all';
    renderSystemTab();
    return;
  }
  if(!row){pendingAdminNavigationTarget=null;return;}
  pendingAdminNavigationTarget=null;
  row.classList.add('pin-reset-focus');
  row.scrollIntoView({behavior:'smooth',block:'center'});
  const issue=row.querySelector('[data-pin-issue]');
  if(issue){issue.focus({preventScroll:true});issue.classList.add('notification-target-action');}
  setTimeout(()=>{row.classList.remove('pin-reset-focus');issue?.classList.remove('notification-target-action');},6000);
}
function wirePinRecovery(scope='customer'){
  wireSecurityHistory(scope==='customer'?'pin-customers':'pin-partners');
  document.querySelectorAll('#systemTabContent [data-system-tab]').forEach(b=>b.addEventListener('click',()=>openSystemSection(b.dataset.systemTab)));
  document.querySelectorAll('[data-pin-issue]').forEach(b=>b.addEventListener('click',()=>runSecurityIssue('pin',b.dataset.pinIssue,b,issuePinRecoveryCode)));
  document.querySelectorAll('[data-pin-reject]').forEach(b=>b.addEventListener('click',()=>rejectPinRecovery(b.dataset.pinReject)));
  document.querySelectorAll('[data-pin-partner-filter]').forEach(b=>b.addEventListener('click',()=>{systemPageState.pinPartnerFilter=b.dataset.pinPartnerFilter||'all';renderSystemTab();}));
  setTimeout(focusPendingPinReset,60);
}

function renderSystemSupport() {
  const storeWarning = (supportUnreadState.error ? `<div class="inline-alert warning">تعذر تحديث عداد رسائل الدعم. المحادثات تبقى متاحة.</div>` : '')+(systemPageState.supportListError?`<div class="inline-alert warning">تعذر تحديث بعض محادثات الدعم؛ تعرض آخر بيانات متاحة.</div>`:'');
  if (!systemPageState.supportTable && !systemPageState.partnerSupportTable) return `<section class="empty-state compact-empty"><h3>جداول الدعم غير متاحة</h3></section>`;
  const customerRows=(systemPageState.support||[]).map(r=>({...r,__source:'customer',__actor:'العميل'}));
  const partnerRows=(systemPageState.partnerSupport||[]).map(r=>({...r,__source:'partner',__actor:supportActorLabel(r.__supportRole||pick(r,['partner_type','role','sender_role','type'],'partner'),'متجر / سائق')}));
  const rows=[...customerRows,...partnerRows].sort((a,b)=>Number(supportUnreadCount(b.__source,b.id)>0)-Number(supportUnreadCount(a.__source,a.id)>0)||new Date(pick(b,['updated_at','created_at'],0))-new Date(pick(a,['updated_at','created_at'],0)));
  return `${storeWarning}<div class="system-section-head support-section-head"><div><h3>الدعم والشكاوى</h3><p>رسائل العميل والمتجر والسائق في مكان واحد، مع إمكانية الرد من لوحة الإدارة.</p></div><span class="tag">${fmtNumber(rows.length)} محادثة · ${supportUnreadState.error?'العداد غير متاح':fmtNumber(supportUnreadState.count)+' رسالة غير مقروءة'}</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>المصدر</th><th>الموضوع</th><th>الحساب</th><th>الحالة</th><th>آخر تحديث</th><th>الإجراء</th></tr></thead><tbody>${rows.length ? rows.map((r)=>`<tr><td><span class="tag">${escapeHtml(r.__actor)}</span></td><td>${escapeHtml(pick(r,['subject_ar','subject','title'],'بدون موضوع'))}${supportUnreadCount(r.__source,r.id)?` <span class="support-new-tag">${fmtNumber(supportUnreadCount(r.__source,r.id))} جديدة</span>`:''}</td><td>${escapeHtml(supportAccountDisplay(r))}</td><td>${escapeHtml(pick(r,['status','state'],'مفتوح'))}</td><td>${fmtDate(pick(r,['updated_at','created_at'],null))}</td><td><button class="secondary-btn tiny" data-support-source="${r.__source}" data-support-open="${escapeHtml(String(r.id||''))}">فتح والرد</button></td></tr>`).join('') : `<tr><td colspan="6" class="muted-cell">لا توجد محادثات دعم حاليًا.</td></tr>`}</tbody></table></div>`;
}
function wireSystemSupport(){document.querySelectorAll('[data-support-open]').forEach(b=>b.addEventListener('click',()=>openSupportConversation(b.dataset.supportOpen,b.dataset.supportSource||'')));}
function renderSystemSettings() {
  const storeWarning = systemPageState.stores.length ? '' : `<div class="inline-alert warning">لم يتم تحميل أي متجر. اضغط تحديث البيانات ثم أعد المحاولة.</div>`;
  const currencyRaw=String(systemSetting('currency','IQD')).toUpperCase();
  const currencyLabel=currencyRaw==='IQD'?'الدينار العراقي (IQD)':currencyRaw;
  const maintenanceRaw=String(systemSetting('maintenance_mode','false')).toLowerCase();
  const maintenanceOn=['true','1','yes','on'].includes(maintenanceRaw);
  const driverLimit=systemSetting('driver_active_order_limit','10');
  const driverApprovalRaw=String(systemSetting('driver_approval_required','false')).toLowerCase();
  const driverApprovalRequired=['true','1','yes','on'].includes(driverApprovalRaw);
  const mStart=String(systemSetting('maintenance_starts_at',''));
  const mEnd=String(systemSetting('maintenance_ends_at',''));
  const maintenanceHours=Number(systemSetting('maintenance_duration_hours','2'))||2;
  const mMessage=String(systemSetting('maintenance_message','هلا طلب تحت الصيانة مؤقتًا، نعود قريبًا.'));
  const targets=String(systemSetting('maintenance_targets','customer,store,driver')).split(',').filter(Boolean);
  const endLabel=mEnd?fmtDate(mEnd):'يُحسب تلقائيًا عند التفعيل';
  return `${storeWarning}<div class="system-section-head"><div><h3>إعدادات النظام</h3><p>عرض مبسّط للإعدادات الأساسية التي تؤثر على تشغيل المنصة.</p></div></div>
  <div class="settings-friendly-grid">
    <article class="setting-friendly-card"><span>اسم المنصة</span><strong>${escapeHtml(systemSetting('platform_name','هلا طلب'))}</strong><small>الاسم الظاهر في لوحة الإدارة</small></article>
    <article class="setting-friendly-card"><span>العملة</span><strong>${escapeHtml(currencyLabel)}</strong><small>العملة المستخدمة في الأسعار والتقارير</small><button type="button" class="secondary-btn compact" data-setting-edit="currency">تعديل</button></article>
    <article class="setting-friendly-card"><span>طلبات السائق النشطة</span><strong>${escapeHtml(String(driverLimit))} كحد أقصى</strong><small>الحد المسموح للسائق في الوقت نفسه</small><button type="button" class="secondary-btn compact" data-setting-edit="driver_active_order_limit">تعديل</button></article>
    <article class="setting-friendly-card"><span>تسجيل السائقين</span><strong class="${driverApprovalRequired?'setting-danger':'setting-ok'}">${driverApprovalRequired?'موافقة الإدارة مطلوبة':'مفتوح مباشرة'}</strong><small>${driverApprovalRequired?'السائق الجديد ينتظر موافقة الإدارة قبل الدخول':'أي سائق جديد يدخل مباشرة بعد التسجيل'}</small><button type="button" class="${driverApprovalRequired?'secondary-btn':'primary-btn'} compact" data-driver-approval-toggle="${driverApprovalRequired?'false':'true'}">${driverApprovalRequired?'فتح التسجيل المباشر':'تفعيل موافقة الإدارة'}</button></article>
    <article class="setting-friendly-card"><span>وضع الصيانة</span><strong class="${maintenanceOn?'setting-danger':'setting-ok'}">${maintenanceOn?'مفعّل':'متوقف'}</strong><small>${maintenanceOn?'المنصة في وضع صيانة':'التشغيل طبيعي'}</small><button type="button" class="${maintenanceOn?'secondary-btn':'primary-btn'} compact" data-maintenance-toggle="${maintenanceOn?'false':'true'}">${maintenanceOn?'إيقاف وضع الصيانة':'تفعيل وضع الصيانة'}</button></article>
  </div>
  <article class="panel maintenance-schedule-panel">
    <div class="panel-head"><div><span>صيانة مؤقتة</span><h3>جدولة رسالة الصيانة</h3></div><span class="tag">${maintenanceOn?'مفعّلة الآن':'جاهزة عند التفعيل'}</span></div>
    <p class="panel-note">اختر مدة الصيانة بالساعات. عند التفعيل يبدأ الوقت من لحظة التفعيل ويحسب وقت العودة تلقائيًا. لوحة الإدارة تبقى متاحة للمدير.</p>
    <div class="maintenance-grid">
      <label>مدة الصيانة<select id="maintenanceDurationHours"><option value="1" ${maintenanceHours===1?'selected':''}>1 ساعة</option><option value="2" ${maintenanceHours===2?'selected':''}>ساعتان</option><option value="3" ${maintenanceHours===3?'selected':''}>3 ساعات</option><option value="6" ${maintenanceHours===6?'selected':''}>6 ساعات</option><option value="12" ${maintenanceHours===12?'selected':''}>12 ساعة</option><option value="custom" ${![1,2,3,6,12].includes(maintenanceHours)?'selected':''}>مدة مخصصة</option></select></label>
      <label id="maintenanceCustomHoursWrap" style="${![1,2,3,6,12].includes(maintenanceHours)?'':'display:none'}">عدد الساعات<input id="maintenanceCustomHours" type="number" min="0.5" max="72" step="0.5" value="${escapeHtml(String(maintenanceHours))}"></label>
      <label>العودة المتوقعة<input type="text" value="${escapeHtml(endLabel)}" disabled></label>
      <label class="maintenance-message-field">رسالة الصيانة<textarea id="maintenanceMessage" rows="3" placeholder="هلا طلب تحت الصيانة مؤقتًا...">${escapeHtml(mMessage)}</textarea></label>
    </div>
    <div class="maintenance-targets">
      <strong>تظهر الرسالة إلى:</strong>
      <label><input id="maintenanceTargetCustomer" type="checkbox" ${targets.includes('customer')?'checked':''}> العملاء</label>
      <label><input id="maintenanceTargetStore" type="checkbox" ${targets.includes('store')?'checked':''}> أصحاب المتاجر</label>
      <label><input id="maintenanceTargetDriver" type="checkbox" ${targets.includes('driver')?'checked':''}> السائقون</label>
    </div>
    <div class="inline-actions"><button type="button" class="primary-btn compact" id="saveMaintenanceSchedule">حفظ إعدادات الصيانة</button>${maintenanceOn?'<button type="button" class="secondary-btn compact" id="extendMaintenanceHour">تمديد ساعة</button><button type="button" class="danger-btn compact" id="endMaintenanceNow">إنهاء الصيانة الآن</button>':''}</div>
    <div id="maintenanceScheduleMessage"></div>
  </article>
  <div id="systemSettingsMessage"></div><p class="panel-note">أي تغيير يحتاج تأكيدًا ويُحفظ مباشرة في إعدادات المنصة.</p>`;
}

async function updateSystemSettingValue(key,value){let row=systemPageState.settings.find(x=>x.setting_key===key);const box=document.getElementById('systemSettingsMessage');const {data:{user}}=await supabase.auth.getUser();const payload={setting_key:key,setting_value:String(value),updated_by:user?.id||null,updated_at:new Date().toISOString()};const {data,error}=await supabase.from('admin_system_settings').upsert(payload,{onConflict:'setting_key'}).select().maybeSingle();if(error){if(box)box.innerHTML=`<div class="alert error">تعذر حفظ الإعداد: ${escapeHtml(error.message)}</div>`;return false;}if(row)row.setting_value=String(value);else{row=data||payload;systemPageState.settings.push(row);}await systemAudit('update_system_setting','system_setting',key,{value:String(value)});if(box)box.innerHTML='<div class="alert success">تم حفظ الإعداد بنجاح.</div>';return true;}
function wireSystemSettingsActions(){
  document.querySelector('[data-driver-approval-toggle]')?.addEventListener('click',async e=>{
    const value=e.currentTarget.dataset.driverApprovalToggle;
    const enabling=value==='true';
    const message=enabling
      ? 'بعد التفعيل، أي سائق جديد سيبقى قيد المراجعة حتى توافق الإدارة. السائقون المقبولون سابقًا يستمرون طبيعيًا. هل تريد المتابعة؟'
      : 'فتح تسجيل السائقين مباشرة؟ السائق الجديد سيدخل فور إكمال التسجيل بدون انتظار موافقة الإدارة.';
    if(!confirm(message))return;
    if(await updateSystemSettingValue('driver_approval_required',value)){
      await systemAudit(enabling?'enable_driver_approval':'disable_driver_approval','system_setting','driver_approval_required',{value});
      renderSystemTab();
    }
  });
  document.querySelector('[data-maintenance-toggle]')?.addEventListener('click',async e=>{
    const v=e.currentTarget.dataset.maintenanceToggle;
    if(!confirm(v==='true'?'تفعيل وضع الصيانة سيوقف الاستخدام الطبيعي للتطبيقات المحددة. هل أنت متأكد؟':'إيقاف وضع الصيانة وإعادة التشغيل الطبيعي؟'))return;
    if(v==='true'){
      const hours=Number(systemSetting('maintenance_duration_hours','2'))||2;
      const start=new Date();const end=new Date(start.getTime()+hours*3600000);
      await updateSystemSettingValue('maintenance_starts_at',start.toISOString());
      await updateSystemSettingValue('maintenance_ends_at',end.toISOString());
    }
    if(await updateSystemSettingValue('maintenance_mode',v))renderSystemTab();
  });
  document.querySelectorAll('[data-setting-edit]').forEach(b=>b.addEventListener('click',async()=>{
    const key=b.dataset.settingEdit;const current=systemSetting(key,key==='currency'?'IQD':'10');
    const label=key==='currency'?'رمز العملة (مثال IQD)':'الحد الأقصى لطلبات السائق النشطة';
    const value=prompt(label,current);if(value==null)return;
    if(key==='driver_active_order_limit'&&(!/^\d+$/.test(value)||Number(value)<1)){alert('أدخل رقمًا صحيحًا أكبر من صفر.');return;}
    if(key==='currency'&&!/^[A-Za-z]{3}$/.test(value.trim())){alert('أدخل رمز عملة من 3 أحرف مثل IQD.');return;}
    if(!confirm(`حفظ القيمة الجديدة: ${value} ؟`))return;
    if(await updateSystemSettingValue(key,key==='currency'?value.trim().toUpperCase():value.trim()))renderSystemTab();
  }));
  document.getElementById('maintenanceDurationHours')?.addEventListener('change',e=>{document.getElementById('maintenanceCustomHoursWrap').style.display=e.target.value==='custom'?'':'none';});
  document.getElementById('saveMaintenanceSchedule')?.addEventListener('click',async()=>{
    const preset=document.getElementById('maintenanceDurationHours')?.value||'2';
    const hours=preset==='custom'?Number(document.getElementById('maintenanceCustomHours')?.value||0):Number(preset);
    const message=document.getElementById('maintenanceMessage')?.value?.trim()||'هلا طلب تحت الصيانة مؤقتًا، نعود قريبًا.';
    const targets=[
      document.getElementById('maintenanceTargetCustomer')?.checked?'customer':null,
      document.getElementById('maintenanceTargetStore')?.checked?'store':null,
      document.getElementById('maintenanceTargetDriver')?.checked?'driver':null
    ].filter(Boolean);
    const box=document.getElementById('maintenanceScheduleMessage');
    if(!Number.isFinite(hours)||hours<0.5||hours>72){if(box)box.innerHTML='<div class="alert error">اختر مدة صحيحة بين نصف ساعة و72 ساعة.</div>';return;}
    if(!targets.length){if(box)box.innerHTML='<div class="alert error">اختر تطبيقًا واحدًا على الأقل لعرض رسالة الصيانة.</div>';return;}
    if(!confirm('حفظ إعدادات الصيانة المؤقتة؟'))return;
    if(box)box.innerHTML='<div class="alert">جارٍ الحفظ...</div>';
    const pairs=[['maintenance_duration_hours',String(hours)],['maintenance_message',message],['maintenance_targets',targets.join(',')]];
    for(const [k,v] of pairs){if(!await updateSystemSettingValue(k,v)){if(box)box.innerHTML='<div class="alert error">تعذر حفظ جميع إعدادات الصيانة.</div>';return;}}
    await systemAudit('schedule_maintenance','system_setting','maintenance_mode',{hours,message,targets});
    if(box)box.innerHTML='<div class="alert success">تم حفظ مدة ورسالة الصيانة. عند التفعيل سيُحسب وقت العودة تلقائيًا.</div>';
  });
  document.getElementById('extendMaintenanceHour')?.addEventListener('click',async()=>{
    const current=String(systemSetting('maintenance_ends_at',''));const base=current?new Date(current):new Date();
    const next=new Date(Math.max(Date.now(),base.getTime())+3600000);
    if(await updateSystemSettingValue('maintenance_ends_at',next.toISOString())){await systemAudit('extend_maintenance','system_setting','maintenance_mode',{hours:1});renderSystemTab();}
  });
  document.getElementById('endMaintenanceNow')?.addEventListener('click',async()=>{
    if(!confirm('إنهاء وضع الصيانة الآن وإعادة التشغيل الطبيعي؟'))return;
    await updateSystemSettingValue('maintenance_ends_at',new Date().toISOString());
    if(await updateSystemSettingValue('maintenance_mode','false')){await systemAudit('end_maintenance','system_setting','maintenance_mode',{});renderSystemTab();}
  });
}


function auditActionLabel(v){const s=String(v||'');return ({
  reactivate_driver:'إعادة تفعيل السائق',suspend_driver:'إيقاف السائق مؤقتًا',block_driver:'إيقاف السائق نهائيًا',hard_delete_driver:'حذف السائق نهائيًا',
  pause_store:'إيقاف المتجر مؤقتًا',reactivate_store:'إعادة تفعيل المتجر',archive_store:'أرشفة / إغلاق المتجر',hard_delete_store:'حذف المتجر نهائيًا',
  open_store:'فتح المتجر إداريًا',close_store:'إغلاق المتجر إداريًا',
  update_system_setting:'تعديل إعدادات النظام',schedule_maintenance:'حفظ إعدادات الصيانة',extend_maintenance:'تمديد الصيانة ساعة',end_maintenance:'إنهاء الصيانة',
  activate_offer:'تفعيل عرض أو كوبون',pause_offer:'إيقاف عرض أو كوبون',edit_offer:'تعديل عرض أو كوبون',delete_offer:'حذف عرض أو كوبون',
  suspend_user:'إيقاف المستخدم مؤقتًا',reactivate_user:'إعادة تفعيل المستخدم',hard_delete_user:'حذف المستخدم نهائيًا',issue_pin_reset:'إصدار رمز استرجاع PIN',reject_pin_reset:'رفض استرجاع PIN'
})[s]||s.replaceAll('_',' ')||'عملية';}
function auditEntityLabel(v){const s=String(v||'');return ({store:'متجر',driver:'سائق',user:'مستخدم',system_setting:'إعدادات النظام',coupon:'كوبون',promotion:'عرض متجر',order:'طلب'})[s]||s||'—';}
function renderSystemAudit() {
  const storeWarning = systemPageState.stores.length ? '' : `<div class="inline-alert warning">لم يتم تحميل أي متجر. اضغط تحديث البيانات بعد التأكد من تشغيل SQL الخاص بهذه النسخة.</div>`;
  const rows=[...systemPageState.audit].sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)).slice(0,100);
  return `${storeWarning}<div class="system-section-head"><div><h3>سجل العمليات</h3><p>آخر العمليات الإدارية بتسميات عربية واضحة.</p></div><span class="tag">${fmtNumber(rows.length)} عملية</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>العملية</th><th>النوع</th><th>المعرف</th><th>الوقت</th></tr></thead><tbody>${rows.length ? rows.map((r)=>`<tr><td><strong>${escapeHtml(auditActionLabel(r.action))}</strong></td><td>${escapeHtml(auditEntityLabel(r.entity_type))}</td><td>${escapeHtml(systemShort(r.entity_id))}</td><td>${fmtDate(r.created_at)}</td></tr>`).join('') : `<tr><td colspan="4" class="muted-cell">لا توجد عمليات مسجلة بعد.</td></tr>`}</tbody></table></div>`;
}

// Phone verification is separate from PIN recovery: distinct requests, codes and RPCs.
function renderPhoneVerificationTable(rows,emptyText){
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>الهاتف</th><th>الحالة</th><th>الطلب</th><th>الإجراء</th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr data-phone-verify-row="${escapeHtml(String(r.id))}"><td dir="ltr">${escapeHtml(r.phone_e164||'—')}</td><td>${escapeHtml(pinResetStatusLabel(r.status))}${r.status==='issued'&&r.code_expires_at?`<br><small>صلاحية الرمز: ${fmtDate(r.code_expires_at)}</small>`:''}</td><td>${fmtDate(r.requested_at)}</td><td>${['pending','issued'].includes(r.status)?`<div class="inline-actions"><button type="button" class="primary-btn tiny" data-phone-verify-issue="${escapeHtml(String(r.id))}">${r.status==='issued'?'عرض / إعادة إرسال الرمز':'إصدار رمز التأكيد'}</button><button type="button" class="secondary-btn tiny" data-phone-verify-call="${escapeHtml(String(r.id))}" ${normalizePhoneForCall(r.phone_e164)?'':'disabled'}>اتصال</button></div>`:'—'}</td></tr>`).join(''):`<tr><td colspan="4">${escapeHtml(emptyText)}</td></tr>`}</tbody></table></div>`;
}
function renderCustomerPhoneVerifications(){
  if(!systemPageState.phoneVerificationTable) return `<div class="inline-alert warning">تعذر قراءة طلبات التأكيد: ${escapeHtml(systemPageState.phoneVerificationLoadError||'أعد المحاولة')}</div>`;
  const tab='phone-verification';
  const all=systemPageState.phoneVerifications;
  const open=pendingSecurityRequests(all,'phone');
  const history=!!systemPageState.securityHistory[tab];
  const rows=history?latestSecurityRequests(all,'phone').filter(r=>!pendingSecurityRequests([r],'phone').length):open;
  return `${securityHistoryToolbar(tab,systemPageState.phoneVerificationLoadError)}<section class="pin-recovery-hero"><div><span class="pill">حماية الحسابات</span><h3>تأكيد أرقام العملاء</h3><p>الرمز خاص بتأكيد الهاتف ولا يصلح لاسترجاع PIN. تأكد من صاحب الرقم قبل الإرسال.</p></div><span class="tag">${open.length} بانتظار إصدار الرمز</span></section>${renderPhoneVerificationTable(rows,'لا توجد طلبات حالياً.')}`;
}
async function issueCustomerPhoneVerification(requestId){
  const request=systemPageState.phoneVerifications.find(r=>String(r.id)===String(requestId));
  if(!request) throw Error('الطلب غير موجود');
  const {data,error}=await supabase.rpc('admin_issue_customer_phone_verification_code',{p_request_id:requestId});
  if(error) throw Error(error.message);
  const row=Array.isArray(data)?data[0]:data;
  if(!row?.verification_code) throw Error('الخادم لم يرجع الرمز');
  const code=String(row.verification_code),phone=String(request.phone_e164||'');
  const message=`رمز تأكيد رقم الهاتف في هلا طلب: ${code}\nهذا رمز تأكيد الهاتف الخاص بك. لا تشارك الرمز مع أي شخص.`;
  const overlay=document.createElement('div');overlay.className='modal-overlay';overlay.id='phoneVerificationCodeModal';
  overlay.innerHTML=`<section class="modal-card small-modal pin-code-modal" role="dialog" aria-modal="true" aria-labelledby="phoneVerifyTitle"><div class="modal-head"><div><span class="pill">تأكيد الهاتف</span><h2 id="phoneVerifyTitle">رمز تأكيد رقم الهاتف</h2><p class="modal-subtitle">رقم العميل: <span dir="ltr">${escapeHtml(phone||'غير متوفر')}</span></p></div><button type="button" class="icon-btn" id="phoneVerifyClose" aria-label="إغلاق">×</button></div><label>رمز التأكيد<input id="phoneVerifyCodeValue" dir="ltr" type="text" value="${escapeHtml(code)}" readonly autocomplete="off" spellcheck="false" style="text-align:center;font-size:1.6rem;font-weight:800;letter-spacing:3px;width:100%"></label><div class="pin-ready-message"><strong>رسالة واتساب جاهزة:</strong><p>${escapeHtml(message).replace(/\n/g,'<br>')}</p></div><div class="inline-actions pin-contact-actions"><button type="button" class="primary-btn" id="phoneVerifyWhatsApp" ${normalizePhoneForWhatsApp(phone)?'':'disabled'}>إرسال عبر واتساب</button><button type="button" class="secondary-btn" id="phoneVerifyCall" ${normalizePhoneForCall(phone)?'':'disabled'}>اتصال</button><button type="button" class="secondary-btn" id="phoneVerifyCopy">نسخ الرمز</button></div><p class="panel-note" id="phoneVerifyActionStatus" role="status" aria-live="polite"></p><p class="muted-cell">تأكد من صاحب الرقم قبل إرسال الرمز. فتح واتساب يجهز الرسالة فقط. إذا لم يكن لدى العميل واتساب، ارجع إلى هذه النافذة واضغط اتصال. أغلق النافذة بعد الانتهاء من التواصل مع العميل.</p></section>`;
  document.getElementById('phoneVerificationCodeModal')?.remove();
  document.body.appendChild(overlay);
  const close=()=>overlay.remove();
  overlay.querySelector('#phoneVerifyClose').onclick=close;
  overlay.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  overlay.querySelector('#phoneVerifyWhatsApp').onclick=()=>{const n=normalizePhoneForWhatsApp(phone);if(!n)return alert('رقم غير صالح');overlay.querySelector('#phoneVerifyActionStatus').textContent='يمكنك الرجوع إلى الإدارة واستخدام الاتصال أو نسخ الرمز.';window.open(`https://wa.me/${n}?text=${encodeURIComponent(message)}`,'_blank','noopener,noreferrer');};
  overlay.querySelector('#phoneVerifyCall').onclick=()=>openPhoneCall(phone);
  overlay.querySelector('#phoneVerifyCopy').onclick=async()=>{
    const field=overlay.querySelector('#phoneVerifyCodeValue');
    const btn=overlay.querySelector('#phoneVerifyCopy');
    const status=overlay.querySelector('#phoneVerifyActionStatus');
    let copied=false;
    try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(code);copied=true;}}catch(_){}
    if(!copied){field.focus();field.select();field.setSelectionRange(0,field.value.length);try{copied=document.execCommand('copy')===true;}catch(_){}}
    btn.textContent=copied?'تم نسخ الرمز ✓':'نسخ الرمز';
    status.textContent=copied?'تم نسخ رمز التأكيد.':'تم تحديد الرمز؛ اختر نسخ من قائمة الجهاز.';
  };
  overlay.querySelector('#phoneVerifyClose').focus();
}
function focusPendingPhoneVerification(){
  if(pendingAdminNavigationTarget?.type!=='phone_verification' || !pendingAdminNavigationTarget.id) return;
  const id=String(pendingAdminNavigationTarget.id);
  const row=document.querySelector(`[data-phone-verify-row="${CSS.escape(id)}"]`);
  if(!row){pendingAdminNavigationTarget=null;return;}
  pendingAdminNavigationTarget=null;
  row.classList.add('pin-reset-focus');
  row.scrollIntoView({behavior:'smooth',block:'center'});
  const issue=row.querySelector('[data-phone-verify-issue]');
  if(issue){issue.focus({preventScroll:true});issue.classList.add('notification-target-action');}
  setTimeout(()=>{row.classList.remove('pin-reset-focus');issue?.classList.remove('notification-target-action');},6000);
}
function wireCustomerPhoneVerifications(){
  wireSecurityHistory('phone-verification');
  document.querySelectorAll('[data-phone-verify-call]').forEach(b=>b.addEventListener('click',()=>{
    const request=systemPageState.phoneVerifications.find(r=>String(r.id)===String(b.dataset.phoneVerifyCall));
    if(request)openPhoneCall(request.phone_e164);
  }));
  setTimeout(focusPendingPhoneVerification,60);
  document.querySelectorAll('[data-phone-verify-issue]').forEach(b=>b.addEventListener('click',async()=>{
    await runSecurityIssue('phone',b.dataset.phoneVerifyIssue,b,issueCustomerPhoneVerification);
  }));
}


async function renderCustomerUpdateMessages(){
 const host=document.getElementById('systemTabContent'); if(!host)return;
 host.innerHTML=`<section style="max-width:650px"><h2>إدارة تحديث تطبيق العميل</h2><p>النص يظهر فقط عند تحقق التطبيق من توفر الإصدار في المتجر. التحديث اختياري دائماً.</p><form id="updateMessageForm" class="form-stack"><label>النظام<select name="platform"><option value="android">Android</option><option value="ios">iOS</option></select></label><label>رقم الإصدار المستهدف (Android رقم البناء مثل 51، iOS الإصدار مثل 1.0.14)<input name="release_key" required maxlength="40"></label><label>العنوان<input name="title" required maxlength="120" value="تحديث جديد لتطبيق هلا طلب"></label><label>الوصف<textarea name="body" required maxlength="1000" rows="5">حدّث التطبيق واستمتع بأحدث المميزات وتجربة أفضل. 🧡</textarea></label><button type="submit" class="primary-btn">حفظ نص التحديث</button><button type="button" id="loadUpdateMessage">جلب النص المحفوظ</button><p id="updateMessageStatus" role="status"></p></form></section>`;
 const form=host.querySelector('#updateMessageForm'), status=host.querySelector('#updateMessageStatus');
 const values=()=>Object.fromEntries(new FormData(form));
 function valid(v){return v.platform==='android'?/^[1-9][0-9]{0,9}$/.test(v.release_key):/^[0-9]+(?:\.[0-9]+){1,3}$/.test(v.release_key);}
 form.addEventListener('submit',async e=>{e.preventDefault();const v=values();if(!valid(v)){status.textContent='رقم الإصدار غير صحيح';return;}const b=form.querySelector('button[type=submit]');b.disabled=true;try{const {error}=await supabase.from('ht_customer_update_messages_v1').upsert({platform:v.platform,release_key:v.release_key,title:v.title.trim(),body:v.body.trim()},{onConflict:'platform,release_key'});if(error)throw error;status.textContent='تم الحفظ';}catch(e){status.textContent='تعذر الحفظ: '+e.message;}finally{b.disabled=false;}});
 host.querySelector('#loadUpdateMessage').addEventListener('click',async()=>{const v=values();if(!valid(v)){status.textContent='أدخل رقم الإصدار أولاً';return;}try{const {data,error}=await supabase.from('ht_customer_update_messages_v1').select('title,body').eq('platform',v.platform).eq('release_key',v.release_key).maybeSingle();if(error)throw error;if(!data){status.textContent='لا يوجد نص محفوظ لهذا الإصدار';return;}form.elements.title.value=data.title;form.elements.body.value=data.body;status.textContent='تم جلب النص';}catch(e){status.textContent='تعذر القراءة: '+e.message;}});
}

async function renderChristmasSettings() {
 const host=document.getElementById('systemTabContent');
 if(!host)return;
 host.innerHTML='<p>جارٍ تحميل إعدادات الكريسماس…</p>';
 const {data,error}=await supabase.rpc('hala_christmas_get_2026');
 if(systemPageState.tab!=='christmas')return;
 if(error || !data){host.innerHTML=`<p>تعذر قراءة إعدادات الكريسماس: ${escapeHtml(error?.message||'لم يتم تشغيل SQL بعد')}</p>`;return;}
 const checked=(v)=>v?'checked':'';
 // Always display and save in Baghdad time (+03:00), independent of admin device timezone.
 const local=(iso)=>new Date(new Date(iso).getTime()+3*3600000).toISOString().slice(0,16);
 const iraqIso=(value)=>new Date(value+':00+03:00').toISOString();
 host.innerHTML=`<section style="max-width:600px;display:grid;gap:16px;padding:12px">
 <h2>🎄 وضع الكريسماس المؤقت</h2><p>ينتهي تلقائياً عند منتصف ليلة 4 يناير بتوقيت العراق، ويرجع تصميم العميل الأصلي.</p>
 <label><input id="xmasEnabled" type="checkbox" ${checked(data.admin_enabled)}> تشغيل وضع الكريسماس</label>
 <label><input id="xmasSnow" type="checkbox" ${checked(data.snow_enabled)}> الثلج المتحرك وتراكمه فوق التصنيفات والموقع</label>
 <label><input id="xmasSplash" type="checkbox" ${checked(data.splash_enabled)}> شاشة سانتا الافتتاحية</label>
 <label><input id="xmasDelivery" type="checkbox" ${checked(data.delivery_card_enabled)}> بطاقة سانتا أثناء التوصيل</label>
 <label>البداية <input id="xmasStart" type="datetime-local" value="${escapeHtml(local(data.starts_at))}"></label>
 <label>النهاية <input id="xmasEnd" type="datetime-local" value="${escapeHtml(local(data.ends_at))}"></label>
 <small>الأوقات بتوقيت العراق (بغداد +03:00)، حتى إذا كان جهاز الإدارة بمنطقة زمنية أخرى.</small>
 <p style="font-weight:bold">الحالة الحالية: ${data.enabled ? '🎄 الكريسماس فعّال' : 'التصميم الأصلي للملاحظة 2'} </p>
 <button id="xmasSave" class="primary-btn">حفظ إعدادات الكريسماس</button><p id="xmasStatus" role="status"></p></section>`;
 host.querySelector('#xmasSave')?.addEventListener('click',async()=>{
  const btn=host.querySelector('#xmasSave');const status=host.querySelector('#xmasStatus');btn.disabled=true;
  try{
   const start=new Date(iraqIso(host.querySelector('#xmasStart').value)),end=new Date(iraqIso(host.querySelector('#xmasEnd').value));
   if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start)throw new Error('تواريخ غير صحيحة');
   const {error}=await supabase.rpc('hala_christmas_set_2026',{
    p_enabled:host.querySelector('#xmasEnabled').checked,p_snow_enabled:host.querySelector('#xmasSnow').checked,
    p_splash_enabled:host.querySelector('#xmasSplash').checked,p_delivery_card_enabled:host.querySelector('#xmasDelivery').checked,
    p_starts_at:start.toISOString(),p_ends_at:end.toISOString()});
   if(error)throw error;
   const {data:updated, error:readError}=await supabase.rpc('hala_christmas_get_2026');
   if(readError)throw readError;
   status.textContent='تم الحفظ. الحالة الآن: '+(updated?.enabled?'الكريسماس فعّال 🎄':'التصميم الأصلي للملاحظة 2');
   const current=host.querySelector('p[style="font-weight:bold"]');
   if(current)current.textContent='الحالة الحالية: '+(updated?.enabled?'🎄 الكريسماس فعّال':'التصميم الأصلي للملاحظة 2');
  }catch(e){status.textContent='تعذر الحفظ: '+e.message;}finally{btn.disabled=false;}
 });
}

// Note 3: Admin-only external advertisements. Writes are also gated by SQL RLS.
function externalAdSafeUrl(value) {
  try { const u=new URL(String(value||'').trim()); return ['https:','http:'].includes(u.protocol) && !!u.hostname && !u.username && !u.password ? u.href : null; }
  catch (_) { return null; }
}
async function renderExternalAdsManagement() {
 const host=document.getElementById('systemTabContent');if(!host)return;
 host.innerHTML=`<h3>إعلانات الروابط الخارجية</h3><p>إعلانات مستقلة عن المتاجر. يتطلب الحفظ تشغيل SQL المراجَع بصلاحية الإدارة.</p>
 <div id="externalAdsMessage" aria-live="polite"></div>
 <form id="externalAdForm" class="form-stack" style="max-width:750px">
 <label>نوع الإعلان<select name="destination_type"><option value="instagram">إنستغرام</option><option value="facebook">فيسبوك</option><option value="website">موقع</option><option value="event">حفلة / فعالية</option><option value="tickets">تذاكر</option><option value="registration">تسجيل</option></select></label>
 <label>العنوان<input name="title" required maxlength="160"></label>
 <label>الوصف<textarea name="description" maxlength="400"></textarea></label>
 <label>رفع صورة من الجهاز<input name="image_file" type="file" accept="image/jpeg,image/png,image/webp"></label>
 <label>أو رابط صورة HTTPS<input name="image_url" type="url" placeholder="https://..."></label>
 <small>الحد الأعلى 5 ميغابايت. تُرفع الصورة عند الحفظ، ولا يُنشر الإعلان إلا إذا اخترت النشر.</small>
 <label>رابط الوجهة HTTP/HTTPS<input name="destination_url" type="url" required placeholder="https://..."></label>
 <label>اسم المناسبة (اختياري)<input name="event_name"></label>
 <label>موعد المناسبة (اختياري)<input name="event_at" type="datetime-local"></label>
 <label>مكان المناسبة (اختياري)<input name="event_location"></label>
 <label>بداية العرض (اختياري)<input name="starts_at" type="datetime-local"></label>
 <label>نهاية العرض (إلزامي)<input name="ends_at" type="datetime-local" required></label>
 <label>ترتيب الظهور<input name="display_order" type="number" value="0"></label>
 <label><input name="is_active" type="checkbox"> نشر الإعلان بعد الحفظ</label>
 <div id="externalAdPreview" style="border-radius:18px;overflow:hidden;min-height:175px;padding:25px;background:linear-gradient(110deg,#e66a16,#34221d);color:white"></div>
 <button class="primary-btn" type="submit" id="externalAdSaveButton">حفظ الإعلان</button> <button type="button" id="externalAdCancelEdit" hidden>إلغاء التعديل</button></form>
 <h3>الإعلانات المحفوظة</h3><div id="externalAdList">جارٍ التحميل...</div>`;
 const form=document.getElementById('externalAdForm'),msg=document.getElementById('externalAdsMessage');
 let localPreviewUrl=null, editingAdId=null;
 const resetEditor=()=>{editingAdId=null;form.reset();if(localPreviewUrl)URL.revokeObjectURL(localPreviewUrl);localPreviewUrl=null;document.getElementById("externalAdSaveButton").textContent="حفظ إعلان جديد";document.getElementById("externalAdCancelEdit").hidden=true;preview();};
 document.getElementById("externalAdCancelEdit").addEventListener("click",resetEditor);
 const preview=()=>{const d=new FormData(form),title=escapeHtml(d.get('title')||'عنوان الإعلان'),desc=escapeHtml(d.get('description')||'');const image=localPreviewUrl||externalAdSafeUrl(d.get('image_url'));
 const box=document.getElementById('externalAdPreview');box.style.background=image&&(image.startsWith('https:')||image.startsWith('blob:'))?`linear-gradient(90deg,#20110dcc,#e66a1666),url("${image.replaceAll('"','%22')}") center/cover`:'linear-gradient(110deg,#e66a16,#34221d)';
 box.innerHTML=`<strong style="font-size:23px">${title}</strong><p>${desc}</p><span style="background:#fff;color:#c64c05;border-radius:9px;padding:7px 14px">${escapeHtml(({instagram:'زيارة إنستغرام',facebook:'زيارة فيسبوك',website:'زيارة الموقع',event:'تفاصيل الفعالية',tickets:'حجز التذاكر',registration:'التسجيل'})[d.get('destination_type')]||'زيارة الرابط')}</span>`;};
 form.querySelector('[name=image_file]').addEventListener('change',()=>{if(localPreviewUrl)URL.revokeObjectURL(localPreviewUrl);const file=form.querySelector('[name=image_file]').files[0];localPreviewUrl=file?URL.createObjectURL(file):null;preview();});
 form.addEventListener('input',preview);preview();
 async function reload(){const list=document.getElementById('externalAdList');if(!list)return;
 const {data,error}=await supabase.from('hala_external_ads').select('id,title,description,image_url,destination_url,destination_type,event_name,event_at,event_location,starts_at,ends_at,display_order,is_active,created_at').order('created_at',{ascending:false}).limit(100);
 if(error){list.textContent='تعذر قراءة الإعلانات: '+error.message;return;}
 list.innerHTML=(data||[]).map(a=>`<div style="padding:12px;border-bottom:1px solid #ddd">${escapeHtml(a.title)} — ${escapeHtml(a.destination_type)} — ${a.is_active?'منشور':'غير منشور'} <button type="button" data-ad-toggle="${escapeHtml(a.id)}" data-next="${!a.is_active}">${a.is_active?'إيقاف':'تفعيل'}</button> <button type="button" data-ad-edit="${escapeHtml(a.id)}">تعديل</button> <button type="button" data-ad-delete="${escapeHtml(a.id)}">حذف</button></div>`).join('')||'لا توجد إعلانات بعد';
 list.querySelectorAll('[data-ad-toggle]').forEach(b=>b.addEventListener('click',async()=>{
   b.disabled=true;
   const enable=b.dataset.next==='true';
   const ad=(data||[]).find(item=>item.id===b.dataset.adToggle);
   if(enable){
     // Read the latest server record, not a potentially stale row in the UI.
     const {data:latest,error:readError}=await supabase.from('hala_external_ads')
       .select('id,starts_at,ends_at,is_active').eq('id',b.dataset.adToggle).single();
     if(readError||!latest){msg.textContent='تعذر التحقق من صلاحية الإعلان: '+(readError?.message||'الإعلان غير موجود');await reload();return;}
     const expiry=latest.ends_at?new Date(latest.ends_at).getTime():NaN;
     const start=latest.starts_at?new Date(latest.starts_at).getTime():null;
     if(!Number.isFinite(expiry)||expiry<=Date.now()||(start!==null&&(!Number.isFinite(start)||start>=expiry))){
       msg.textContent='لا يمكن تفعيل إعلان منتهي أو بلا تاريخ انتهاء صالح. عدّل موعد الانتهاء أولاً.';
       await reload();return;
     }
   }
   const {error}=await supabase.from('hala_external_ads').update({is_active:enable}).eq('id',b.dataset.adToggle);
   msg.textContent=error?'تعذر التحديث: '+error.message:(enable?'تم تفعيل الإعلان':'تم إيقاف الإعلان');
   await reload();
 }));
 const dateInput=v=>{if(!v)return '';const dt=new Date(v);return Number.isNaN(dt.getTime())?'':new Date(dt.getTime()-dt.getTimezoneOffset()*60000).toISOString().slice(0,16);};
 list.querySelectorAll('[data-ad-edit]').forEach(b=>b.addEventListener('click',()=>{const a=(data||[]).find(x=>x.id===b.dataset.adEdit);if(!a)return;resetEditor();editingAdId=a.id;for(const name of ['title','description','image_url','destination_url','destination_type','event_name','event_location','display_order']){const input=form.elements.namedItem(name);if(input)input.value=a[name]??'';}for(const name of ['event_at','starts_at','ends_at'])form.elements.namedItem(name).value=dateInput(a[name]);form.elements.namedItem('is_active').checked=!!a.is_active;document.getElementById('externalAdSaveButton').textContent='حفظ التعديلات';document.getElementById('externalAdCancelEdit').hidden=false;preview();form.scrollIntoView({behavior:'smooth',block:'start'});}));
 list.querySelectorAll('[data-ad-delete]').forEach(b=>b.addEventListener('click',async()=>{const a=(data||[]).find(x=>x.id===b.dataset.adDelete);if(!a||!confirm('حذف الإعلان «'+a.title+'» نهائياً؟'))return;b.disabled=true;const {error}=await supabase.from('hala_external_ads').delete().eq('id',a.id);msg.textContent=error?'تعذر الحذف: '+error.message:'تم حذف الإعلان';if(!error&&editingAdId===a.id)resetEditor();await reload();}));}
 form.addEventListener('submit',async(e)=>{e.preventDefault();const d=new FormData(form),destination=externalAdSafeUrl(d.get('destination_url'));
 let image=externalAdSafeUrl(d.get('image_url'));const file=form.querySelector('[name=image_file]').files[0];
 if(!destination||(!file&&!image?.startsWith('https:'))){msg.textContent='أضف صورة أو رابط HTTPS صحيحاً، وتأكد من رابط الوجهة.';return;}
 if(file&&(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)){msg.textContent='الصورة يجب أن تكون JPG أو PNG أو WebP وبحجم أقل من 5 ميغابايت.';return;}
 // Validate dates before uploading a file to avoid orphaned Storage objects.
 const startValue=d.get('starts_at'),endValue=d.get('ends_at');
 if(!endValue){msg.textContent='حدد تاريخ ووقت انتهاء الإعلان حتى يختفي تلقائياً ويُحذف بعد 7 أيام.';return;}
 const startDate=startValue?new Date(startValue):null,endDate=new Date(endValue);
 if(Number.isNaN(endDate.getTime())||(startDate&&Number.isNaN(startDate.getTime()))){msg.textContent='تاريخ الإعلان غير صالح.';return;}
 if(endDate.getTime()<=Date.now()){msg.textContent='تاريخ انتهاء الإعلان يجب أن يكون في المستقبل.';return;}
 if(startDate&&startDate>=endDate){msg.textContent='نهاية العرض يجب أن تكون بعد البداية';return;}
 let newlyUploadedPath=null;
 if(file){try{const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[file.type];const path=`${crypto.randomUUID()}.${ext}`;const result=await supabase.storage.from('hala-external-ad-images').upload(path,file,{contentType:file.type,upsert:false});if(result.error)throw result.error;newlyUploadedPath=path;image=supabase.storage.from('hala-external-ad-images').getPublicUrl(path).data.publicUrl;}catch(err){msg.textContent='تعذر رفع الصورة: '+err.message;return;}}
 const payload={title:String(d.get('title')).trim(),description:String(d.get('description')||''),image_url:image,destination_url:destination,destination_type:d.get('destination_type'),event_name:d.get('event_name')||null,event_location:d.get('event_location')||null,event_at:d.get('event_at')?new Date(d.get('event_at')).toISOString():null,starts_at:d.get('starts_at')?new Date(d.get('starts_at')).toISOString():null,ends_at:d.get('ends_at')?new Date(d.get('ends_at')).toISOString():null,display_order:Number(d.get('display_order')||0),is_active:d.get('is_active')==='on'};
 if(payload.starts_at&&payload.ends_at&&payload.starts_at>=payload.ends_at){msg.textContent='نهاية العرض يجب أن تكون بعد البداية';return;}
 const btn=form.querySelector('[type=submit]');btn.disabled=true;const {error}=editingAdId?await supabase.from('hala_external_ads').update(payload).eq('id',editingAdId):await supabase.from('hala_external_ads').insert(payload);btn.disabled=false;
 if(error&&newlyUploadedPath){
   // Compensating cleanup: a failed DB write must not leave an uploaded image behind.
   const {error:cleanupError}=await supabase.storage.from('hala-external-ad-images').remove([newlyUploadedPath]);
   msg.textContent='تعذر الحفظ: '+error.message+(cleanupError?'؛ تعذر تنظيف الصورة المرفوعة: '+cleanupError.message:'؛ أُزيلت الصورة الجديدة');
 }else{msg.textContent=error?'تعذر الحفظ: '+error.message:'تم حفظ الإعلان بنجاح';}
 if(!error){resetEditor();await reload();}});
 await reload();
}

function renderSystemTab() {
  const host=document.getElementById('systemTabContent'); if (!host) return;
  const tab=systemPageState.tab;
  if (tab==='home-groups') { host.innerHTML=renderHomeGroupsManagement(); wireHomeGroupsManagement(); }
  else if (tab==='client-categories') { host.innerHTML=renderClientCategories(); wireClientCategories(); }
  else if (tab==='categories') { host.innerHTML=renderSystemCategories(); wireSystemCategories(); }
  else if (tab==='offers') { host.innerHTML=renderSystemOffers(); wireSystemOffers(); }
  else if (tab==='external-ads') { renderExternalAdsManagement(); }
  else if (tab==='finance') { host.innerHTML=renderSystemFinance(); wireSystemFinance(); }
  else if (tab==='christmas') { renderChristmasSettings(); }
  else if (tab==='customer-update') { renderCustomerUpdateMessages(); }
  else if (tab==='pin-customers') { host.innerHTML=renderPinResetRequests('customer'); wirePinRecovery('customer'); }
  else if (tab==='phone-verification') { host.innerHTML=renderCustomerPhoneVerifications(); wireCustomerPhoneVerifications(); }
  else if (tab==='pin-partners') { host.innerHTML=renderPinResetRequests('partners'); wirePinRecovery('partners'); }
  else if (tab==='support') { host.innerHTML=renderSystemSupport(); wireSystemSupport(); }
  else if (tab==='settings') { host.innerHTML=renderSystemSettings(); wireSystemSettingsActions(); }
  else if (tab==='audit') host.innerHTML=renderSystemAudit();
  else { host.innerHTML=renderSystemOverview(); wireSystemOverview(); }
}
function openSystemSection(tab){
  systemPageState.securityHistory[tab]=false;
  systemPageState.tab=tab;
  renderSystemPage(false);
}
function wireSystemTabs(){
  document.querySelectorAll('[data-system-tab]').forEach(button=>button.addEventListener('click',()=>openSystemSection(button.dataset.systemTab)));
}
async function renderSystemPage(forceRefresh=true) {
  const isCurrent=beginAdminPageRead('system');
  const content=document.getElementById('content');
  const tab=systemPageState.tab;
  const group=SYSTEM_GROUPS.find(g=>g.id===tab);
  if(tab==='home'||group){renderSystemDirectory(group);return;}
  const parent=systemToolGroup(tab);
  if(!parent){systemPageState.tab='home';renderSystemDirectory();return;}
  const header=systemSectionHeader(systemToolTitle(tab),'',parent.id,parent.title);
  content.innerHTML=`<div class="admin-hub">${header}<section class="loading-panel"><div class="spinner"></div><h2>جارٍ تحميل البيانات...</h2></section></div>`;
  wireSystemTabs();
  try {
    const securityTab=['phone-verification','pin-customers','pin-partners'].includes(tab);
    if(securityTab) await loadSystemSecurityRequests(tab);
    else if(tab==='support')await Promise.all([loadSupportOnly(),refreshSupportUnread()]);
    else await loadSystemData(tab);
    if(!isCurrent())return;
    content.innerHTML=`<div class="admin-hub">${header}<div class="admin-hub-toolbar"><button id="refreshSystem" type="button" class="admin-hub-back">${adminNavIcon('refresh')} تحديث البيانات</button></div><section class="panel system-tab-panel" id="systemTabContent"></section></div>`;
    wireSystemTabs();
    document.getElementById('refreshSystem')?.addEventListener('click',renderSystemPage);
    renderSystemTab();
    if(tab==='support' && pendingAdminNavigationTarget?.type==='support_message'){const target=pendingAdminNavigationTarget;pendingAdminNavigationTarget=null;await openSupportConversation(target.id,target.source);}
  } catch (e) {
    if(!isCurrent())return;
    content.innerHTML=`<div class="admin-hub">${header}<section class="panel"><h2>تعذر تحميل البيانات</h2><p>${escapeHtml(e && e.message ? e.message : String(e))}</p><button type="button" id="refreshSystem" class="secondary-btn">إعادة المحاولة</button></section></div>`;
    wireSystemTabs();document.getElementById('refreshSystem')?.addEventListener('click',renderSystemPage);
  }
}

function renderPlaceholder(pageId,label) { document.getElementById('content').innerHTML = `<section class="empty-state"><div class="empty-icon">${icons[pageId]||'•'}</div><span class="pill">قيد المراحل القادمة</span><h2>${escapeHtml(label)}</h2><p>هذه الصفحة مثبتة في التنقل وسيتم تنفيذها في المرحلة الخاصة بها.</p></section>`; }


// ===== إدارة هلا طلب: Security, admin permissions, and RLS review =====
const SECURITY_PERMISSION_LABELS = {
  can_dashboard:'لوحة المتابعة', can_orders:'الطلبات', can_stores:'المتاجر', can_drivers:'السائقون',
  can_users:'المستخدمون', can_reports:'التقارير', can_system:'إدارة النظام', can_security:'الأمان والصلاحيات'
};
let securityState = { admins:[], policies:[], summary:null, currentUserId:null };

function boolBadge(v, yes='مفعّل', no='غير مفعّل') {
  return `<span class="review-pill ${v?'review-approved':'review-rejected'}">${v?yes:no}</span>`;
}
function securityPermissionSummary(a){
  const keys=Object.keys(SECURITY_PERMISSION_LABELS);
  const enabled=keys.filter(k=>a[k]!==false);
  return `${enabled.length}/${keys.length}`;
}
async function loadSecurityData(){
  const session=(await supabase.auth.getSession()).data.session;
  securityState.currentUserId=session?.user?.id||null;
  const [admins,policies,summary] = await Promise.all([
    supabase.rpc('admin_security_list_admins'),
    supabase.rpc('admin_security_policy_report'),
    supabase.rpc('admin_security_summary')
  ]);
  if(admins.error) throw admins.error;
  if(policies.error) throw policies.error;
  if(summary.error) throw summary.error;
  securityState.admins=admins.data||[]; securityState.policies=policies.data||[]; securityState.summary=summary.data||{};
}
function renderSecurityOverview(){
  const s=securityState.summary||{};
  const disabled=securityState.policies.filter(x=>!x.rls_enabled);
  const unsafeKey = String(APP_CONFIG.supabaseAnonKey||'').toLowerCase().includes('service_role');
  const healthy=!unsafeKey && disabled.length===0;
  return `<section class="security-health-hero ${healthy?'healthy':'warning'}"><div class="security-health-icon">${healthy?'✅':'⚠️'}</div><div><span>حالة حماية لوحة الإدارة</span><h3>${healthy?'الحماية سليمة':'توجد نقاط تحتاج مراجعة'}</h3><p>${healthy?'فحوص الوصول والحماية الأساسية ناجحة، ولا يحتاج المدير اليومي إلى أي إجراء.':'راجع التفاصيل التقنية المتقدمة لمعرفة العناصر التي تحتاج معالجة.'}</p></div></section>
  <section class="system-overview-grid">
    <article class="system-source-card"><div class="system-source-icon">👤</div><div><span>المدراء النشطون</span><strong>${fmtNumber(s.active_admins||0)}</strong><small>حسابات إدارة مفعّلة</small></div></article>
    <article class="system-source-card"><div class="system-source-icon">🛡️</div><div><span>عناصر الحماية المفحوصة</span><strong>${fmtNumber(s.rls_enabled_tables||0)}</strong><small>تعمل بالحماية المطلوبة</small></div></article>
    <article class="system-source-card"><div class="system-source-icon">⚠️</div><div><span>تحتاج تدخل</span><strong>${fmtNumber(disabled.length + (unsafeKey?1:0))}</strong><small>${healthy?'لا توجد ملاحظات حرجة':'راجع التفاصيل المتقدمة'}</small></div></article>
  </section>
  <section class="panel system-intro"><div class="panel-head"><div><span>فحص اتصال الإدارة</span><h3>الوصول الإداري</h3></div>${boolBadge(healthy,'سليم','مراجعة')}</div>
  <div class="health-list"><div><span>مفتاح سري داخل واجهة الويب</span><b>${unsafeKey?'موجود — يحتاج إزالة':'غير موجود'}</b></div><div><span>التحقق من صلاحية المدير</span><b>مفعّل</b></div><div><span>حماية صلاحية المدير الحالي</span><b>مفعّلة</b></div></div>
  <p class="panel-note">للمعلومات البرمجية التفصيلية افتح تبويب «تفاصيل تقنية متقدمة» فقط عند الحاجة.</p></section>`;
}
function renderSecurityAdmins(){
  const rows=securityState.admins;
  return `<div class="system-section-head"><div><h3>صلاحيات المدراء</h3><p>تحديد الوحدات التي تظهر لكل مدير داخل لوحة الإدارة، مع حماية صلاحية الأمان للمدير الحالي.</p></div></div>
  <div class="table-wrap"><table class="data-table security-table"><thead><tr><th>المدير</th><th>البريد</th><th>الحالة</th><th>الصلاحيات</th><th>آخر تحديث</th><th></th></tr></thead><tbody>${rows.length?rows.map(a=>`<tr><td>${escapeHtml(a.display_name||'مدير')}</td><td>${escapeHtml(a.email||'—')}</td><td>${boolBadge(a.admin_active!==false,'نشط','متوقف')}</td><td>${securityPermissionSummary(a)} وحدات</td><td>${fmtDate(a.permissions_updated_at)}</td><td><button class="secondary-btn compact security-edit" data-id="${a.user_id}">إدارة الصلاحيات</button></td></tr>`).join(''):`<tr><td colspan="6" class="muted-cell">لا يوجد مدراء.</td></tr>`}</tbody></table></div>`;
}
function renderSecurityPolicies(){
  const rows=securityState.policies;
  return `<div class="advanced-tech-head"><div><span class="pill">للمسؤول التقني</span><h3>تفاصيل تقنية متقدمة</h3><p>هذه الصفحة مخصصة للفحص التقني لحماية قاعدة البيانات وسياسات الوصول. لا تحتاج تعديلها أثناء الإدارة اليومية.</p></div></div>
  <div class="table-wrap"><table class="data-table security-table"><thead><tr><th>الجدول التقني</th><th>حماية الصفوف</th><th>السياسات</th><th>سياسات الإدارة</th><th>الملاحظة</th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr><td><b>${escapeHtml(r.table_name)}</b></td><td>${boolBadge(r.rls_enabled,'مفعّلة','غير مفعّلة')}</td><td>${fmtNumber(r.policy_count)}</td><td>${fmtNumber(r.admin_policy_count)}</td><td>${escapeHtml(r.note||'—')}</td></tr>`).join(''):`<tr><td colspan="5" class="muted-cell">لا توجد نتائج.</td></tr>`}</tbody></table></div>`;
}
function openSecurityAdminModal(id){
  const a=securityState.admins.find(x=>x.user_id===id); if(!a)return;
  const own=id===securityState.currentUserId;
  const keys=Object.keys(SECURITY_PERMISSION_LABELS);
  const overlay=document.createElement('div'); overlay.className='modal-overlay';
  overlay.innerHTML=`<div class="modal-card small-modal"><div class="modal-head"><div><span class="pill">إدارة هلا طلب</span><h2>صلاحيات ${escapeHtml(a.display_name||a.email||'المدير')}</h2><p class="modal-subtitle">هذه الصلاحيات تنظّم الوصول إلى وحدات لوحة الإدارة. عضوية Admin نفسها تُدار من صفحة المستخدمين.</p></div><button class="icon-btn" id="securityClose">×</button></div>
  <form id="securityPermForm" class="security-permission-grid">${keys.map(k=>`<label class="security-permission-item"><input type="checkbox" data-perm="${k}" ${(a[k]!==false)?'checked':''} ${(own&&k==='can_security')?'disabled':''}><span><b>${SECURITY_PERMISSION_LABELS[k]}</b><small>${k==='can_security'?'إدارة الأمان وصلاحيات المدراء':'الوصول إلى هذه الوحدة داخل لوحة الإدارة'}</small></span></label>`).join('')}<div class="security-self-note">${own?'حسابك الحالي: لا يمكن إلغاء صلاحية الأمان عن نفسك.':''}</div><button class="primary-btn" type="submit">حفظ الصلاحيات</button><div id="securityPermMsg"></div></form></div>`;
  document.body.appendChild(overlay);
  const close=()=>overlay.remove(); overlay.querySelector('#securityClose').onclick=close; overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  overlay.querySelector('#securityPermForm').addEventListener('submit',async e=>{
    e.preventDefault(); const vals={}; keys.forEach(k=>{const el=overlay.querySelector(`[data-perm="${k}"]`); vals[k]=el?el.checked:(k==='can_security'&&own?true:false);});
    const msg=overlay.querySelector('#securityPermMsg'); msg.textContent='جارٍ الحفظ...';
    const {error}=await supabase.rpc('admin_security_update_permissions',{p_admin_id:id,...Object.fromEntries(keys.map(k=>['p_'+k.replace('can_',''),vals[k]]))});
    if(error){msg.textContent='تعذر الحفظ: '+error.message;return;} msg.textContent='تم حفظ الصلاحيات بنجاح.';
    await loadSecurityData(); setTimeout(()=>{close(); renderSecurityPage('admins');},350);
  });
}
function wireSecurityAdminButtons(){document.querySelectorAll('.security-edit').forEach(b=>b.addEventListener('click',()=>openSecurityAdminModal(b.dataset.id)));}

async function renderSecurityPage(forcedTab='overview'){
  const content=document.getElementById('content'); if(!content)return;
  content.innerHTML=`<section class="loading-panel"><div class="spinner"></div><h2>جارٍ فحص الأمان والصلاحيات...</h2><p>التحقق من حماية لوحة الإدارة وصلاحيات المدراء.</p></section>`;
  try{
    await loadSecurityData();
    content.innerHTML=`<section class="dashboard-hero"><div><span class="pill">لوحة الإدارة</span><h2>الأمان والصلاحيات</h2><p>حالة الحماية وصلاحيات المدراء بشكل مبسّط، مع تفاصيل تقنية منفصلة عند الحاجة.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><a href="regional-owner.html" class="secondary-btn" style="text-decoration:none">إدارة المناطق</a><button id="refreshSecurity" class="secondary-btn">↻ إعادة الفحص</button></div></section>
    <section class="system-tabs security-tabs"><button class="system-tab" data-security-tab="overview">حالة الحماية</button><button class="system-tab" data-security-tab="admins">صلاحيات المدراء</button><button class="system-tab" data-security-tab="policies">تفاصيل تقنية متقدمة</button></section><section class="panel system-tab-panel" id="securityHost"></section>`;
    let tab=forcedTab||'overview';
    const paint=()=>{document.querySelectorAll('[data-security-tab]').forEach(x=>x.classList.toggle('active',x.dataset.securityTab===tab)); const h=document.getElementById('securityHost'); h.innerHTML=tab==='admins'?renderSecurityAdmins():tab==='policies'?renderSecurityPolicies():renderSecurityOverview(); if(tab==='admins')wireSecurityAdminButtons();};
    document.querySelectorAll('[data-security-tab]').forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.securityTab;paint();}));
    document.getElementById('refreshSecurity').onclick=()=>renderSecurityPage(tab); paint();
  }catch(e){content.innerHTML=`<section class="empty-state"><div class="empty-icon">🛡️</div><span class="pill">إدارة هلا طلب</span><h2>تعذر تحميل فحص الأمان</h2><p>${escapeHtml(e?.message||String(e))}</p><p>تأكد من تشغيل ملف admin_stage9_security.sql مرة واحدة في Supabase.</p></section>`;}
}


let realtimeMonitorTimer = null;
let realtimeMonitorPresenceChannel = null;
let realtimeMonitorSessionPeak = 0;
let realtimeMonitorBusy = false;
let realtimeMonitorGeneration = 0;
const PRESENCE_REFERENCE_LIMIT = 200; // Free plan reference limit; change to 500 if plan becomes Pro.
let realtimeMonitorLastSnapshot = {
  total: 0,
  customer: 0,
  business: 0,
  driver: 0,
  unknown: 0,
  measured_at: null,
};

function normalizePresenceRole(value){
  const role=String(value||'').trim().toLowerCase();
  if(['customer','client','user'].includes(role)) return 'customer';
  if(['business','merchant','store','restaurant'].includes(role)) return 'business';
  if(['driver','courier'].includes(role)) return 'driver';
  return 'unknown';
}

function flattenPresenceState(state){
  const rows=[];
  Object.values(state||{}).forEach((bucket)=>{
    if(Array.isArray(bucket)) bucket.forEach((item)=>{ if(item && typeof item==='object') rows.push(item); });
    else if(bucket && typeof bucket==='object') rows.push(bucket);
  });
  return rows;
}

function realtimePresenceSnapshot(){
  const channel=realtimeMonitorPresenceChannel;
  if(!channel) return {...realtimeMonitorLastSnapshot, measured_at:new Date().toISOString()};
  let state={};
  try{ state=channel.presenceState?.()||{}; }catch(_){ state={}; }
  const rows=flattenPresenceState(state);
  const counts={customer:0,business:0,driver:0,unknown:0};
  rows.forEach((row)=>{ counts[normalizePresenceRole(row?.role)]++; });
  const snapshot={
    total:rows.length,
    customer:counts.customer,
    business:counts.business,
    driver:counts.driver,
    unknown:counts.unknown,
    measured_at:new Date().toISOString(),
  };
  realtimeMonitorLastSnapshot=snapshot;
  return snapshot;
}

function stopRealtimeMonitorAutoRefresh(){
  realtimeMonitorGeneration++;
  if(realtimeMonitorTimer){ clearInterval(realtimeMonitorTimer); realtimeMonitorTimer=null; }
  realtimeMonitorBusy=false;
  const channel=realtimeMonitorPresenceChannel;
  realtimeMonitorPresenceChannel=null;
  if(channel && supabase){ try{ void supabase.removeChannel(channel); }catch(_){ } }
}

function realtimeMonitorStatus(percent){
  const p=Number(percent||0);
  if(p>=95) return {label:'منطقة الخطر', cls:'critical', icon:'🔴'};
  if(p>=85) return {label:'تحذير', cls:'warning', icon:'🟠'};
  if(p>=70) return {label:'يحتاج مراقبة', cls:'watch', icon:'🟡'};
  return {label:'طبيعي', cls:'healthy', icon:'🟢'};
}

function fmtMonitorTime(v){
  const d=v?new Date(v):new Date();
  if(Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('ar-IQ',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true});
}

function updateRealtimeMonitorUi(payload){
  const current=Math.max(0,Number(payload?.total||0));
  const customer=Math.max(0,Number(payload?.customer||0));
  const business=Math.max(0,Number(payload?.business||0));
  const driver=Math.max(0,Number(payload?.driver||0));
  const unknown=Math.max(0,Number(payload?.unknown||0));
  const limit=PRESENCE_REFERENCE_LIMIT;
  const percent=Math.max(0,Math.min(999,(current/limit)*100));
  const status=realtimeMonitorStatus(percent);
  realtimeMonitorSessionPeak=Math.max(realtimeMonitorSessionPeak,current);

  const values={rtCurrent:current,rtCustomers:customer,rtBusinesses:business,rtDrivers:driver,rtReferenceLimit:limit,rtSessionPeak:realtimeMonitorSessionPeak};
  Object.entries(values).forEach(([id,value])=>{ const el=document.getElementById(id); if(el) el.textContent=fmtNumber(value); });
  const percentEl=document.getElementById('rtPercent'); if(percentEl) percentEl.textContent=`${percent.toLocaleString('ar-IQ',{maximumFractionDigits:1})}%`;
  const stampEl=document.getElementById('rtUpdatedAt'); if(stampEl) stampEl.textContent=fmtMonitorTime(payload?.measured_at);
  const sourceEl=document.getElementById('rtMetricSource'); if(sourceEl) sourceEl.textContent='المصدر: Supabase Presence — hala_online_users';
  const bar=document.getElementById('rtUsageBar'); if(bar) bar.style.width=`${Math.min(100,percent)}%`;

  const statusBox=document.getElementById('rtStatusBox');
  if(statusBox){
    statusBox.className=`realtime-status-box ${status.cls}`;
    const remaining=Math.max(0,limit-current);
    statusBox.innerHTML=`<div class="realtime-status-icon">${status.icon}</div><div><span>حالة الحمل</span><h3>${escapeHtml(status.label)}</h3><p>${current>=limit?'وصل عدد جلسات Presence إلى الحد المرجعي أو تجاوزه.':`متبقي تقريبًا ${fmtNumber(remaining)} جلسة قبل الحد المرجعي ${fmtNumber(limit)}.`}${unknown?` توجد ${fmtNumber(unknown)} جلسة بدون دور معروف.`:''}</p></div>`;
  }
  const msg=document.getElementById('rtMonitorMessage'); if(msg) msg.innerHTML='';
  const btn=document.getElementById('refreshRealtimeMonitor'); if(btn){btn.disabled=false;btn.textContent='↻ تحديث الآن';}
}

function showRealtimeMonitorError(error){
  const msg=document.getElementById('rtMonitorMessage');
  if(msg) msg.innerHTML=`<div class="alert error"><strong>تعذر قراءة Presence</strong><br>${escapeHtml(error?.message||'خطأ غير معروف')}<br><small>تأكد أن Realtime متاح وأن التطبيقات تستخدم قناة hala_online_users.</small></div>`;
  const btn=document.getElementById('refreshRealtimeMonitor'); if(btn){btn.disabled=false;btn.textContent='↻ إعادة المحاولة';}
}

async function refreshRealtimeMonitor(){
  if(realtimeMonitorBusy) return;
  realtimeMonitorBusy=true;
  const btn=document.getElementById('refreshRealtimeMonitor'); if(btn){btn.disabled=true;btn.textContent='جارٍ القراءة…';}
  try{
    const snapshot=realtimePresenceSnapshot();
    if(document.getElementById('realtimeMonitorPage')) updateRealtimeMonitorUi(snapshot);
  }catch(error){
    if(document.getElementById('realtimeMonitorPage')) showRealtimeMonitorError(error);
  }finally{ realtimeMonitorBusy=false; }
}

function startRealtimePresenceMonitor(){
  if(!supabase) return;
  const generation=++realtimeMonitorGeneration;
  const channel=supabase
    .channel('hala_online_users')
    .on('presence',{event:'sync'},()=>{
      if(generation!==realtimeMonitorGeneration || realtimeMonitorPresenceChannel!==channel) return;
      refreshRealtimeMonitor();
    })
    .on('presence',{event:'join'},()=>{
      if(generation!==realtimeMonitorGeneration || realtimeMonitorPresenceChannel!==channel) return;
      setTimeout(refreshRealtimeMonitor,80);
    })
    .on('presence',{event:'leave'},()=>{
      if(generation!==realtimeMonitorGeneration || realtimeMonitorPresenceChannel!==channel) return;
      setTimeout(refreshRealtimeMonitor,80);
    });
  realtimeMonitorPresenceChannel=channel;
  channel.subscribe((status,error)=>{
    if(generation!==realtimeMonitorGeneration || realtimeMonitorPresenceChannel!==channel) return;
    const normalized=String(status||'').toUpperCase();
    if(normalized==='SUBSCRIBED') refreshRealtimeMonitor();
    else if(error) showRealtimeMonitorError(error);
  });
}

function renderRealtimeMonitorPage(){
  stopRealtimeMonitorAutoRefresh();
  const content=document.getElementById('content'); if(!content) return;
  content.innerHTML=`<div id="realtimeMonitorPage">
    <section class="dashboard-hero realtime-monitor-hero"><div><span class="pill">مراقبة مباشرة</span><h2>المتصلون الآن في هلا طلب</h2><p>قراءة مباشرة من Supabase Presence للتطبيقات الأربعة. تتحدث فورًا عند الدخول والخروج، مع فحص احتياطي كل 60 ثانية.</p></div><button id="refreshRealtimeMonitor" class="secondary-btn">↻ تحديث الآن</button></section>
    <section class="realtime-monitor-grid">
      <article class="metric-card realtime-monitor-card"><div class="metric-icon">📡</div><div><span>المتصلون الآن</span><strong id="rtCurrent">—</strong><small>إجمالي جلسات التطبيقات المفتوحة</small></div></article>
      <article class="metric-card realtime-monitor-card"><div class="metric-icon">👤</div><div><span>العملاء</span><strong id="rtCustomers">—</strong><small>تطبيق العميل Android + iOS</small></div></article>
      <article class="metric-card realtime-monitor-card"><div class="metric-icon">🏪</div><div><span>المتاجر</span><strong id="rtBusinesses">—</strong><small>حسابات business المتصلة</small></div></article>
      <article class="metric-card realtime-monitor-card"><div class="metric-icon">🚚</div><div><span>السائقون</span><strong id="rtDrivers">—</strong><small>حسابات driver المتصلة</small></div></article>
      <article class="metric-card realtime-monitor-card"><div class="metric-icon">🎯</div><div><span>الحد المرجعي</span><strong id="rtReferenceLimit">${fmtNumber(PRESENCE_REFERENCE_LIMIT)}</strong><small>مرجع خطة Free الحالية</small></div></article>
      <article class="metric-card realtime-monitor-card"><div class="metric-icon">📊</div><div><span>نسبة الجلسات من الحد</span><strong id="rtPercent">—</strong><small>مؤشر تقديري للحمل وليس عداد Supabase الرسمي</small></div></article>
      <article class="metric-card realtime-monitor-card"><div class="metric-icon">⬆️</div><div><span>أعلى قراءة بهذه الجلسة</span><strong id="rtSessionPeak">${fmtNumber(realtimeMonitorSessionPeak)}</strong><small>منذ فتح صفحة المراقبة</small></div></article>
    </section>
    <section id="rtStatusBox" class="realtime-status-box healthy"><div class="realtime-status-icon">🟢</div><div><span>حالة الحمل</span><h3>جارٍ الاتصال…</h3><p>يتم الاشتراك في قناة Presence المشتركة.</p></div></section>
    <article class="panel realtime-usage-panel"><div class="panel-head"><div><span>مؤشر الحمل</span><h3>القرب من الحد المرجعي</h3></div><span class="tag">Live + فحص كل 60 ثانية</span></div><div class="realtime-progress"><span id="rtUsageBar"></span></div><div class="realtime-monitor-meta"><span>آخر تحديث: <strong id="rtUpdatedAt">—</strong></span><span id="rtMetricSource">Supabase Presence</span></div></article>
    <div id="rtMonitorMessage"></div>
    <section class="panel realtime-security-note"><div class="panel-head"><div><span>ملاحظة</span><h3>هذه الصفحة تعد جلسات التطبيقات الفعلية</h3></div><span class="tag">Presence</span></div><p>كل جهاز مفتوح في الواجهة يسجل Presence واحدًا. إذا فتح نفس الحساب على جهازين فسيظهر كجلستين. النسبة وحالة الحمل تقارن هذه الجلسات بحد مرجعي 200 لخطة Free الحالية: أقل من 70% طبيعي، 70–84% مراقبة، 85–94% تحذير، و95% فأكثر منطقة خطر. هذا مؤشر عملي وليس نفس عداد WebSocket الرسمي داخل Supabase.</p></section>
  </div>`;
  document.getElementById('refreshRealtimeMonitor')?.addEventListener('click',refreshRealtimeMonitor);
  startRealtimePresenceMonitor();
  realtimeMonitorTimer=setInterval(()=>{
    if(document.getElementById('realtimeMonitorPage')) refreshRealtimeMonitor();
    else stopRealtimeMonitorAutoRefresh();
  },60000);
}

function wireDashboard() {
  const sidebar=document.getElementById('sidebar'), overlay=document.getElementById('sidebarOverlay'); const close=()=>{sidebar.classList.remove('open');overlay.classList.remove('show');};
  document.getElementById('menuBtn')?.addEventListener('click',()=>{sidebar.classList.toggle('open');overlay.classList.toggle('show');}); overlay.addEventListener('click',close);
  document.querySelectorAll('.nav-item[data-page]').forEach(btn=>btn.addEventListener('click',()=>{++adminPageReadGeneration;stopRealtimeMonitorAutoRefresh();stopOrdersAutoRefresh();document.querySelectorAll('.nav-item[data-page]').forEach(x=>x.classList.remove('active'));btn.classList.add('active');if(btn.dataset.page==='system')systemPageState.tab=btn.dataset.systemTarget||'home';const label=btn.textContent.trim();document.getElementById('pageTitle').textContent=label;btn.dataset.page==='orders'?renderOrdersPage():btn.dataset.page==='stores'?renderStoresPage():btn.dataset.page==='storeStatus'?renderQuickStoreStatus():btn.dataset.page==='zones'?renderZoneBoundaryEditor():btn.dataset.page==='drivers'?renderDriversPage():btn.dataset.page==='users'?renderUsersPage():btn.dataset.page==='reports'?renderReportsPage():btn.dataset.page==='monitor'?renderRealtimeMonitorPage():btn.dataset.page==='system'?renderSystemPage():btn.dataset.page==='settings'?renderSecurityPage():renderPlaceholder(btn.dataset.page,label);close();}));
  document.getElementById('logoutBtn').addEventListener('click',async()=>{
    document.getElementById('phoneVerificationCodeModal')?.remove();
    stopOrdersAutoRefresh();
    try{ await deactivateCurrentPushDevice(); }catch(_){}
    await supabase.auth.signOut();
    renderLogin();
  });
}
function renderAdminAuthRetry() {
  app.innerHTML = `<main class="auth-shell"><section class="auth-card"><h2>تعذر التحقق من الجلسة مؤقتاً</h2><p>تحقق من الاتصال وحاول مرة أخرى. لم يتم تسجيل خروجك بسبب خطأ الاتصال.</p><button id="retryAdminSession" class="primary-btn" type="button">إعادة المحاولة</button></section></main>`;
  document.getElementById('retryAdminSession').addEventListener('click', (event) => {
    event.currentTarget.disabled = true;
    void boot();
  });

}
async function openVerifiedAdmin(user) {
  try {
    const before = await supabase.auth.getSession();
    if (before.error) return renderAdminAuthRetry();
    if (!before.data?.session?.user) return renderLogin();
    const expectedToken = before.data.session.access_token;
    if (!expectedToken || before.data.session.user.id !== user.id) return renderAdminAuthRetry();
    const result = await checkAdminAccess(user, expectedToken);
    if (result === 'retry') return renderAdminAuthRetry();
    const { data, error } = await supabase.auth.getSession();
    if (error) return renderAdminAuthRetry();
    if (!data.session?.user) return renderLogin();
    if (data.session.user.id !== user.id || data.session.access_token !== expectedToken) return renderAdminAuthRetry();
    if (result === 'denied') {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
      if (signOutError) return renderAdminAuthRetry();
      return renderLogin('هذا الحساب غير مخوّل للدخول إلى لوحة الإدارة.');
    }
    return renderDashboard(user);
  } catch (_) { return renderAdminAuthRetry(); }
}
async function boot() {
  if (!isSupabaseConfigured()) return renderSetup();
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return renderAdminAuthRetry();
    const user = data.session?.user;
    if (!user) return renderLogin();
    return await openVerifiedAdmin(user);
  } catch (_) { return renderAdminAuthRetry(); }
}
boot();

// Final operational tables and full Arabic order statuses


/* =========================================================
   Admin Stage 30 — full mobile table/card enhancement.
   Pure presentation: labels table cells from their own headers
   and applies a responsive card class. No data/backend changes.
   ========================================================= */
function stage30EnhanceManagementTables(root=document){
  const tables=root.querySelectorAll?.('table.data-table:not([data-stage30-ready])')||[];
  tables.forEach(table=>{
    const headers=[...table.querySelectorAll('thead th')].map(th=>th.textContent.trim().replace(/\s+/g,' '));
    if(!headers.length) return;
    table.classList.add('mobile-stack-table');
    table.dataset.stage30Ready='1';
    table.querySelectorAll('tbody tr').forEach(row=>{
      [...row.children].forEach((cell,index)=>{
        if(cell.tagName!=='TD') return;
        if(cell.hasAttribute('colspan')) { cell.dataset.mobileLabel=''; return; }
        const label=headers[index]||'';
        cell.dataset.mobileLabel=label;
      });
    });
  });
}

function stage30StartResponsiveObserver(){
  let raf=0;
  const run=()=>{raf=0;stage30EnhanceManagementTables(document)};
  stage30EnhanceManagementTables(document);
  const observer=new MutationObserver(()=>{
    if(raf) return;
    raf=requestAnimationFrame(run);
  });
  observer.observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
  window.addEventListener('resize',run,{passive:true});
}

if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',stage30StartResponsiveObserver,{once:true});
}else{
  stage30StartResponsiveObserver();
}


/* =========================================================
   Admin Stage 31 — final responsive QA helper.
   Re-applies presentation labels after orientation/pageshow
   without touching data, Supabase, PIN or notification logic.
   ========================================================= */
function stage31FinalResponsiveRefresh(){
  try{ stage30EnhanceManagementTables(document); }catch(_e){}
  document.documentElement.style.setProperty('--stage31-vh', `${window.innerHeight * 0.01}px`);
}
window.addEventListener('orientationchange',()=>setTimeout(stage31FinalResponsiveRefresh,120),{passive:true});
window.addEventListener('pageshow',stage31FinalResponsiveRefresh,{passive:true});
if(window.visualViewport){
  window.visualViewport.addEventListener('resize',stage31FinalResponsiveRefresh,{passive:true});
}
stage31FinalResponsiveRefresh();


// Zone boundary editor (Stage 8). Save only through the admin-checked RPC.
let zoneEditorMap=null,zoneEditorLayer=null,zoneEditorMarkers=[];
function zoneEditorGeometry(raw){
  if(typeof raw==='string'){try{raw=JSON.parse(raw)}catch{return null}}
  if(raw?.type==='Feature')raw=raw.geometry;
  if(raw?.type==='Polygon' && Array.isArray(raw.coordinates?.[0]))return raw;
  return null;
}
function zoneEditorCoords(){return zoneEditorMarkers.map(m=>[m.getLatLng().lng,m.getLatLng().lat]);}
function zoneEditorDraw(){
  if(!zoneEditorMap)return;
  if(zoneEditorLayer)zoneEditorMap.removeLayer(zoneEditorLayer);
  const pts=zoneEditorMarkers.map(m=>m.getLatLng());
  const label=document.getElementById('zoneBoundaryArea')?.selectedOptions?.[0]?.textContent||'';
  const color=label.includes('كارملش')?'#16a34a':label.includes('برطلة')?'#7c3aed':'#f97316';
  zoneEditorLayer=L.polygon(pts,{color,weight:3,fillOpacity:.18}).addTo(zoneEditorMap);
}
function zoneEditorClear(){zoneEditorMarkers.forEach(m=>m.remove());zoneEditorMarkers=[];zoneEditorDraw();}
function zoneEditorAdd(latlng){
  const marker=L.marker(latlng,{draggable:true}).addTo(zoneEditorMap);
  marker.on('drag',zoneEditorDraw);
  marker.on('click',()=>{if(!document.getElementById('zoneRemovePoint')?.checked)return;marker.remove();zoneEditorMarkers=zoneEditorMarkers.filter(m=>m!==marker);zoneEditorDraw();});
  zoneEditorMarkers.push(marker);zoneEditorDraw();
}
async function zoneEditorLoadLeaflet(){
  if(window.L)return;
  if(!document.getElementById('zoneLeafletCss')){
    const link=document.createElement('link');link.id='zoneLeafletCss';link.rel='stylesheet';link.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.append(link);
  }
  await new Promise((resolve,reject)=>{const el=document.createElement('script');el.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';el.onload=resolve;el.onerror=()=>reject(new Error('تعذر تحميل مكتبة الخريطة'));document.head.append(el);});
}
async function renderZoneBoundaryEditor(){
  const root=document.getElementById('content');
  if(zoneEditorMap){zoneEditorMap.remove();zoneEditorMap=null;zoneEditorMarkers=[];zoneEditorLayer=null;}
  root.innerHTML=`<section class="panel" style="padding:18px"><h2>🗺️ رسم حدود مناطق التوصيل</h2><p>اختَر المنطقة، اضغط على الخريطة لإضافة نقاط، واسحب النقاط لتعديل الحدود. احفظ فقط بعد التأكد من الرسم.</p><label>المنطقة <select id="zoneBoundaryArea"></select></label><div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"><label><input type="checkbox" id="zoneRemovePoint"> حذف نقطة عند الضغط عليها</label><button type="button" id="zoneUndoPoint">تراجع عن آخر نقطة</button><button type="button" id="zoneReloadBoundary">استعادة الرسم المحفوظ</button><button type="button" class="primary-btn compact" id="zoneSaveBoundary">حفظ الحدود</button></div><div id="zoneBoundaryMap" style="height:440px;max-height:65vh;border:1px solid #ddd;border-radius:12px;direction:ltr"></div><p id="zoneBoundaryStatus" role="status" style="margin-top:12px"></p><p class="panel-note">يتم منع الرسومات غير الصالحة والتداخلات غير المقصودة من قاعدة البيانات. تغيير الحدود يؤثر على تحديد منطقة العملاء؛ راجعها قبل الحفظ.</p></section>`;
  // Stage 10: Zone/area management, independent of the map editor.
  const manage=document.createElement('section');
  manage.className='panel';manage.style.padding='18px';manage.style.marginBottom='16px';
  root.prepend(manage);
  const drawManage=async()=>{
    const {data,error}=await supabase.rpc('hala_admin_list_zone_management_v1');
    if(error){manage.textContent='إدارة المناطق تحتاج SQL المرحلة العاشرة: '+error.message;return;}
    const zones=data?.zones||[], managedAreas=data?.areas||[];
    manage.innerHTML=`<h3>إدارة الزونات والمناطق</h3><p class="panel-note">المنطقة الجديدة تبدأ متوقفة لحين رسم حدودها وتفعيلها. إيقاف منطقة قد يمنع طلبات جديدة منها.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end"><label>زون جديد <input id="newZoneName" maxlength="80" placeholder="مثلاً بعشيقة"></label><button type="button" id="createZoneBtn">إضافة زون</button>
      <label>الزون <select id="newAreaZone">${zones.map(z=>`<option value="${escapeHtml(z.id)}">${escapeHtml(z.name)}</option>`).join('')}</select></label>
      <label>منطقة جديدة <input id="newAreaName" maxlength="80" placeholder="اسم المنطقة"></label><button type="button" id="createAreaBtn">إضافة منطقة</button></div>
      <div style="margin-top:12px">${zones.map(z=>`<div style="padding:8px;border-bottom:1px solid #ddd"><strong>${escapeHtml(z.name)}</strong> — ${z.is_active?'مفعّل':'متوقف'} <button type="button" data-zone-toggle="${escapeHtml(z.id)}" data-active="${z.is_active?'false':'true'}">${z.is_active?'إيقاف الزون':'تفعيل الزون'}</button>
      ${managedAreas.filter(a=>a.zone_id===z.id).map(a=>`<div style="padding:6px 18px">${escapeHtml(a.name)} — ${a.is_active?'مفعّلة':'متوقفة'} ${a.has_boundary?'✓ حدود مرسومة':'⚠ بدون حدود'} <button type="button" data-area-toggle="${escapeHtml(a.id)}" data-active="${a.is_active?'false':'true'}">${a.is_active?'إيقاف':'تفعيل'}</button> <button type="button" data-ad-edit="${escapeHtml(a.id)}">تعديل</button> <button type="button" data-ad-delete="${escapeHtml(a.id)}">حذف</button></div>`).join('')}</div>`).join('')}</div><p id="zoneManageMessage" role="status"></p>`;
    const feedback=msg=>{const e=manage.querySelector('#zoneManageMessage');if(e)e.textContent=msg;};
    const call=async(fn,args,warning)=>{if(warning&&!confirm(warning))return;const {error}=await supabase.rpc(fn,args);if(error){feedback('تعذر الحفظ: '+error.message);return;}await drawManage();};
    manage.querySelector('#createZoneBtn').onclick=()=>{const name=manage.querySelector('#newZoneName').value.trim();if(name.length<2)return feedback('اكتب اسم الزون');call('hala_admin_create_zone_v1',{p_name:name});};
    manage.querySelector('#createAreaBtn').onclick=()=>{const name=manage.querySelector('#newAreaName').value.trim(),zone=manage.querySelector('#newAreaZone').value;if(name.length<2)return feedback('اكتب اسم المنطقة');call('hala_admin_create_area_v1',{p_zone_id:zone,p_name:name}).then(()=>renderZoneBoundaryEditor());};
    manage.querySelectorAll('[data-zone-toggle]').forEach(b=>b.onclick=()=>call('hala_admin_set_zone_active_v1',{p_zone_id:b.dataset.zoneToggle,p_active:b.dataset.active==='true'},'تغيير حالة الزون يؤثر على ظهور المتاجر وتحديد المناطق. متابعة؟'));
    manage.querySelectorAll('[data-area-toggle]').forEach(b=>b.onclick=()=>call('hala_admin_set_area_active_v1',{p_area_id:b.dataset.areaToggle,p_active:b.dataset.active==='true'},'تغيير حالة المنطقة يؤثر على توفر الخدمة للزبائن. متابعة؟'));
  };
  await drawManage();
  const status=document.getElementById('zoneBoundaryStatus');
  const setStatus=(msg)=>{if(status)status.textContent=msg};
  const {data, error}=await supabase.rpc('hala_admin_list_delivery_areas_v1');
  if(error){setStatus('تعذر تحميل المناطق: '+error.message+' — نفّذ SQL المرحلة الثامنة بعد المراجعة.');return;}
  const areas=data||[];
  if(!areas.length){setStatus('لا توجد مناطق توصيل.');return;}
  const select=document.getElementById('zoneBoundaryArea');
  select.innerHTML=areas.map(a=>`<option value="${escapeHtml(a.area_id)}">${escapeHtml(a.zone_name)} — ${escapeHtml(a.area_name)}</option>`).join('');
  try{await zoneEditorLoadLeaflet()}catch(e){setStatus(e.message);return;}
  if(!document.getElementById('zoneBoundaryMap'))return;
  zoneEditorMap=L.map('zoneBoundaryMap').setView([36.27,43.37],11);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(zoneEditorMap);
  const loadArea=()=>{
    zoneEditorClear();
    const area=areas.find(a=>String(a.area_id)===select.value);
    const geometry=zoneEditorGeometry(area?.boundary);
    const ring=geometry?.coordinates?.[0]||[];
    const points=ring.length>1&&JSON.stringify(ring[0])===JSON.stringify(ring[ring.length-1])?ring.slice(0,-1):ring;
    points.forEach(pt=>{if(Array.isArray(pt)&&Number.isFinite(Number(pt[0]))&&Number.isFinite(Number(pt[1])))zoneEditorAdd([Number(pt[1]),Number(pt[0])]);});
    if(zoneEditorMarkers.length>=3)zoneEditorMap.fitBounds(zoneEditorLayer.getBounds().pad(.2));
    setStatus(`المنطقة: ${area?.area_name||''} — ${zoneEditorMarkers.length} نقاط`);
  };
  zoneEditorMap.on('click',e=>{if(!document.getElementById('zoneRemovePoint')?.checked)zoneEditorAdd(e.latlng);});
  select.addEventListener('change',loadArea);
  document.getElementById('zoneReloadBoundary').addEventListener('click',loadArea);
  document.getElementById('zoneUndoPoint').addEventListener('click',()=>{const m=zoneEditorMarkers.pop();if(m)m.remove();zoneEditorDraw();});
  document.getElementById('zoneSaveBoundary').addEventListener('click',async()=>{
    const coords=zoneEditorCoords();
    if(coords.length<3){setStatus('يجب رسم ثلاث نقاط على الأقل.');return;}
    if(!confirm('هل تريد حفظ الحدود الجديدة؟ سيؤثر التغيير على تحديد منطقة العملاء.'))return;
    const button=document.getElementById('zoneSaveBoundary');button.disabled=true;
    const geometry={type:'Polygon',coordinates:[[...coords,coords[0]]]};
    const {error:saveError}=await supabase.rpc('hala_admin_update_area_boundary_v1',{p_area_id:select.value,p_boundary:geometry});
    button.disabled=false;
    if(saveError){setStatus('لم يتم الحفظ: '+saveError.message);return;}
    areas.find(a=>String(a.area_id)===select.value).boundary=geometry;
    setStatus('تم حفظ حدود المنطقة بنجاح.');
  });
  loadArea();setTimeout(()=>zoneEditorMap?.invalidateSize(),100);
}
