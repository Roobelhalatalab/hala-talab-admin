import { supabase as client } from './supabase.js';
import { ZONES,PERMS,IMPLEMENTED,el,replace,number,dateTime,tag,btn,note,empty,field,pair,profile,metric,message,rpc,getVerifiedContext,dialog,closeDialogs,sectionHead,renderRegistrationQueue } from './regional-shared.js';
const root=document.getElementById('regional-app');
let ctx=null,owner=null,host=null,tab='members',generation=0,checking=false;
const valid=()=>!!ctx&&ctx.role==='primary_admin';
function invalid(text){generation++;closeDialogs();ctx=null;owner=null;host=null;root.className='center-screen';replace(root,el('section',{class:'blocked-card'},profile('الإدارة الرئيسية'),el('h2',{},'إدارة المناطق'),note(text,'error'),el('a',{href:'./index.html',class:'btn primary'},'العودة للإدارة الرئيسية'),btn('إعادة التحقق',verify)));}
async function verify(){
 if(checking)return;checking=true;
 try{const r=await getVerifiedContext(client);if(!r||r.context?.role!=='primary_admin'){invalid('هذه الصفحة مخصصة لحساب الإدارة الرئيسية. سجّل الدخول من الرابط الرئيسي أولاً.');return;}
 const changed=!ctx||owner?.id!==r.user.id||ctx.activation_enabled!==r.context.activation_enabled;
 ctx=r.context;owner=r.user;if(changed||!host)shell();
 }catch{invalid('تعذر التحقق من صلاحية الإدارة الرئيسية.');}finally{checking=false;}
}
function shell(){root.className='';const mainLink=el('a',{href:'./index.html',class:'btn'},'العودة للإدارة الرئيسية');const tabs=el('div',{class:'tabs'},btn('مدراء المناطق',()=>show('members'),'active'),btn('طلبات الانضمام',()=>show('approvals')));tabs.children[0].dataset.tab='members';tabs.children[1].dataset.tab='approvals';
 host=el('div',{class:'content owner-content'});
 replace(root,el('header',{class:'topbar'},profile('الإدارة الرئيسية'),mainLink),el('main',{class:'content owner-content'},sectionHead('إدارة المناطق','إدارة الصلاحيات وطلبات الانضمام للمنطقتين.'),el('section',{class:'panel'},el('div',{class:'section-head'},el('div',{},el('h3',{},'رابط إدارة برطلة'),el('p',{class:'muted'},'حساب مستقل عن الإدارة الرئيسية.')),tag(ctx.activation_enabled?'التفعيل متاح':'التفعيل مقفول',ctx.activation_enabled?'good':'wait')),el('div',{class:'link-box'},new URL('./bartella.html',location.href).href),el('div',{class:'actions'},el('a',{class:'btn',href:'./bartella.html',target:'_blank',rel:'noopener'},'فتح رابط الإدارة'),btn('نسخ الرابط',async()=>{let url=new URL('./bartella.html',location.href).href;try{await navigator.clipboard.writeText(url);}catch{window.prompt('انسخ رابط إدارة برطلة',url);}},'sm'))),tabs),host);
 show(tab);}
