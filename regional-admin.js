import { regional as client } from './regional-client.js';
import { ZONES,PERMS,IMPLEMENTED,el,replace,number,money,dateTime,today,dayString,tag,btn,note,empty,field,pair,profile,metric,statusTag,statusLabel,message,rpc,getVerifiedContext,dialog,closeDialogs,listPager,table,sectionHead,renderRegistrationQueue } from './regional-shared.js';
const root=document.getElementById('regional-app');
let context=null,user=null,main=null,nav=null,current='home',generation=0,checkRunning=false,loginRunning=false;
let ordersClosed=false,reportMode='orders',reportBasis='created';
const allowed=k=>context?.permissions?.[k]===true;
const clear=()=>{generation++;closeDialogs();context=null;user=null;main=null;nav=null;};
function login(text=''){
 clear();root.className='center-screen';const email=el('input',{type:'email',required:true,autocomplete:'username',dir:'ltr',placeholder:'name@example.com'}),password=el('input',{type:'password',required:true,autocomplete:'current-password',dir:'ltr'});
 const submit=el('button',{type:'submit',class:'btn primary'},'دخول إدارة برطلة'),feedback=el('div',{},text?note(text,'error'):null);
 const form=el('form',{},field('البريد الإلكتروني',email),field('كلمة المرور',password),submit,feedback);
 form.addEventListener('submit',async e=>{e.preventDefault();if(loginRunning)return;loginRunning=true;submit.disabled=true;replace(feedback,note('جارٍ التحقق…'));try{
  const r=await client.auth.signInWithPassword({email:email.value.trim(),password:password.value});password.value='';
  if(r.error)throw r.error;await verify(true);
 }catch{if(form.isConnected)replace(feedback,note('تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور والاتصال.','error'));}finally{loginRunning=false;submit.disabled=false;}});
 replace(root,el('section',{class:'auth-card'},profile('الإدارة الإقليمية'),el('div',{},el('h1',{},'إدارة برطلة'),el('p',{class:'muted'},'سجّل الدخول بالحساب المخصص لمنطقة برطلة.')),form,el('small',{},'حساب الإدارة الرئيسية له رابط وجلسة منفصلان.')));
}
function blocked(text){
 clear();root.className='center-screen';replace(root,el('section',{class:'blocked-card'},profile('إدارة برطلة'),el('h2',{},'الدخول غير متاح'),note(text,'error'),el('div',{class:'actions'},btn('إعادة التحقق',()=>verify(true),'primary'),btn('تسجيل الخروج',logout))));
}
async function logout(){clear();try{await client.auth.signOut({scope:'local'});}catch{}login();}
async function verify(force=false){
 if(checkRunning)return;checkRunning=true;
 try{
  const result=await getVerifiedContext(client);
  if(!result){login();return;}
  if(result.context?.role!=='regional_manager'||result.context.zone_id!==ZONES.bartella){
   blocked('الحساب غير مفعّل لإدارة برطلة أو النظام بعده مقفول. تواصل مع الإدارة الرئيسية.');return;
  }
  const changed=!context||context.revision!==result.context.revision||user?.id!==result.user.id;
  context=result.context;user=result.user;
  if(force||changed||!main){if(current!=='home'&&!allowed(current))current='home';shell();}
 }catch{blocked('تعذر التحقق من الصلاحيات أو الاتصال. لا يتم عرض البيانات قبل نجاح التحقق.');}finally{checkRunning=false;}
}
function shell(){
 generation++;closeDialogs();root.className='';
 nav=el('nav',{class:'nav','aria-label':'أقسام الإدارة'});
 const menu=[['home','الرئيسية'],...IMPLEMENTED.filter(x=>allowed(x)).map(x=>[x,PERMS[x]])];
 const sidebar=el('aside',{class:'sidebar'},profile('إدارة برطلة'),nav,el('div',{class:'sidefoot'},btn('تسجيل الخروج',logout)));
 const header=el('header',{class:'topbar'},el('div',{},el('h1',{},'إدارة برطلة'),el('small',{},user.email??'حساب المنطقة')),el('div',{class:'actions'},tag('برطلة فقط','good'),btn('خروج',logout,'sm mobile-only')));
 main=el('main',{class:'content'});replace(root,el('div',{class:'layout'},sidebar,el('div',{class:'main'},header,main)));
 for(const [key,label] of menu){const b=el('button',{type:'button','data-section':key,onClick:()=>showPage(key)},label);nav.append(b);}
 showPage(current);
}
function showPage(key){
 if(!context||!main)return;if(key!=='home'&&!allowed(key))key='home';
 current=key;closeDialogs();const g=++generation;const host=main;const isCurrent=()=>generation===g&&host===main&&!!context;
 nav.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.section===key));
 replace(host,empty('جارٍ تحميل البيانات…'));
 const render=async()=>{if(key==='home')await home(host,isCurrent);else if(key==='orders')await orders(host,isCurrent,0);else if(key==='stores')await stores(host,isCurrent,0);else if(key==='drivers')await drivers(host,isCurrent,0);else if(key==='approvals')await renderRegistrationQueue(client,host,false,0,isCurrent);else if(key==='reports')await reports(host,isCurrent);};
 render().catch(e=>{if(isCurrent())replace(host,note(message(e),'error'),btn('إعادة المحاولة',()=>showPage(key),'primary'));});
}
async function home(host,valid){
 const defs=[['orders','الطلبات الجارية','hala_regional_admin_list_orders_v1'],['stores','المتاجر','hala_regional_admin_list_stores_v1'],['drivers','السائقون','hala_regional_admin_list_drivers_v1'],['approvals','طلبات الانضمام','hala_regional_admin_list_registration_requests_v1']];
 const data=await Promise.allSettled(defs.filter(d=>allowed(d[0])).map(async d=>({key:d[0],label:d[1],value:(await rpc(client,d[2],{p_limit:1,p_offset:0}))?.total??0})));
 if(!valid())return;
 replace(host,sectionHead('نظرة عامة','متابعة نشاط برطلة فقط.',btn('تحديث',()=>showPage('home'),'sm')),
 el('div',{class:'cards'},data.map((r,i)=>r.status==='fulfilled'?el('article',{class:'metric'},el('small',{},r.value.label),el('strong',{},number(r.value.value)),btn('عرض',()=>showPage(r.value.key),'sm')):el('article',{class:'metric'},el('small',{},'تعذر تحميل العدد'),btn('إعادة المحاولة',()=>showPage('home'),'sm')))),
 !data.length?note('اختر أحد الأقسام المسموح بها، أو تواصل مع الإدارة الرئيسية لمنحك الصلاحيات.'):null);
}
async function orders(host,valid,offset){
 const p=await rpc(client,ordersClosed?'hala_regional_admin_list_closed_orders_v1':'hala_regional_admin_list_orders_v1',{p_limit:50,p_offset:offset});if(!valid())return;
 const change=(closed)=>{ordersClosed=closed;showPage('orders');};
 replace(host,sectionHead('الطلبات','الطلبات المنسوبة إلى برطلة وقت إنشائها.',btn('تحديث',()=>showPage('orders'),'sm')),
 el('div',{class:'tabs'},btn('الطلبات الجارية',()=>change(false),!ordersClosed?'active':''),btn('المكتملة والملغاة',()=>change(true),ordersClosed?'active':'')),
 el('section',{class:'panel'},(p.items||[]).length?el('div',{class:'list'},p.items.map(o=>el('article',{class:'entry'},el('div',{class:'details'},el('div',{class:'entry-title'},'#'+String(o.order_number??'—'),' · ',o.store_name??'متجر'),el('div',{class:'meta'},statusTag(o.status),tag(o.fulfillment_type==='pickup'?'سفري':'توصيل'),money(o.total),dateTime(o.created_at))),btn('التفاصيل',()=>orderDetail(o.id),'sm')))):empty('لا توجد طلبات في هذا القسم.'),listPager(Number(p.total||0),offset,50,o=>orders(host,valid,o).catch(e=>{if(valid())replace(host,note(message(e),'error'));}))));
}
async function orderDetail(id){
 const m=dialog('تفاصيل الطلب');m.body.append(empty('جارٍ تحميل التفاصيل…'));try{const o=await rpc(client,'hala_regional_admin_get_order_v1',{p_order_id:id});if(!m.dialog.open)return;
 replace(m.body,el('div',{class:'kv'},pair('رقم الطلب',o.order_number),pair('المتجر',o.store_name),pair('الحالة',statusLabel(o.status)),pair('الزبون',o.customer_name),pair('الهاتف',o.customer_phone),pair('العنوان',o.delivery_address),pair('منطقة التوصيل',o.delivery_area_name),pair('نوع الطلب',o.fulfillment_type==='pickup'?'سفري':'توصيل'),pair('ملاحظات',o.notes),pair('الوقت',dateTime(o.created_at))),
 el('section',{class:'panel'},el('h3',{},'المنتجات'),(o.items||[]).length?el('div',{class:'list'},o.items.map(i=>el('article',{class:'entry'},el('div',{class:'details'},el('strong',{},i.product_name??'منتج'),el('small',{},[i.variant_name,i.package_label,i.notes].filter(Boolean).join(' · ')),(i.options||[]).map(x=>el('small',{},x.name??'إضافة',' · ',money(x.price)))),el('div',{},number(i.quantity),' × ',money(i.unit_price))))):empty('لا توجد تفاصيل منتجات.')),
 el('div',{class:'cards'},metric('المنتجات',money(o.subtotal)),metric('التوصيل',money(o.delivery_fee)),metric('الخصم',money(o.discount_amount)),metric('الإجمالي',money(o.total))));
 }catch(e){if(m.dialog.open)replace(m.body,note(message(e),'error'));}
}
async function runControl(action,feedback,refresh){try{await action();refresh();}catch(e){replace(feedback,note(message(e),'error'));}}
async function stores(host,valid,offset){
 const p=await rpc(client,'hala_regional_admin_list_stores_v1',{p_limit:50,p_offset:offset});if(!valid())return;
 const feedback=el('div');const refresh=()=>showPage('stores');
 const entries=(p.items||[]).map(s=>{
  let actions=[];const approved=s.review_status==='approved',active=s.lifecycle_status==='active'&&s.is_active===true;
  if(approved&&active&&!s.always_open&&!s.always_open_24h&&typeof s.is_open==='boolean')actions.push(btn(s.is_open?'إغلاق المتجر':'فتح المتجر',async e=>{
   const b=e.currentTarget;if(!confirm(s.is_open?'تأكيد إغلاق المتجر؟':'تأكيد فتح المتجر؟'))return;b.disabled=true;await runControl(()=>rpc(client,'hala_regional_admin_set_store_open_v1',{p_store_id:s.id,p_is_open:!s.is_open,p_expected_is_open:s.is_open}),feedback,refresh);b.disabled=false;
  },'sm'));
  if(approved&&(active||s.lifecycle_status==='paused'))actions.push(btn(active?'إيقاف مؤقت':'إعادة تفعيل',async e=>{
   const reason=window.prompt(active?'اكتب سبب الإيقاف المؤقت. يجب إنهاء الطلبات الجارية أولاً.':'سبب إعادة التفعيل (اختياري):','');if(reason===null||(active&&reason.trim().length<3))return;
   const b=e.currentTarget;b.disabled=true;await runControl(()=>rpc(client,'hala_regional_admin_set_store_lifecycle_v1',{p_store_id:s.id,p_status:active?'paused':'active',p_expected_status:s.lifecycle_status,p_reason:reason.trim()}),feedback,refresh);b.disabled=false;
  },active?'danger sm':'primary sm'));
  return el('article',{class:'entry'},el('div',{class:'details'},el('div',{class:'entry-title'},s.name??'متجر'),el('div',{class:'meta'},statusTag(s.review_status),statusTag(s.lifecycle_status),tag(s.is_open?'مفتوح':'مغلق',s.is_open?'good':'')),el('small',{},s.address_text??'—'),el('small',{},s.phone??'—')),el('div',{class:'actions'},actions));
 });
 replace(host,sectionHead('المتاجر والمطاعم','فتح وإغلاق وإيقاف مؤقت ضمن منطقتك.',btn('تحديث',refresh,'sm')),feedback,el('section',{class:'panel'},entries.length?el('div',{class:'list'},entries):empty('لا توجد متاجر في برطلة بعد.'),listPager(Number(p.total||0),offset,50,o=>stores(host,valid,o).catch(e=>{if(valid())replace(host,note(message(e),'error'));}))));
}
async function drivers(host,valid,offset){
 const p=await rpc(client,'hala_regional_admin_list_drivers_v1',{p_limit:50,p_offset:offset});if(!valid())return;const feedback=el('div');const refresh=()=>showPage('drivers');
 const entries=(p.items||[]).map(d=>{
  const can=d.scope_active===true&&d.review_status==='approved'&&['active','suspended'].includes(d.access_status);
  return el('article',{class:'entry'},el('div',{class:'details'},el('div',{class:'entry-title'},d.driver_name??'سائق'),el('div',{class:'meta'},tag(d.driver_type==='hala'?'سائق هلا طلب':'سائق متجر'),statusTag(d.review_status),statusTag(d.access_status)),d.store_name?el('small',{},d.store_name):null,el('small',{},d.phone??'—')),
   can?btn(d.access_status==='active'?'إيقاف مؤقت':'إعادة تنشيط',async e=>{
    const suspend=d.access_status==='active';const reason=window.prompt(suspend?'سبب الإيقاف المؤقت (بعد إكمال الطلبات):':'سبب إعادة التنشيط (اختياري):','');if(reason===null||(suspend&&reason.trim().length<3))return;
    const b=e.currentTarget;b.disabled=true;await runControl(()=>rpc(client,'hala_regional_admin_set_driver_access_v1',{p_driver_id:d.driver_id,p_status:suspend?'suspended':'active',p_expected_status:d.access_status,p_reason:reason.trim()}),feedback,refresh);b.disabled=false;
   },d.access_status==='active'?'danger sm':'primary sm'):null);
 });
 replace(host,sectionHead('السائقون','السائقون المرتبطون بمنطقة برطلة.',btn('تحديث',refresh,'sm')),feedback,el('section',{class:'panel'},entries.length?el('div',{class:'list'},entries):empty('لا يوجد سائقون في برطلة بعد.'),listPager(Number(p.total||0),offset,50,o=>drivers(host,valid,o).catch(e=>{if(valid())replace(host,note(message(e),'error'));}))));
}
let reportFrom=today(),reportTo=today();
async function reports(host,valid){
 const from=el('input',{type:'date',value:reportFrom,required:true}),to=el('input',{type:'date',value:reportTo,required:true});
 const reportHost=el('section',{class:'panel'},empty('جارٍ تحميل التقرير…'));const feedback=el('div');let reportTicket=0;
 const fromDate=(period)=>{const t=today();const d=new Date(t+'T00:00:00Z');if(period==='week')d.setUTCDate(d.getUTCDate()-6);if(period==='month')d.setUTCDate(1);if(period==='year')d.setUTCMonth(0,1);reportFrom=dayString(d);reportTo=t;from.value=reportFrom;to.value=reportTo;load();};
 const basis=el('select',{value:reportBasis},el('option',{value:'created',selected:reportBasis==='created'},'حسب يوم إنشاء الطلب'),el('option',{value:'completed',selected:reportBasis==='completed'},'حسب يوم الإكمال'));
 const form=el('form',{},el('div',{class:'toolbar'},field('من',from),field('إلى',to),reportMode==='orders'?field('احتساب التاريخ',basis):null,el('button',{type:'submit',class:'btn primary'},'عرض التقرير')));
 form.addEventListener('submit',e=>{e.preventDefault();load();});
 async function load(){const ticket=++reportTicket;reportFrom=from.value;reportTo=to.value;reportBasis=basis.value||'created';replace(feedback);if(!from.value||!to.value||from.value>to.value){replace(feedback,note('اختر فترة صحيحة.','error'));return;}replace(reportHost,empty('جارٍ تحميل التقرير…'));
 try{
 const r=await rpc(client,reportMode==='orders'?'hala_regional_admin_order_report_v1':'hala_regional_admin_driver_counts_v1',reportMode==='orders'?{p_from:reportFrom,p_to:reportTo,p_date_basis:reportBasis,p_store_id:null}:{p_from:reportFrom,p_to:reportTo,p_driver_id:null});
 if(!valid()||ticket!==reportTicket)return;
 if(reportMode==='orders'){let t=r.totals||{};replace(reportHost,el('div',{class:'cards'},metric('جميع الطلبات',number(t.order_count)),metric('المكتملة',number(t.completed_count)),metric('الملغاة',number(t.cancelled_count)),metric('إجمالي المكتمل',money(t.completed_total))),
 note('التقارير الإقليمية للطلبات المسجلة بعد بدء حفظ منطقة الطلب: '+dateTime(r.capture_started_at)),
 el('h3',{},'حسب المتجر'),(r.by_store||[]).length?table(['المتجر','الطلبات','المكتملة','الملغاة','إجمالي المكتمل'],r.by_store.map(s=>[s.store_name,number(s.order_count),number(s.completed_count),number(s.cancelled_count),money(s.completed_total)])):empty('لا توجد بيانات للفترة.'),
 el('h3',{},'حسب اليوم'),(r.by_day||[]).length?table(['التاريخ','الطلبات','المكتملة','الإجمالي'],r.by_day.map(s=>[s.day,number(s.order_count),number(s.completed_count),money(s.completed_total)])):empty('لا توجد بيانات.'));
 }else{replace(reportHost,el('div',{class:'cards'},metric('طلبات التوصيل المكتملة',number(r.completed_count))),el('h3',{},'سائقو هلا طلب V2'),(r.by_driver||[]).length?table(['السائق','المكتملة'],r.by_driver.map(s=>[s.driver_name??'سائق',number(s.completed_count)])):empty('لا توجد بيانات للفترة.'),el('h3',{},'حسب اليوم'),(r.by_day||[]).length?table(['التاريخ','المكتملة'],r.by_day.map(s=>[s.work_day,number(s.completed_count)])):empty('لا توجد بيانات.'));}
 }catch(e){if(valid()&&ticket===reportTicket)replace(reportHost,note(message(e),'error'));}
 }
 replace(host,sectionHead('التقارير','الطلبات والتوصيلات المكتملة ضمن المنطقة.'),el('div',{class:'tabs'},btn('تقارير الطلبات',()=>{reportMode='orders';showPage('reports');},reportMode==='orders'?'active':''),btn('سائقو هلا طلب',()=>{reportMode='drivers';showPage('reports');},reportMode==='drivers'?'active':'')),el('section',{class:'panel'},el('div',{class:'tabs'},...['today','week','month','year'].map((x,i)=>btn(['اليوم','آخر 7 أيام','هذا الشهر','هذه السنة'][i],()=>fromDate(x),'sm'))),form,feedback),reportHost);
 await load();
}
client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT')setTimeout(()=>login(),0);else if(event==='TOKEN_REFRESHED')setTimeout(()=>verify(false),0);});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&context)verify(false);});
setInterval(()=>{if(context)verify(false);},60000);
verify(true);
