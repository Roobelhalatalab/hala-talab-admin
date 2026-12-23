export const ZONES={bakhdida:'7cf1b476-0807-48ff-ba79-13471354ec76',bartella:'e7dbd72a-3add-4d90-9132-cef39ff77fa4'};
export const PERMS={orders:'الطلبات',stores:'المتاجر',drivers:'السائقون',approvals:'الموافقات',reports:'التقارير',support:'الدعم',marketing:'التسويق والمسابقات',customer_notifications:'إشعارات العملاء'};
export const IMPLEMENTED=['orders','stores','drivers','approvals','reports'];
export const $=s=>document.querySelector(s);
export function el(tag,attrs={},...children){
 const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs||{})){
  if(v===null||v===undefined||v===false)continue;
  if(k==='class')n.className=v;
  else if(k.startsWith('on')&&typeof v==='function')n.addEventListener(k.slice(2).toLowerCase(),v);
  else if(['value','checked','disabled','selected','multiple'].includes(k))n[k]=v;
  else n.setAttribute(k,String(v));
 }
 const append=c=>{if(c===null||c===undefined||c===false)return;if(Array.isArray(c))c.forEach(append);else n.append(c instanceof Node?c:document.createTextNode(String(c)));};
 children.forEach(append);return n;
}
export function replace(n,...c){n.replaceChildren(...c.flat().filter(x=>x!==null&&x!==undefined&&x!==false));return n;}
export const number=n=>Number(n??0).toLocaleString('ar-IQ');
export const money=n=>`${Number(n??0).toLocaleString('ar-IQ',{maximumFractionDigits:2})} د.ع`;
export const dateTime=t=>t&&!Number.isNaN(new Date(t).getTime())?new Date(t).toLocaleString('ar-IQ',{timeZone:'Asia/Baghdad',dateStyle:'short',timeStyle:'short'}):'—';
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Baghdad',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function dayString(d){return d.toISOString().slice(0,10);}
export const tag=(s,kind='')=>el('span',{class:'tag '+kind},s);
export const btn=(s,fn,kind='',attrs={})=>el('button',{type:'button',class:'btn '+kind,onClick:fn,...attrs},s);
export const note=(s,kind='')=>el('div',{class:'notice '+kind,role:kind==='error'?'alert':'status'},s);
export const empty=s=>el('div',{class:'empty'},s);
export const field=(label,control)=>el('label',{class:'field'},label,control);
export const pair=(label,value)=>el('div',{},el('small',{},label),el('strong',{},value??'—'));
export const profile=(subtitle)=>el('div',{class:'brand'},el('div',{class:'brandmark'},'هـ'),el('div',{},el('strong',{},'هلا طلب'),el('small',{},subtitle)));
export const metric=(label,value)=>el('article',{class:'metric'},el('small',{},label),el('strong',{},value));
export const statusLabel=s=>({pending:'جديد / قيد المراجعة',accepted:'مقبول',preparing:'قيد التحضير',ready:'جاهز',assigned:'تم تعيين سائق',picked_up:'قيد التوصيل',delivered:'مكتمل',cancelled:'ملغى',rejected:'مرفوض',approved:'معتمد',active:'نشط',paused:'موقوف مؤقتاً',suspended:'موقوف',blocked:'محظور',archived:'مؤرشف',monitor:'قيد المتابعة'})[s]??s??'—';
export function statusTag(s){return tag(statusLabel(s),['approved','active','delivered'].includes(s)?'good':['rejected','blocked','cancelled','suspended','archived','paused'].includes(s)?'bad':'wait');}
const errors={
 REGIONAL_SCOPE_DENIED:'ما عندك صلاحية لهذا الإجراء أو المنطقة.',PRIMARY_ADMIN_REQUIRED:'هذه الصفحة للإدارة الرئيسية فقط.',
 REGIONAL_APPROVAL_NOT_AVAILABLE:'الطلب غير متاح أو تغيرت حالته. حدّث القائمة.',
 REGISTRATION_APPROVAL_LOCKED:'نظام الموافقات بعده مقفول لحين الاختبار.',
 REGIONAL_ACTIVATION_LOCKED:'تفعيل مدير المنطقة مقفول حالياً.',
 DEDICATED_REGIONAL_IDENTITY_REQUIRED:'استخدم حساب Auth مستقل غير مرتبط بعميل أو شريك أو مدير رئيسي.',
 REGIONAL_MEMBERSHIP_REVISION_CHANGED:'الصلاحيات تغيّرت من جلسة أخرى؛ حدّث الصفحة.',
 REGIONAL_DRIVER_STORE_NOT_AVAILABLE:'أحد المتاجر غير متاح أو خارج منطقة السائق.',
 STORE_LOCATION_ZONE_MISMATCH:'موقع المتجر لا يطابق المنطقة المختارة؛ يحتاج مراجعة الإدارة الرئيسية.',
 STORE_LOCATION_CONFIRMATION_REQUIRED:'أكد الموقع والعنوان قبل القبول.',
 STORE_LOCATION_MANUAL_REVIEW_REQUIRED:'الموقع غير مكتمل؛ يحتاج مراجعة يدوية.',
 STORE_EXISTING_COVERAGE_MANUAL_REVIEW_REQUIRED:'هذا المتجر لديه تغطية سابقة؛ يحتاج مراجعة الإدارة الرئيسية.',
 STORE_ALWAYS_OPEN:'المتجر مضبوط على الدوام المستمر؛ تواصل مع الإدارة الرئيسية.',
 STORE_UNFINISHED_ORDERS_EXIST:'أغلق المتجر أولاً وانتظر انتهاء الطلبات الجارية.',
 DRIVER_UNFINISHED_ORDERS_EXIST:'لا يمكن تعليق السائق قبل إكمال طلباته الجارية.',
 DRIVER_PRIMARY_SUSPENSION_CANNOT_BE_REOPENED:'إيقاف صادر من الإدارة الرئيسية؛ تواصل مع المسؤول.',
 STORE_PRIMARY_PAUSE_CANNOT_BE_REOPENED:'إيقاف صادر من الإدارة الرئيسية؛ تواصل مع المسؤول.',
 STORE_STATUS_CHANGED:'حالة المتجر تغيّرت؛ حدّث القائمة.',REGIONAL_REPORT_INVALID_RANGE:'اختر فترة صحيحة (بحد أقصى 366 يوماً).',
 V2_NOT_ENABLED:'نظام سواق هلا طلب غير مفعل حالياً.',REGIONAL_INVALID_PAGE:'تعذر الانتقال للصفحة المطلوبة.'
};
export function message(e){let s=String(e?.message??e??'');for(const [code,label] of Object.entries(errors))if(s.includes(code))return label;if(e?.code==='55P03'||s.includes('could not obtain lock'))return 'الطلبات قيد المعالجة الآن؛ أعد المحاولة بعد قليل.';return 'تعذر إكمال العملية. حدّث الصفحة وحاول مجدداً.';}
export async function rpc(client,name,args={}){const {data,error}=await client.rpc(name,args);if(error)throw error;return data;}
export async function getVerifiedContext(client){
 const first=await client.auth.getSession();if(first.error)throw first.error;const session=first.data?.session;if(!session?.access_token)return null;
 const userRes=await client.auth.getUser();if(userRes.error||userRes.data?.user?.id!==session.user.id)throw userRes.error??Error('SESSION_CHANGED');
 const context=await rpc(client,'hala_regional_admin_context_v1');
 const last=await client.auth.getSession();if(last.error||last.data?.session?.user?.id!==session.user.id||last.data?.session?.access_token!==session.access_token)throw Error('SESSION_CHANGED');
 return {context,user:userRes.data.user};
}
export function dialog(title){
 const d=el('dialog',{class:'modal'});const body=el('div',{class:'modal-body'});d.append(el('div',{class:'modal-head'},el('h3',{},title),btn('إغلاق',()=>d.close(),'sm')),body);d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();return {dialog:d,body};
}
export function closeDialogs(){document.querySelectorAll('dialog.modal').forEach(d=>{try{d.close();}catch{}d.remove();});}
export function safeAction(button,task,onError){if(button.disabled)return;button.disabled=true;Promise.resolve().then(task).catch(e=>onError(message(e))).finally(()=>{button.disabled=false;});}
export function listPager(total,offset,limit,onChange){
 return el('div',{class:'pagination'},el('span',{class:'muted'},total? `${number(offset+1)}–${number(Math.min(offset+limit,total))} من ${number(total)}`:'0'),
  el('div',{class:'actions'},btn('السابق',()=>onChange(Math.max(0,offset-limit)),'sm',{disabled:offset<=0}),btn('التالي',()=>onChange(offset+limit),'sm',{disabled:offset+limit>=total})));
}
export function table(headers,rows){
 return el('div',{class:'tablewrap'},el('table',{},el('thead',{},el('tr',{},headers.map(s=>el('th',{},s)))),el('tbody',{},rows.map(row=>el('tr',{},row.map(c=>el('td',{},c??'—')))))));
}
export function sectionHead(title,desc,actions=null){return el('div',{class:'section-head'},el('div',{},el('h2',{},title),desc?el('p',{},desc):null),actions);}
export async function storeChoices(client,primary,zone){
 if(primary){
  const rows=[];for(let i=0;i<2000;i+=100){const res=await client.from('stores').select('id,name,zone_id,approval_status,is_active').eq('zone_id',zone).eq('is_active',true).eq('approval_status','approved').order('name').range(i,i+99);if(res.error)throw res.error;rows.push(...(res.data||[]));if((res.data||[]).length<100)return rows;}return rows;
 }
 const rows=[];for(let i=0;i<2000;i+=100){let p=await rpc(client,'hala_regional_admin_list_stores_v1',{p_limit:100,p_offset:i});rows.push(...(p.items||[]).filter(x=>x.zone_id===zone&&x.review_status==='approved'&&x.lifecycle_status==='active'&&x.is_active===true));if(i+100>=Number(p.total)||!(p.items||[]).length)return rows;}return rows;
}
export async function openRegistration(client,row,primary,onSaved){
 const modal=dialog(row.partner_role==='business'?'مراجعة طلب متجر':'مراجعة طلب سائق');const body=modal.body;
 body.append(empty('جارٍ تحميل بيانات الطلب…'));
 try{
  const d=await rpc(client,'hala_admin_get_region_registration_v1',{p_user_id:row.user_id});
  if(!modal.dialog.open)return;
  const info=el('div',{class:'kv'},pair('الاسم',d.full_name),pair('الهاتف',d.phone),pair('المنطقة المطلوبة',d.requested_zone_name),pair('التاريخ',dateTime(d.created_at)));
  const feedback=el('div');const notes=el('textarea',{rows:2,maxlength:500,placeholder:'ملاحظات المراجعة / سبب الرفض'});let store=d.store;
  const form=el('div',{class:'panel'},field('ملاحظات إدارية',notes));const approve=btn('قبول الطلب',()=>{},'primary'),reject=btn('رفض الطلب',()=>{},'danger');
  let args=()=>({p_notes:notes.value.trim()});let complete=true;
  if(d.partner_role==='business'){
   if(!store){complete=false;form.prepend(note('لم يكمل الشريك بيانات المتجر بعد.'));}
   else{
    info.append(pair('المتجر',store.name),pair('عنوان المتجر',store.address_text),pair('التصنيف',store.category_name??store.business_type),pair('المنطقة من الموقع',store.detected_zone_name??'غير محدد'),pair('الإحداثيات',store.latitude!=null&&store.longitude!=null?`${store.latitude}, ${store.longitude}`:'غير متوفرة'));
    let confirm=el('input',{type:'checkbox'});form.prepend(el('label',{class:'check'},confirm,'تأكدت من عنوان المتجر ومنطقته الأصلية'));
    if(store.detected_zone_id&&store.detected_zone_id!==d.requested_zone_id)form.prepend(note('الموقع لا يطابق المنطقة المطلوبة؛ راجع الإدارة الرئيسية.','error'));
    args=()=>({p_store_id:store.id,p_confirm_location:confirm.checked,p_notes:notes.value.trim()});
   }
  }else{
   const type=el('select',{},el('option',{value:'hala'},'سائق هلا طلب'),el('option',{value:'store'},'سائق متجر'));
   let stores=[];let fetchError=null;try{stores=await storeChoices(client,primary,d.requested_zone_id);}catch(e){fetchError=e;}
   const choose=el('div');const areaChecks={bakhdida:el('input',{type:'checkbox',checked:d.requested_zone_id===ZONES.bakhdida}),karamlesh:el('input',{type:'checkbox'}),bartella:el('input',{type:'checkbox',checked:d.requested_zone_id===ZONES.bartella})};
   const areas=el('div',{class:'form-grid'},...Object.entries(areaChecks).map(([k,v])=>el('label',{class:'check'},v,({bakhdida:'بخديدا',karamlesh:'كرمليس',bartella:'برطلة'})[k])));
   function drawStores(){choose.replaceChildren();if(fetchError){choose.append(note('تعذر تحميل متاجر المنطقة.','error'));return;}
    if(type.value==='store'){const select=el('select',{id:'driver-private-store'},el('option',{value:''},'اختر المتجر'),...stores.map(s=>el('option',{value:s.id},s.name??'متجر')));choose.append(field('المتجر المرتبط',select));areas.hidden=true;}
    else{areas.hidden=false;choose.append(el('strong',{},'ربط المتاجر (اختياري)'),stores.length?el('div',{class:'checklist'},stores.map(s=>el('label',{class:'check'},el('input',{type:'checkbox',value:s.id,class:'driver-store-link'}),s.name??'متجر'))):empty('لا توجد متاجر معتمدة في المنطقة.'));}
   }
   type.addEventListener('change',drawStores);drawStores();
   form.prepend(field('نوع السائق',type),areas,choose);
   if((d.driver_document_statuses||[]).length)info.append(pair('معاملات المستندات',d.driver_document_statuses.map(x=>`${x.document_type}: ${statusLabel(x.review_status)}`).join('، ')));
   args=()=>({p_driver_id:d.user_id,p_kind:type.value,p_store_ids:type.value==='store'?[choose.querySelector('select')?.value].filter(Boolean):[...choose.querySelectorAll('input:checked')].map(x=>x.value),p_bakhdeeda:areaChecks.bakhdida.checked,p_karamlesh:areaChecks.karamlesh.checked,p_bartella:areaChecks.bartella.checked,p_notes:notes.value.trim()});
  }
  if(!modal.dialog.open)return;
  approve.disabled=!complete;reject.disabled=!complete&&d.partner_role==='business';
  const perform=decision=>{const button=decision==='approve'?approve:reject;if(button.disabled)return;
   const payload=args();if(decision==='reject'&&notes.value.trim().length<3){replace(feedback,note('اكتب سبب الرفض.','error'));return;}
   if(decision==='approve'&&d.partner_role==='business'&&!payload.p_confirm_location){replace(feedback,note('أكد موقع المتجر أولاً.','error'));return;}
   if(decision==='approve'&&d.partner_role==='driver'&&payload.p_kind==='store'&&payload.p_store_ids.length!==1){replace(feedback,note('اختر متجر السائق أولاً.','error'));return;}
   if(!window.confirm(decision==='approve'?'تأكيد قبول هذا الطلب؟':'تأكيد رفض الطلب؟'))return;
   approve.disabled=true;reject.disabled=true;
   rpc(client,d.partner_role==='business'?'hala_admin_decide_region_store_v1':'hala_admin_decide_region_driver_v1',{...payload,p_decision:decision}).then(()=>{if(modal.dialog.open)modal.dialog.close();onSaved();}).catch(e=>{if(modal.dialog.open){replace(feedback,note(message(e),'error'));approve.disabled=!complete;reject.disabled=!complete&&d.partner_role==='business';}});
  };
  approve.onclick=()=>perform('approve');reject.onclick=()=>perform('reject');
  replace(body,info,form,el('div',{class:'actions'},approve,reject),feedback);
 }catch(e){if(modal.dialog.open)replace(body,note(message(e),'error'));}
}
export async function renderRegistrationQueue(client,host,primary,offset=0,isCurrent=()=>true){
 const p=await rpc(client,primary?'hala_primary_admin_list_registration_requests_v1':'hala_regional_admin_list_registration_requests_v1',{p_limit:50,p_offset:offset});
 if(!isCurrent())return;const items=p.items||[];
 const reload=o=>renderRegistrationQueue(client,host,primary,o,isCurrent).catch(e=>{if(isCurrent())replace(host,note(message(e),'error'));});
 replace(host,sectionHead('طلبات الانضمام','طلبات المتاجر والسائقين حسب المنطقة.',btn('تحديث',()=>reload(offset),'sm')),
 el('section',{class:'panel'},items.length?el('div',{class:'list'},items.map(r=>el('article',{class:'entry'},el('div',{class:'details'},el('div',{class:'entry-title'},r.store_name??r.full_name??'طلب انضمام'),el('div',{class:'meta'},tag(r.requested_zone_name??'—'),tag(r.partner_role==='driver'?'سائق':'متجر'),r.setup_complete?tag('مكتمل','good'):tag('بيانات ناقصة','wait')),el('small',{},dateTime(r.created_at))),btn('مراجعة',()=>openRegistration(client,r,primary,()=>{if(isCurrent())reload(0);}),'primary sm')))):empty('لا توجد طلبات انضمام جديدة.'),listPager(Number(p.total||0),offset,50,reload)));
}