function show(next){if(!valid()||!host)return;tab=next;const g=++generation;const current=host;const isCurrent=()=>generation===g&&current===host&&valid();document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));replace(host,empty('جارٍ التحميل…'));
 const job=tab==='members'?members(isCurrent):renderRegistrationQueue(client,current,true,0,isCurrent);
 job.catch(e=>{if(isCurrent())replace(current,note(message(e),'error'),btn('تحديث',()=>show(tab),'sm'));});
}
async function members(isCurrent){const res=await rpc(client,'hala_regional_admin_owner_list_v1');if(!isCurrent())return;let rows=res.members||[];const active=res.activation_enabled===true;
 replace(host,sectionHead('مدراء المناطق','إضافة حساب Auth مستقل أو تعديل صلاحياته.',el('div',{class:'actions'},btn('إضافة مدير برطلة',()=>memberForm(null,active),'primary'),btn('تحديث',()=>show('members'),'sm'))),
 !active?note('يمكن حفظ العضوية غير النشطة الآن. لا يمكن تفعيل المدير حتى تفتح مرحلة الاختبار.'):null,
 el('div',{class:'cards'},metric('المدراء',number(rows.length)),metric('المفعّلون',number(rows.filter(r=>r.is_active).length))),
 el('section',{class:'panel'},rows.length?el('div',{class:'list'},rows.map(m=>el('article',{class:'entry'},el('div',{class:'details'},el('div',{class:'entry-title'},m.email??'مدير المنطقة'),el('div',{class:'meta'},tag(m.zone_name??'—'),tag(m.is_active?'مفعّل':'متوقف',m.is_active?'good':'bad'),tag(number(Object.values(m.permissions??{}).filter(Boolean).length)+' صلاحيات')),el('small',{},'آخر تحديث: ',dateTime(m.updated_at))),btn('إدارة الصلاحيات',()=>memberForm(m,active),'sm')))):empty('لا يوجد مدير منطقة مسجل حالياً.')));
}
function memberForm(member,gate){
 const m=dialog(member?'تعديل صلاحيات مدير المنطقة':'إضافة مدير برطلة');let uid=el('input',{value:member?.user_id??'',placeholder:'User UID من Authentication',dir:'ltr',required:true,disabled:!!member});
 let zone=member?.zone_id??ZONES.bartella;let active=el('input',{type:'checkbox',checked:!!member?.is_active,disabled:!gate});
 let checks=Object.fromEntries(Object.keys(PERMS).map(k=>[k,el('input',{type:'checkbox',checked:member?member.permissions?.[k]===true:IMPLEMENTED.includes(k),disabled:!IMPLEMENTED.includes(k)})]));
 const feedback=el('div');const save=el('button',{type:'submit',class:'btn primary'},'حفظ الصلاحيات');
 const form=el('form',{},!member?note('أنشئ مستخدماً مستقلاً بالبريد وكلمة المرور داخل Supabase → Authentication → Users، ثم انسخ User UID. لا تضفه إلى admin_users.'):null,field('User UID',uid),el('div',{class:'kv'},pair('المنطقة',member?.zone_name??'برطلة')),el('div',{class:'form-grid'},...Object.entries(checks).map(([k,input])=>el('label',{class:'check'},input,PERMS[k],!IMPLEMENTED.includes(k)?el('small',{},'لاحقاً'):null))),el('label',{class:'check'},active,gate?'تفعيل حساب المدير':'تفعيل الحساب غير متاح قبل الاختبار'),save,feedback);
 form.addEventListener('submit',async e=>{e.preventDefault();if(save.disabled)return;const id=uid.value.trim();if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)){replace(feedback,note('انسخ User UID صحيحاً من Supabase.','error'));return;}
 const permissions=Object.fromEntries(Object.entries(checks).map(([k,c])=>[k,IMPLEMENTED.includes(k)&&c.checked]));
 if(active.checked&&!gate){replace(feedback,note('التفعيل مقفول.','error'));return;}
 if(!confirm('تأكيد حفظ صلاحيات المدير؟'))return;save.disabled=true;
 try{await rpc(client,'hala_regional_admin_owner_set_v1',{p_user_id:id,p_zone_id:zone,p_is_active:gate&&active.checked,p_permissions:permissions,p_expected_revision:Number(member?.revision??0)});if(m.dialog.open)m.dialog.close();if(valid())show('members');}
 catch(e){if(m.dialog.open)replace(feedback,note(message(e),'error'));}finally{save.disabled=false;}
 });m.body.append(form);
}
client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')setTimeout(()=>invalid('انتهت جلسة الإدارة الرئيسية. سجّل الدخول من جديد.'),0);else if(event==='TOKEN_REFRESHED')setTimeout(verify,0);});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')verify();});setInterval(()=>{if(valid())verify();},60000);
verify();
