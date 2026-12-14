// R27 / 6A: read-only reports, no feature activation or legacy writes.
const ZONES = [
  ['all','جميع المناطق'],
  ['7cf1b476-0807-48ff-ba79-13471354ec76','بخديدا'],
  ['e7dbd72a-3add-4d90-9132-cef39ff77fa4','برطلة'],
  ['unassigned','غير محدد']
];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => v == null ? 'غير متاح' : Number(v).toLocaleString('ar-IQ');
const money = v => v == null ? 'غير متاح' : `${num(v)} د.ع`;
const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Baghdad',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function typeLabel(v) {return v==='store'?'سائق متجر':v==='hala'?'سائق هلا طلب':v||'غير محدد';}
function zoneLabel(v) {return ZONES.find(([id])=>id===v)?.[1]||'غير محدد';}
function table(head,rows) {return `<div class="table-wrap"><table class="data-table"><thead><tr>${head.map(v=>`<th>${esc(v)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${head.length}">لا توجد نتائج لهذه الفترة</td></tr>`}</tbody></table></div>`;}
function metric(label,value){return `<div class="dv2-metric"><small>${esc(label)}</small><strong>${esc(value)}</strong></div>`;}
export async function openDriverReports({root,supabase,isCurrent,onBack,initialDriverId}) {
  let rows=[],selected=null,generation=0,offset=0,more=false,rosterGen=0;
  const state={zone:'all',period:'month',anchor:today(),query:''};
  root.innerHTML=`<section class="dashboard-hero"><div><span class="pill">إدارة السائقين • التقارير</span><h2>تقارير السائقين</h2><p>متابعة أعداد التوصيلات لكل سائق، بما فيها الأرقام المؤرشفة.</p></div><button class="secondary-btn" id="dv2Back">رجوع إلى إدارة السائقين</button></section>
  <section class="panel dv2-controls"><div class="dv2-zones" role="group" aria-label="المنطقة الإدارية">${ZONES.map(([v,l])=>`<button type="button" class="secondary-btn" data-dv2-zone="${v}" aria-pressed="${v==='all'}">${l}</button>`).join('')}</div>
  <div class="dv2-fields"><label>بحث في القائمة<input id="dv2Query" type="search" placeholder="اسم السائق أو المتجر"></label><label>الفترة<select id="dv2Period"><option value="day">اليوم / يوم محدد</option><option value="week">الأسبوع</option><option value="month" selected>الشهر</option><option value="year">السنة</option></select></label><label>تاريخ الفترة (توقيت العراق)<input type="date" id="dv2Date" value="${state.anchor}" min="1900-01-01" max="9998-12-31"></label><label>الشهر<select id="dv2Month">${Array.from({length:12},(_,i)=>`<option value="${String(i+1).padStart(2,'0')}" ${i+1===Number(state.anchor.slice(5,7))?'selected':''}>${i+1}</option>`).join('')}</select></label><label>السنة<input type="number" id="dv2Year" min="1900" max="9998" value="${state.anchor.slice(0,4)}"></label><button type="button" class="secondary-btn" id="dv2Now">الفترة الحالية</button></div></section>
  <div class="dv2-layout"><section class="panel dv2-list"><h3>السائقون</h3><div id="dv2Roster" aria-live="polite">جارٍ التحميل…</div><button type="button" id="dv2More" class="secondary-btn" hidden>تحميل المزيد</button></section><section class="panel dv2-detail" id="dv2Report" aria-live="polite"><h3>اختر سائقاً لعرض التقرير</h3></section></div>`;
  const $=id=>root.querySelector('#'+id);
  const live=()=>isCurrent() && !!$('dv2Roster');
  async function rpc(name,args){const {data,error}=await supabase.rpc(name,args);if(error)throw Error(error.message||'تعذر قراءة البيانات');return data;}
  function drawList(){
    const q=state.query.trim().toLowerCase();
    const shown=rows.filter(r=>(state.zone==='all'||(state.zone==='unassigned'?!ZONES.slice(1,3).some(([id])=>id===r.current_base_zone_id):r.current_base_zone_id===state.zone))&&(!q||`${r.driver_name||''} ${r.private_store_name||''}`.toLowerCase().includes(q)));
    $('dv2Roster').innerHTML=shown.length?shown.map(r=>`<button type="button" class="dv2-driver" data-driver="${esc(r.driver_id)}" aria-pressed="${selected?.driver_id===r.driver_id}"><strong>${esc(r.driver_name||'سائق بدون اسم')}</strong><span>${esc(typeLabel(r.driver_type))} • ${esc(zoneLabel(r.current_base_zone_id))}</span><small>${esc(r.private_store_name||'—')} · ${r.is_active===true?'نطاق عمل مفعّل':r.is_active===false?'نطاق عمل غير مفعّل':'النطاق غير محدد'}</small></button>`).join(''):'<p>لا توجد نتائج في القائمة المحمّلة.</p>';
    $('dv2More').hidden=!more;
    root.querySelectorAll('[data-driver]').forEach(b=>b.onclick=()=>{selected=rows.find(r=>r.driver_id===b.dataset.driver);drawList();loadReport();});
  }
  async function loadRoster(append=false){
    const ticket=++rosterGen;
    if(!append){rows=[];offset=0;selected=null;generation++;$('dv2Report').innerHTML='<h3>اختر سائقاً لعرض التقرير</h3>';}
    $('dv2Roster').textContent='جارٍ تحميل السائقين…';$('dv2More').disabled=true;
    try{
      const zone=ZONES.slice(1,3).some(([id])=>id===state.zone)?state.zone:null;
      const data=await rpc('ht_driver_v2_admin_report_roster',{p_base_zone_id:zone,p_limit:50,p_offset:offset});
      if(!live()||ticket!==rosterGen)return;
      if(!Array.isArray(data))throw Error('صيغة قائمة غير متوقعة');
      rows.push(...data);offset+=data.length;more=data.length===50;if(initialDriverId){const found=rows.find(x=>x.driver_id===initialDriverId);if(found){selected=found;initialDriverId=null;loadReport();}}drawList();
    }catch(e){if(live()&&ticket===rosterGen){$('dv2Roster').innerHTML=`<p class="dv2-error">تعذر تحميل السائقين: ${esc(e.message)}</p><button class="secondary-btn" id="dv2Retry">إعادة المحاولة</button>`;$('dv2Retry').onclick=()=>loadRoster(append);}}
    finally{if(live()&&ticket===rosterGen)$('dv2More').disabled=false;}
  }
  async function loadReport(){
    if(!selected)return;const ticket=++generation,driver=selected,period=state.period,anchor=state.anchor;
    if(!anchor||!/^\d{4}-\d{2}-\d{2}$/.test(anchor)){$('dv2Report').textContent='اختر تاريخاً صالحاً.';return;}
    $('dv2Report').textContent='جارٍ تحميل التقرير…';
    try{
      const r=await rpc('ht_driver_v2_admin_driver_report',{p_driver_id:driver.driver_id,p_period:period,p_anchor:anchor});
      if(!live()||ticket!==generation)return;
      if(!r||typeof r!=='object')throw Error('صيغة تقرير غير متوقعة');
      const countOk=r.archive_integrity_ok===true;
      const metrics=[metric('عدد الطلبات الموصلة',countOk?num(r.completed_orders):'يحتاج مراجعة'),metric('من النظام السابق',countOk?num(r.legacy_completed_orders):'يحتاج مراجعة'),metric('من نظام هلا طلب الجديد',num(r.v2_completed_orders)),metric('أجور هلا طلب المستحقة',money(r.v2_gross_delivery_fees_iqd)),metric('صافي المدفوع نقداً',money(r.v2_fee_net_cash_paid_iqd)),metric('المقاصة المسجلة',money(r.v2_fee_offsets_iqd)),metric('المتبقي لأجور هلا طلب',money(r.v2_fee_outstanding_iqd)),metric('زيادة الدفع',money(r.v2_fee_overpaid_iqd))].join('');
      const daily=(r.days||[]).map(d=>[d.day,d.archive_integrity_ok===true?num(d.completed_orders):'يحتاج مراجعة',money(d.v2_gross_delivery_fees_iqd)]);
      const monthly=(r.months||[]).map(d=>[String(d.month).slice(0,7),num(d.completed_orders),money(d.v2_gross_delivery_fees_iqd)]);
      const geo=(r.v2_by_geography||[]).map(g=>[g.area_name||'غير محدد',g.store_name||'غير محدد',g.base_zone_name||'غير محدد',g.store_zone_name||'غير محدد',num(g.completed_orders),money(g.gross_delivery_fees_iqd)]);
      $('dv2Report').innerHTML=`<h3>${esc(driver.driver_name||'سائق بدون اسم')}</h3><p>من ${esc(r.start_day)} إلى ما قبل ${esc(r.end_day_exclusive)} • توقيت العراق</p>${countOk?'':'<p class="dv2-error">لم ينجح فحص سلامة إجمالي الأرشيف؛ لا نعتمد العدد الكلي.</p>'}<div class="dv2-metrics">${metrics}</div><p class="dv2-note">أجور النظام السابق غير موثقة كمستحقات للسائق؛ الأرقام المالية أعلاه تخص هلا طلب V2 فقط، ولا تعني أن أجر السائق الخاص صفر. التفاصيل الجغرافية القديمة غير متاحة بالكامل.</p><p>طلبات تحتاج مراجعة مالية: ${esc(num(r.v2_unreviewed_orders))} · صافي دفعات أجور مسجلة خلال الفترة: ${esc(money(r.posting_period_net_fee_cash_iqd))}</p><h4>${period==='year'?'الأشهر 1–12':'التفصيل اليومي'}</h4>${table([period==='year'?'الشهر':'اليوم','الموصلة','أجور V2'],period==='year'?monthly:daily)}<h4>وجهات التوصيل والمتاجر (V2)</h4>${table(['الوجهة','المتجر','منطقة السائق','منطقة المتجر','الموصلة','الأجور'],geo)}`;
    }catch(e){if(live()&&ticket===generation){$('dv2Report').innerHTML=`<p class="dv2-error">تعذر قراءة التقرير: ${esc(e.message)}</p><button type="button" id="dv2ReportRetry" class="secondary-btn">إعادة المحاولة</button>`;$('dv2ReportRetry').onclick=loadReport;}}
  }
  function syncDate(anchor){state.anchor=anchor;$('dv2Date').value=anchor;$('dv2Month').value=anchor.slice(5,7);$('dv2Year').value=anchor.slice(0,4);loadReport();}
  $('dv2Back').onclick=onBack;
  root.querySelectorAll('[data-dv2-zone]').forEach(b=>b.onclick=()=>{state.zone=b.dataset.dv2Zone;root.querySelectorAll('[data-dv2-zone]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));loadRoster();});
  $('dv2Query').oninput=e=>{state.query=e.target.value;drawList();};
  $('dv2Period').onchange=e=>{state.period=e.target.value;loadReport();};
  $('dv2Date').onchange=e=>{if(e.target.value)syncDate(e.target.value);};
  function changeMonthYear(){const year=Number($('dv2Year').value);if(!Number.isInteger(year)||year<1900||year>9998)return;const month=$('dv2Month').value;syncDate(`${year}-${month}-01`);}
  $('dv2Month').onchange=()=>{$('dv2Period').value='month';state.period='month';changeMonthYear();};
  $('dv2Year').onchange=()=>{if(state.period==='day'||state.period==='week'){$('dv2Period').value='month';state.period='month';}changeMonthYear();};
  $('dv2Now').onclick=()=>syncDate(today());$('dv2More').onclick=()=>loadRoster(true);
  await loadRoster();
}
