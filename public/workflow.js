// Same-origin API only. No permissions, identities or workflow context are trusted
// from the browser. All labels/values originating in data pass through esc().
let workflowData=null,wfLoading=false,wfSequence=0,wfBusy=false,wfPickers=null,wfOperation=null;
const WF_STATE={awaiting_approver:'در انتظار تعیین تأییدکننده',awaiting_unit:'در انتظار تأیید مدیر واحد',awaiting_fleet:'در انتظار تأیید مسئول ناوگان',awaiting_dispatch:'در انتظار تخصیص',returned:'بازگردانده‌شده برای اصلاح',rejected:'رد نهایی',cancelled:'لغوشده',scheduled:'تخصیص انجام شده',enroute:'در حال اجرا',delivered:'انجام‌شده'};
const WF_ACTION={unit_approve:'تأیید مدیر واحد',fleet_approve:'تأیید مسئول ناوگان',return:'بازگرداندن برای اصلاح',reject:'رد نهایی',dispatch_return:'بازگرداندن به مدیر ناوگان',dispatch:'تخصیص خودرو و راننده',edit:'اصلاح و ارسال از ابتدا',resubmit:'اصلاح و ارسال مجدد',cancel:'لغو درخواست'};
const WF_CAP={'workflow.create':'ثبت درخواست برای خود','workflow.create_for_others':'ثبت برای دیگران','workflow.configure_approvers':'تعیین تأییدکنندهٔ واحد','workflow.unit_approve':'تأیید اولیهٔ واحد','workflow.fleet_approve':'تأیید مدیر ناوگان','workflow.dispatch.org':'تخصیص بخش دولتی','workflow.dispatch.contractor':'تخصیص بخش پیمان‌کار','workflow.configure_sections':'تنظیم بخش‌های ناوگان'};
const WF_PACKAGE={office:'بسته‌های اداری',equipment:'تجهیزات',general:'بار عمومی',food:'مواد غذایی',other:'سایر',medicine:'بسته‌های دارویی',vaccine:'بسته‌های واکسن',lab_sample:'بسته‌های نمونه آزمایشگاهی'};
const WF_TEMP={cold:'یخچالی',ambient:'غیریخچالی'};
const WF_TEMP_REQUIRED=new Set(['medicine','vaccine','lab_sample']);
function wfNeedSummary(r){
 const p=Number(r?.passengerCount)||0,c=Number(r?.packageCount)||0,parts=[];
 if(p>0)parts.push(`${faNum(p)} نفر`);
 if(c>0)parts.push(`${faNum(c)} بسته${WF_PACKAGE[r?.packageType]?` (${WF_PACKAGE[r.packageType]})`:''}${WF_TEMP_REQUIRED.has(r?.packageType)&&WF_TEMP[r?.temperatureRequirement]?` — ${WF_TEMP[r.temperatureRequirement]}`:''}`);
 return parts.join(' · ');
}
function wfNeedSummaryRow(r){
 const summary=wfNeedSummary(r);
 return `${summary?`<p class="wf-text"><strong>نیاز جابه‌جایی:</strong> ${esc(summary)}</p>`:''}${r.needs?`<p class="wf-text">${esc(r.needs)}</p>`:''}`;
}
function wfReasonLabel(kind){return ({return:'علت بازگرداندن درخواست',reject:'علت رد درخواست',dispatch_return:'علت بازگرداندن به مدیر ناوگان',cancel:'علت لغو درخواست',settings:'دلیل تغییر تنظیمات',grant:'دلیل تغییر مجوز'})[kind]||'دلیل اقدام';}
function wfInfo(html,{tone='info',icon='i',attrs=''}={}){return `<div class="info-box info-box--${tone} full"${attrs?' '+attrs:''}><span class="info-box-icon" aria-hidden="true">${icon}</span><div class="info-box-text">${html}</div></div>`;}
function wfSummaryCard(r,{modal=false}={}){
 const state=WF_STATE[r.state]||r.state;
 const time=String(r.time??'').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
 const needs=wfNeedSummary(r);
 return `<div class="wf-summary${modal?' wf-summary--modal':''}"${modal?'':' data-tour="wf-summary"'}>
  <div class="wf-summary-head"><span class="wf-summary-id">پروندهٔ ${faNum(r.id)}</span><span class="wf-state-chip tone-${wfStateTone(r)}">${esc(state)}</span></div>
  <p class="wf-summary-route"><span>${esc(r.origin)}</span><span class="wf-summary-arrow" aria-hidden="true">←</span><span>${esc(r.destination)}</span></p>
  <dl class="wf-summary-meta"><div><dt>بهره‌بردار</dt><dd>${esc(r.beneficiary)}</dd></div><div><dt>تاریخ</dt><dd>${esc(formatRouteDate(r.date))}</dd></div><div><dt>ساعت</dt><dd dir="ltr">${esc(time)}</dd></div></dl>
  <dl class="wf-summary-meta"><div><dt>واحد</dt><dd>${esc(r.unit)}</dd></div><div><dt>ثبت‌کننده</dt><dd>${esc(r.creator)}</dd></div></dl>
  ${needs?`<p class="wf-summary-needs"><span>نیاز جابه‌جایی</span><strong>${esc(needs)}</strong></p>`:''}
  ${r.needs?`<p class="wf-summary-desc">${esc(r.needs)}</p>`:''}
 </div>`;
}
function destroyWorkflowPickers(){if(wfPickers){for(const p of Object.values(wfPickers))p?.destroy?.();wfPickers=null}}
function clearWorkflowView(){wfSequence++;workflowData=null;wfOperation=null;document.getElementById('workflowPanel')?.replaceChildren();destroyWorkflowPickers();wfPublishBell([])}
function wfSignature(d){return JSON.stringify([d.currentUserId,d.permissions,d.createUnits,d.delegateUnits,d.configUnits,d.canGrants,d.canSections,d.isSystemAdmin,d.settings])}
async function renderWorkflowPanel(force=false,append=false){
 if(!currentUser||serverWorkflowVersion!==1){clearWorkflowView();return}
 if(currentTab!=='workflow'||wfLoading||wfBusy)return;
 wfLoading=true;const userId=currentUser.id,seq=++wfSequence,root=document.getElementById('workflowPanel');
 if(!workflowData)root.textContent='در حال دریافت گردش درخواست…';
 try{
  const d=await apiRequest('workflow'+(append&&workflowData?.cursor?'?before='+workflowData.cursor:''));
  if(seq!==wfSequence||currentUser?.id!==userId)return;
  if(d.version!==1||d.currentUserId!==userId||!Array.isArray(d.items))throw Error('نسخهٔ رابط و گردش درخواست هماهنگ نیست.');
  const same=workflowData&&wfSignature(workflowData)===wfSignature(d);
  if(workflowData&&!same){closeModal();wfOperation=null;}
  if(append&&same)d.items=[...new Map([...workflowData.items,...d.items].map(r=>[r.id,r])).values()];
  workflowData=d;wfRender();wfPublishBell(d.items);
 }catch(e){if(seq!==wfSequence)return;workflowData=null;root.replaceChildren();root.textContent=e.message;if(e.status===401)lockServerView();else closeModal();showToast('error',e.message)}
 finally{wfLoading=false}
}
const WF_STAGES=['ثبت','تأیید مدیر واحد','تأیید مسئول ناوگان','تخصیص','اجرا و پایان مأموریت'];
function wfStageIndex(r){
 switch(r.state){
  case 'awaiting_approver':case 'awaiting_unit':return 1;
  case 'awaiting_fleet':return 2;
  case 'awaiting_dispatch':return 3;
  case 'scheduled':case 'enroute':case 'delivered':return 4;
  case 'returned':return 0;
  default:return -1;
 }
}
function wfHolder(r){
 const role=r?.pendingRole||'';
 const users=Array.isArray(r?.pendingUsers)?r.pendingUsers:[];
 let who=users.map(u=>(u.name||'').trim()).filter(Boolean).join('، ');
 if(!who&&r?.pendingName)who=String(r.pendingName).trim();
 return [role,who].filter(Boolean).join(' — ');
}
function wfStateTone(r){
 if(r.state==='scheduled'){
  if(r.progress==='delivered')return 'done';
  if(r.progress==='enroute')return 'move';
  if(r.progress==='cancelled')return 'danger';
  return 'move';
 }
 switch(r.state){
  case 'returned':return 'warn';
  case 'rejected':return 'danger';
  case 'cancelled':return 'muted';
  default:return 'wait';
 }
}
function wfProgressBar(r){
 const idx=wfStageIndex(r),stopped=idx<0,tone=wfStateTone(r);
 const progressLabel=r.state==='scheduled'&&r.progress?({scheduled:'زمان‌بندی‌شده',enroute:'در حال اجرا',delivered:'انجام‌شده',cancelled:'لغوشده'})[r.progress]:null;
 const stateLabel=progressLabel||WF_STATE[r.state]||r.state;
 const caption=stopped?`مسیر متوقف شد — ${stateLabel}`:`مرحلهٔ فعلی: ${WF_STAGES[idx]}${progressLabel?` (${progressLabel})`:''}`;
 const missionDone=r.state==='delivered'||(r.state==='scheduled'&&r.progress==='delivered');
 const missionCancelled=r.progress==='cancelled'||r.state==='cancelled';
 const pendingHolder=wfHolder(r);
 const pendingLine=r.pendingRole?`<p class="wf-pending"><span class="wf-pending-icon" aria-hidden="true">◉</span><span><strong>الان در کارتابل: ${esc(pendingHolder)}</strong></span></p>`:(missionDone?'<p class="wf-pending"><span class="wf-pending-icon" aria-hidden="true">✓</span><span>مأموریت انجام شد و پرونده بسته است.</span></p>':r.state==='rejected'?'<p class="wf-pending"><span class="wf-pending-icon" aria-hidden="true">!</span><span>پرونده رد نهایی شد و بسته است.</span></p>':missionCancelled?'<p class="wf-pending"><span class="wf-pending-icon" aria-hidden="true">×</span><span>پرونده لغو شد و بسته است.</span></p>':'');
 const items=WF_STAGES.map((label,i)=>{
  const cls=['wf-flow-step','wf-stage-'+(i+1)];
  if(stopped||i>idx)cls.push('is-future');
  else if(i<idx)cls.push('is-done');
  else cls.push('is-current','is-tone-'+tone);
  return `<li class="${cls.join(' ')}"${i===idx?' aria-current="step"':''}><span class="wf-flow-number" aria-hidden="true">${faNum(i+1)}</span><span class="wf-flow-label">${label}</span></li>`;
 }).join('');
   return `<div class="wf-progress${stopped?' is-stopped':''}" data-tour="wf-progress" role="group" aria-label="${esc(caption)}"><div class="wf-progress-head"><span class="wf-progress-caption"><span class="wf-progress-dot" aria-hidden="true"></span>${esc(caption)}</span><span class="wf-state-chip tone-${tone}">${esc(stateLabel)}</span></div>${pendingLine}<ol class="wf-flow-steps wf-flow-steps--compact" aria-label="مراحل گردش درخواست">${items}</ol></div>`;
}
function wfFlowIntro(items=[]){
 const counts=new Array(WF_STAGES.length).fill(0);
 for(const r of items){const i=wfStageIndex(r);if(i>=0)counts[i]++}
 const steps=WF_STAGES.map((label,i)=>`<li class="wf-flow-step wf-stage-${i+1}${counts[i]?' has-items':''}"><span class="wf-flow-number" aria-hidden="true">${faNum(i+1)}</span><span class="wf-flow-label">${label}</span>${counts[i]?`<span class="wf-flow-count" title="${faNum(counts[i])} پرونده در این مرحله">${faNum(counts[i])}</span>`:''}</li>`).join('');
   return `<section class="management-card wf-intro" data-tour="wf-intro" aria-labelledby="wfFlowTitle"><div class="wf-flow-head"><div><span class="wf-flow-eyebrow">از ثبت تا پایان مأموریت</span><h2 id="wfFlowTitle">گردش درخواست و تأییدها</h2></div><span class="wf-flow-caption">مسیر رسیدگی</span></div><ol class="wf-flow-steps" data-tour="wf-overview" aria-label="مراحل گردش درخواست">${steps}</ol><div class="wf-flow-notes" data-tour="wf-rules"><p><span class="wf-note-icon" aria-hidden="true">i</span><span>خود ثبت‌کننده و بهره‌بردار نمی‌توانند همان درخواست را تأیید کنند.</span></p><p><span class="wf-note-icon" aria-hidden="true">i</span><span>در وضعیتی که درخواست در حالتِ منتظرِ تأیید است، هنوز برای آن، خودرو یا ظرفیتی رزرو نشده است.</span></p></div><div class="wf-outcomes" data-tour="wf-outcomes" aria-label="حالت‌های پایان پرونده"><div class="wf-outcome" data-tour="wf-outcome-approve"><strong>۱ — تأیید تا پایان</strong><span>تأیید مدیر واحد، تأیید مسئول ناوگان، تخصیص خودرو و راننده، اجرا و پایان مأموریت.</span></div><div class="wf-outcome" data-tour="wf-outcome-return"><strong>۲ — بازگشت برای اصلاح</strong><span>تأییدکننده پرونده را برمی‌گرداند؛ ثبت‌کننده اصلاح می‌کند و پرونده از تأیید مدیر واحد دوباره شروع می‌شود.</span></div><div class="wf-outcome" data-tour="wf-outcome-cancel"><strong>۳ — رد یا لغو</strong><span>پرونده بسته می‌شود و مسیر ادامه پیدا نمی‌کند.</span></div></div></section>`;
}
function wfDecisionReason(r){
 if(r.state!=='returned'&&r.state!=='rejected')return '';
 const title=r.state==='rejected'?'علت رد نهایی':'علت بازگرداندن برای اصلاح';
 const tone=r.state==='rejected'?'danger':'warning';
 return `<div class="wf-decision-reason info-box info-box--${tone}" data-tour="wf-decision-reason"><span class="info-box-icon" aria-hidden="true">!</span><div class="info-box-text"><strong>${title}</strong><p>${r.decisionReason?esc(r.decisionReason):'دلیل ثبت‌شده در دسترس نیست.'}</p></div></div>`;
}
function wfRender(){
 const d=workflowData,root=document.getElementById('workflowPanel');if(!d||!currentUser){root.replaceChildren();return}
 const rows=d.items.map(r=>`<article class="management-card wf-request" data-tour="wf-request"><div class="wf-row"><h3>پروندهٔ ${faNum(r.id)} — ${esc(WF_STATE[r.state]||r.state)}</h3></div>${wfSummaryCard(r)}${wfDecisionReason(r)}${wfProgressBar(r)}${r.transportRequestId?`<p>شمارهٔ مأموریت: <strong>${faNum(r.transportRequestId)}</strong> · ${esc(({scheduled:'زمان‌بندی‌شده',enroute:'در حال اجرا',delivered:'انجام‌شده',cancelled:'لغوشده'})[r.progress]||'در انتظار اجرا')}</p>`:''}<div class="wf-actions" data-tour="wf-request-actions">${r.actions.filter(a=>Object.hasOwn(WF_ACTION,a)).map(a=>`<button class="quiet-button" onclick="wfOpenAction(${r.id},'${a}')">${esc(WF_ACTION[a])}</button>`).join('')}</div></article>`).join('');
 root.innerHTML=`${wfFlowIntro(d.items)}<div class="wf-actions" data-tour="wf-toolbar">${d.settings.enabled&&d.createUnits.length?'<button class="btn-primary" data-tour="wf-create" onclick="wfOpenRequest()">ثبت درخواست جدید</button>':''}${d.canSections?'<button class="quiet-button" data-tour="wf-sections" onclick="wfOpenSettings()">فعال‌سازی و بخش‌های ناوگان</button>':''}${d.canGrants?'<button class="quiet-button" data-tour="wf-grant-btn" onclick="wfOpenGrant()">تعریف مجوز / تأییدکننده</button>':''}<button class="quiet-button" data-tour="wf-refresh" onclick="renderWorkflowPanel(true)">تازه‌سازی</button></div>${!d.settings.enabled?`<div class="management-card wf-setup-note" data-tour="wf-setup-note"><span class="info-box-icon" aria-hidden="true">i</span><div class="wf-setup-body"><strong>گردش درخواست هنوز فعال نشده است.</strong><p>${d.canGrants?'مدیر سیستم: از دکمهٔ «تعریف مجوز / تأییدکننده» مجوزهای ثبت، تأیید مدیر واحد، تأیید مسئول ناوگان و تخصیص را تعریف کنید؛ با تکمیل این مجوزها گردش خودکار فعال می‌شود.':(d.canSections?'از دکمهٔ «فعال‌سازی و بخش‌های ناوگان» بخش‌ها را بررسی کنید و در صورت نیاز از دکمهٔ «تعریف مجوز / تأییدکننده» مجوزها را تکمیل کنید.':'برای ثبت درخواست، لطفاً به مدیر سیستم اطلاع دهید تا گردش درخواست و مجوزها را فعال کند.')}</p></div></div>`:''}${d.settings.enabled&&!d.createUnits.length?`<div class="management-card wf-setup-note" data-tour="wf-setup-note"><span class="info-box-icon" aria-hidden="true">i</span><div class="wf-setup-body"><strong>ثبت درخواست برای این حساب فعال نیست.</strong><p>${d.canGrants?'از دکمهٔ «تعریف مجوز / تأییدکننده» مجوز «ثبت درخواست برای خود» را برای واحد موردنظر تعریف کنید.':'برای ثبت درخواست، لطفاً به مدیر سیستم اطلاع دهید تا مجوز ثبت درخواست را برای شما تعریف کند.'}</p></div>`:''}${wfOperation?'<div class="management-card"><p>نتیجهٔ یک ارسال قبلی نیاز به بررسی دارد. فهرست را بررسی کنید؛ ارسال را کورکورانه تکرار نکنید.</p><button class="quiet-button" onclick="wfAcknowledgeOperation()">نتیجه را بررسی کردم</button></div>':''}<div class="wf-list" data-tour="wf-list">${rows||'<div class="management-card">پرونده‌ای در محدودهٔ مجاز شما وجود ندارد.</div>'}</div>${d.cursor?'<button class="quiet-button" onclick="renderWorkflowPanel(true,true)">پرونده‌های قدیمی‌تر</button>':''}${d.canGrants?`<div class="management-card" data-tour="wf-grants"><h3>مجوزهای گردش درخواست</h3><p>عضویت در واحد، به‌تنهایی مجوز تأیید یا مشاهدهٔ زیرواحدها نیست. تعیین نقش حساب در بخش کاربران، و تعیین مجوز گردش در این قسمت انجام می‌شود.</p>${d.grants.map(g=>`<article class="wf-grant"><p><strong>${esc(g.userName)}</strong> — ${esc(WF_CAP[g.capability]||g.capability)}<br>${esc(g.unitName)}${g.includeDescendants?' و زیرواحدهای آن':''} · ${g.active?'فعال':'غیرفعال'}</p><button class="quiet-button" onclick="wfOpenGrant(${g.id})">ویرایش مجوز</button></article>`).join('')||'<p>مجوزی تعریف نشده است.</p>'}</div>`:''}`;
}
function wfModal(title,body,submit,label='ثبت',extra=''){
 closeModal();document.getElementById('modalRoot').innerHTML=`<div class="modal-overlay"><section class="modal-box wf-dialog"><div class="modal-head"><h2 class="modal-title">${esc(title)}</h2><button class="modal-close" aria-label="بستن" onclick="closeModal()">×</button></div><form onsubmit="event.preventDefault();${submit}"><div class="modal-body form-grid">${body}</div><div class="modal-foot">${extra}<button type="button" class="btn-secondary" onclick="closeModal()">انصراف</button><button type="submit" class="btn-primary">${esc(label)}</button></div></form></section></div>`;
}
const wfOptions=(items,selected,label=x=>x.name)=>items.map(x=>`<option value="${x.id}" ${x.id===selected?'selected':''}>${esc(label(x))}</option>`).join('');
const wfDescription=()=>'<div class="form-group full" data-tour="wf-reason"><label for="wfReason">توضیحات (حداکثر ۵۰۰ نویسه)</label><textarea id="wfReason" maxlength="500" rows="3"></textarea></div>';
const wfEditReason=()=>'<div class="form-group full"><label for="wfReason">دلیل اصلاح درخواست (۵ تا ۵۰۰ نویسه)</label><small id="wfReasonHelp" style="font-size:14px;line-height:1.5;color:var(--text)">چه چیزی را تغییر دادید و چرا؟ این توضیح برای سابقهٔ تغییر است.</small><textarea id="wfReason" aria-describedby="wfReasonHelp" required minlength="5" maxlength="500" rows="3" placeholder="مثلاً زمان درخواست را بنا به نظر تأییدکننده تغییر دادم."></textarea></div>';
const wfReason=(kind='action')=>`<div class="form-group full" data-tour="wf-reason"><label for="wfReason">${wfReasonLabel(kind)} (۵ تا ۵۰۰ نویسه)</label><textarea id="wfReason" required minlength="5" maxlength="500" rows="3"></textarea></div>`;
function wfCountSelect(id,label,zeroLabel,max,unitLabel,selected){
 const options=[`<option value="0">${zeroLabel}</option>`];
 for(let i=1;i<=max;i++)options.push(`<option value="${i}" ${Number(selected)===i?'selected':''}>${faNum(i)} ${unitLabel}</option>`);
 return `<div class="form-group"><label for="${id}">${label}</label><select id="${id}" onchange="wfNeedChanged()">${options.join('')}</select></div>`;
}
function wfNeedFields(r){
 const limits=workflowData?.needLimits||{passengerMax:0,cargoMax:0};
 const pax=Number(r?.passengerCount)||0,pkg=Number(r?.packageCount)||0,type=r?.packageType||'',temp=r?.temperatureRequirement||'';
 return `<fieldset class="form-group full wf-needs-fieldset" data-tour="wf-needs"><legend>شرح نیاز جابه‌جایی</legend><small id="wfNeedsHelp" style="font-size:14px;line-height:1.6;color:var(--text)">حداقل یکی از تعداد نفرات یا نوع و تعداد بسته‌ها را انتخاب کنید. <strong class="wf-help-em">برای بسته‌های دارویی، واکسن و نمونهٔ آزمایشگاهی</strong> انتخاب نوع حمل (یخچالی یا غیر یخچالی) الزامی است. حداکثر تعداد بر اساس ظرفیت خودروهای فعال است: ${faNum(limits.passengerMax)} نفر و ${faNum(limits.cargoMax)} بسته. اطلاعات محرمانه ننویسید.</small><div class="form-grid wf-need-grid">${wfCountSelect('wfPassengerCount','تعداد نفرات','بدون مسافر',limits.passengerMax,'نفر',pax)}${wfCountSelect('wfPackageCount','تعداد بسته‌ها','بدون بسته',limits.cargoMax,'بسته',pkg)}<div class="form-group"><label for="wfPackageType">نوع بسته‌ها</label><select id="wfPackageType" onchange="wfNeedChanged()" ${pkg>0?'':'disabled'}><option value="">انتخاب نوع بسته</option>${Object.entries(WF_PACKAGE).map(([v,t])=>`<option value="${v}" ${type===v?'selected':''}>${esc(t)}</option>`).join('')}</select></div><div class="form-group" id="wfTemperatureWrap"><label for="wfTemperature">نوع حمل</label><select id="wfTemperature" onchange="wfNeedChanged()" ${type&&WF_TEMP_REQUIRED.has(type)&&pkg>0?'required':'disabled'}><option value="">انتخاب نوع حمل</option>${Object.entries(WF_TEMP).map(([v,t])=>`<option value="${v}" ${temp===v?'selected':''}>${esc(t)}</option>`).join('')}</select></div></div><div class="form-group full"><label for="wfNeeds">توضیحات تکمیلی (اختیاری)</label><textarea id="wfNeeds" aria-describedby="wfNeedsHelp" maxlength="500" rows="3" placeholder="مثلاً برای جلسهٔ هماهنگی یا بسته‌های شکستنی.">${esc(r?.needs||'')}</textarea></div></fieldset>`;
}
function wfNeedChanged(){
 const pkg=Number(document.getElementById('wfPackageCount')?.value)||0,type=document.getElementById('wfPackageType'),temp=document.getElementById('wfTemperature');
 if(!type)return;
 type.disabled=pkg===0;
 if(pkg===0)type.value='';
 const needsTemp=pkg>0&&WF_TEMP_REQUIRED.has(type.value);
 if(temp){temp.disabled=!needsTemp;temp.required=needsTemp;if(!needsTemp)temp.value='';}
}
function wfOpenRequest(id=null,action='edit'){
 const d=workflowData;if(!d?.settings.enabled)return;
 const r=id?d.items.find(x=>x.id===id):null;if(id&&!r?.actions.includes(action))return;
 const unit=r?.unitId||d.users.find(u=>u.id===currentUser.id)?.unitId;
 const intro=wfInfo(r?'خودرو و راننده پس از تأییدها تعیین می‌شوند. با تغییر اطلاعات اصلی، تأییدهای قبلی باطل می‌شود و درخواست دوباره از تأیید مدیر واحد شروع می‌شود.':'خودرو و راننده پس از تأییدها تعیین می‌شوند.');
 wfModal(r?WF_ACTION[action]+' — پروندهٔ '+faNum(id):'ثبت درخواست جدید',`${intro}<div class="form-group"><label for="wfUnit">واحد</label><select id="wfUnit" required onchange="wfBeneficiaries()">${wfOptions(d.units.filter(u=>d.createUnits.includes(u.id)),unit,x=>x.path||x.name)}</select></div><div class="form-group"><label for="wfBeneficiary">درخواست برای چه کسی است؟</label><select id="wfBeneficiary" required></select></div><div class="form-group"><label for="wfOrigin">مبدأ</label><select id="wfOrigin" required>${wfOptions(d.centers,r?.originId)}</select></div><div class="form-group"><label for="wfDestination">مقصد</label><select id="wfDestination" required>${wfOptions(d.centers,r?.destinationId)}</select></div><div class="form-group"><label for="wfDate">تاریخ (شمسی)</label><input id="wfDate" type="text" inputmode="numeric" autocomplete="off" placeholder="سال/ماه/روز" required></div><div class="form-group"><label for="wfTime">ساعت</label><input id="wfTime" type="text" inputmode="numeric" autocomplete="off" placeholder="ساعت:دقیقه" required></div>${wfNeedFields(r)}${r?wfEditReason():''}`,`wfSaveRequest(${id||'null'},'${action}')`,r?'اصلاح و ارسال از ابتدا':'ثبت و ارسال برای تأیید');
 wfBeneficiaries(r?.beneficiaryId);
 wfPickers={date:Pickers.createDatePicker({input:document.getElementById('wfDate'),calendar:jalaliCalendar,locale:persianLocale}),time:Pickers.createTimePicker({input:document.getElementById('wfTime'),locale:persianLocale})};
 wfPickers.date.setValue(r?.date||todayStr());const [h,m]=(r?.time||'08:00').split(':').map(Number);wfPickers.time.setValue(h,m);
}
function wfBeneficiaries(selected=null){
 const unit=Number(document.getElementById('wfUnit').value),d=workflowData;
 const list=d.users.filter(u=>u.unitId===unit&&(u.id===currentUser.id||d.delegateUnits.includes(unit)));
 document.getElementById('wfBeneficiary').innerHTML=wfOptions(list,selected||currentUser.id,x=>x.name+(x.id===currentUser.id?' (خودم)':''));
}
async function wfSaveRequest(id,action){
 const t=wfPickers?.time.getValue();
 const passengerCount=Number(document.getElementById('wfPassengerCount').value)||0,packageCount=Number(document.getElementById('wfPackageCount').value)||0;
 const packageType=packageCount>0?document.getElementById('wfPackageType').value:'';
 if(!passengerCount&&!packageCount){showToast('error','حداقل تعداد نفرات یا تعداد بسته‌ها را انتخاب کنید.');return}
 if(packageCount>0&&!packageType){showToast('error','نوع بسته‌ها را انتخاب کنید.');return}
 const needsTemperature=packageCount>0&&WF_TEMP_REQUIRED.has(packageType);
 const temperatureRequirement=needsTemperature?document.getElementById('wfTemperature').value:'';
 if(needsTemperature&&!temperatureRequirement){showToast('error','نوع حمل (یخچالی یا غیر یخچالی) را انتخاب کنید.');return}
 const b={unitId:Number(document.getElementById('wfUnit').value),beneficiaryId:Number(document.getElementById('wfBeneficiary').value),originId:Number(document.getElementById('wfOrigin').value),destinationId:Number(document.getElementById('wfDestination').value),date:wfPickers?.date.getValue(),time:t?`${String(t.h).padStart(2,'0')}:${String(t.m).padStart(2,'0')}`:'',needs:document.getElementById('wfNeeds').value.trim(),passengerCount,packageType,temperatureRequirement:needsTemperature?temperatureRequirement:null,packageCount};
 if(id){b.version=workflowData.items.find(r=>r.id===id)?.version;b.reason=document.getElementById('wfReason').value.trim()}
 await wfPost(id?'workflow/requests/'+id+'/'+action:'workflow/requests',b);
}
function wfOpenAction(id,action){
 const r=workflowData?.items.find(r=>r.id===id);if(!r||!r.actions.includes(action)||!Object.hasOwn(WF_ACTION,action))return;
 if(['fleet_approve','dispatch'].includes(action)){wfOpenFleetModal(id,action);return}
 if(['edit','resubmit'].includes(action)){wfOpenRequest(id,action);return}
 let body=wfSummaryCard(r,{modal:true});
 if(action==='unit_approve'||action==='fleet_approve')body+=wfInfo('این تأیید مربوط به اطلاعات فعلی درخواست است. اگر اطلاعات اصلی درخواست بعداً تغییر کند، باید دوباره بررسی شود.');
 if(action==='fleet_approve')body+=`<div class="form-group full"><label for="wfOwnership">مسیر تخصیص</label><select id="wfOwnership">${workflowData.settings.org?'<option value="org">دولتی</option>':''}${workflowData.settings.contractor?'<option value="contractor">پیمان‌کار</option>':''}</select></div>`;
 if(action==='dispatch')body+=`<div class="form-group full"><label for="wfVehicle">خودرو (${r.ownership==='org'?'دولتی':'پیمان‌کار'})</label><select id="wfVehicle" required onchange="wfDrivers()">${wfOptions(workflowData.vehicles.filter(v=>v.ownership===r.ownership&&v.status==='ok'),null,v=>v.name+' — '+v.plate)}</select></div><div class="form-group full"><label for="wfDriver">رانندهٔ فعال مرتبط با خودرو</label><select id="wfDriver" required></select></div>${wfInfo('پیش از ثبت، سامانه دوباره بررسی می‌کند که خودرو ظرفیت و شیفت آزاد داشته باشد و راننده در آن زمان مأموریت دیگری نداشته باشد.')}`;
 if(['return','reject','dispatch_return','cancel'].includes(action))body+=wfReason(action);
 if(action==='reject')body+=wfInfo('رد نهایی پرونده را می‌بندد؛ برای اقدام دوباره باید درخواست جدیدی ثبت شود.',{tone:'warning',icon:'!'});
 wfModal(WF_ACTION[action],body,`wfSaveAction(${id},'${action}')`,WF_ACTION[action]);if(action==='dispatch')wfDrivers();
}
function wfDrivers(){const id=Number(document.getElementById('wfVehicle').value);document.getElementById('wfDriver').innerHTML=wfOptions(workflowData.drivers.filter(d=>d.vehicleId===id),null)}
async function wfSaveAction(id,action){
 const r=workflowData?.items.find(r=>r.id===id);if(!r)return;const b={version:r.version};
 if(action==='fleet_approve')b.ownership=document.getElementById('wfOwnership').value;
 if(action==='dispatch'){b.vehicleId=Number(document.getElementById('wfVehicle').value);b.driverIds=[Number(document.getElementById('wfDriver').value)]}
 if(document.getElementById('wfReason'))b.reason=document.getElementById('wfReason').value.trim();
 await wfPost('workflow/requests/'+id+'/'+action,b);
}
function wfOpenSettings(){
 const d=workflowData;if(!d?.canSections)return;
 wfModal('فعال‌سازی گردش و بخش‌های ناوگان',`${wfInfo('با تعریف مجوزهای ثبت، تأیید مدیر واحد، تأیید مسئول ناوگان و تخصیص، گردش تأیید خودکار فعال می‌شود.',{attrs:'data-tour="wf-set-intro"'})}${wfInfo('<strong>مجوز این تنظیمات:</strong> فعال‌سازی یا غیرفعال‌سازی دستی بخش‌ها نیازمند مجوز «تنظیم بخش‌های ناوگان» یا نقش «مدیر سیستم» و ثبت دلیل تغییر است. فعال‌سازی خودکار اولیه پس از تکمیل مجوزهای ثبت، تأیید مدیر واحد، تأیید مسئول ناوگان و تخصیص انجام می‌شود.',{attrs:'data-tour="wf-set-perm"'})}<label class="checkbox-row full" data-tour="wf-set-enabled"><input id="wfEnabled" type="checkbox" ${d.settings.enabled?'checked':''}>گردش تأیید فعال باشد</label><label class="checkbox-row full" data-tour="wf-set-org"><input id="wfOrg" type="checkbox" ${d.settings.org?'checked':''}>بخش خودروهای دولتی فعال باشد</label><label class="checkbox-row full" data-tour="wf-set-contractor"><input id="wfContractor" type="checkbox" ${d.settings.contractor?'checked':''}>بخش پیمان‌کار فعال باشد</label>${wfInfo('اگر در هر یک از بخش‌های خودروهای دولتی و یا خودروهای غیردولتی مأموریت ناتمام یا درخواست منتظر تخصیص خودرویی وجود داشته باشد، نمی‌توان آن بخش را غیر فعال کرد. همچنین در صورت غیرفعال‌بودن هر یک از این بخش‌ها، فعال‌سازی آنها نیازمند مجوز و ذکر دلیل تغییر برای آن است.',{tone:'warning',icon:'!',attrs:'data-tour="wf-set-locks"'})}${wfReason('settings')}`,'wfSaveSettings()','ذخیرهٔ تنظیمات','<button type="button" class="quiet-button" data-tour="wf-set-guide" onclick="wfStartSettingsTour()">راهنمای این بخش</button>');
}
async function wfSaveSettings(){await wfPost('workflow/settings',{version:workflowData.settings.version,enabled:document.getElementById('wfEnabled').checked,org:document.getElementById('wfOrg').checked,contractor:document.getElementById('wfContractor').checked,reason:document.getElementById('wfReason').value.trim()})}
function wfOpenGrant(id=null){
 const d=workflowData;if(!d?.canGrants)return;const g=id?d.grants.find(x=>x.id===id):null;if(id&&!g)return;
 const caps=d.isSystemAdmin?Object.keys(WF_CAP):['workflow.unit_approve'];
 const people=g&&!d.users.some(u=>u.id===g.userId)?[...d.users,{id:g.userId,name:g.userName,username:'حساب غیرفعال'}]:d.users;
 wfModal(g?'ویرایش مجوز گردش':'تعریف مجوز گردش',`${wfInfo('این فرم مجوز ایجاد می‌کند؛ عنوان شغلی به‌تنهایی کافی نیست. برای تأیید درخواست مدیر، فردِ بالادست یا هم‌ردهٔ مستقل را با مسئولیت خود تعیین کنید؛ زیردست او انتخاب نشود.')}<div class="form-group full"><label for="wfGrantUser">شخص</label><select id="wfGrantUser" ${g?'disabled':''}>${wfOptions( people,g?.userId,u=>u.name)}</select></div><div class="form-group full"><label for="wfGrantCap">مجوز</label><select id="wfGrantCap" ${g?'disabled':''}>${caps.map(c=>`<option value="${c}" ${g?.capability===c?'selected':''}>${esc(WF_CAP[c])}</option>`).join('')}</select></div><div class="form-group full"><label for="wfGrantUnit">واحد سازمانی مشمول مجوز</label><select id="wfGrantUnit" ${g?'disabled':''}>${wfOptions(d.units.filter(u=>d.configUnits.includes(u.id)),g?.unitId,u=>u.path||u.name)}</select></div><label class="checkbox-row full"><input id="wfGrantDesc" type="checkbox" ${g?.includeDescendants?'checked':''}>زیرواحدها نیز در محدوده باشند (مجوز گسترده‌تر)</label><div class="form-group full"><label for="wfGrantRelation">صلاحیت تأیید درخواست مدیر در این محدوده</label><select id="wfGrantRelation"><option value="ordinary">فقط درخواست‌های عادی (غیر از درخواست مدیر)</option><option value="superior" ${g?.relationship==='superior'?'selected':''}>بالادستِ مجاز</option><option value="independent_peer" ${g?.relationship==='independent_peer'?'selected':''}>هم‌ردهٔ مستقلِ مجاز</option></select></div><label class="checkbox-row full"><input id="wfGrantActive" type="checkbox" ${!g||g.active?'checked':''}>مجوز فعال باشد</label>${wfDescription()}` ,`wfSaveGrant(${id||'null'})`,'ذخیرهٔ مجوز');
}
async function wfSaveGrant(id){
 const b={userId:Number(document.getElementById('wfGrantUser').value),unitId:Number(document.getElementById('wfGrantUnit').value),capability:document.getElementById('wfGrantCap').value,includeDescendants:document.getElementById('wfGrantDesc').checked,relationship:document.getElementById('wfGrantRelation').value,active:document.getElementById('wfGrantActive').checked,reason:document.getElementById('wfReason').value.trim()};
 if(id)b.version=workflowData.grants.find(g=>g.id===id)?.version;
 await wfPost('workflow/grants'+(id?'/'+id:''),b);
}
function wfFaTime(t){return String(t||'').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)])}
function wfStageToast(path,result){
 const isCreate=path==='workflow/requests';
 const m=/^workflow\/requests\/(\d+)\/([a-z_]+)$/.exec(path);
 const id=isCreate?result?.id:Number(m?.[1]);
 if(!id)return 'انجام شد.';
 const action=isCreate?'create':(m?.[2]||'');
 const r=workflowData?.items?.find(x=>x.id===id)||null;
 const head=r?`پروندهٔ ${faNum(id)} (${r.origin} ← ${r.destination}، ${formatRouteDate(r.date)} ساعت ${wfFaTime(r.time)})`:`پروندهٔ ${faNum(id)}`;
 let next='انجام شد.';
 const grants=Array.isArray(workflowData?.permissions)?workflowData.permissions:[];
 const canDispatch=grants.some(g=>g.active!==false&&g.capability==='workflow.dispatch.'+(r?.ownership||'org'));
 if(action==='create'){
  next=r?.state==='awaiting_approver'?`در انتظار تعیین تأییدکننده است؛ لطفاً به ${wfHolder(r)||'مدیر سیستم'} اطلاع دهید تا تأییدکنندهٔ واحد را تعیین کند.`:`برای تأیید به مرحلهٔ تأیید مدیر واحد رفت. برای پیگیری، به ${wfHolder(r)||'تأییدکنندهٔ واحد'} مراجعه کنید.`;
 } else if(action==='unit_approve'){
  next=`تأیید مدیر واحد ثبت شد. مرحلهٔ بعد، تأیید مسئول ناوگان است؛ برای پیگیری، به ${wfHolder(r)||'تأییدکنندهٔ ناوگان'} مراجعه کنید.`;
 } else if(action==='fleet_approve'){
  next=canDispatch?`تأیید مسئول ناوگان ثبت شد. پرونده در کارتابل ${wfHolder(r)||'مسئول تخصیص'} است؛ خودرو و راننده را تخصیص دهید.`:`تأیید مسئول ناوگان ثبت شد. مرحلهٔ بعد، تخصیص خودرو و راننده است؛ برای پیگیری، به ${wfHolder(r)||'مسئول تخصیص'} مراجعه کنید.`;
 } else if(action==='dispatch'){
  next=`خودرو و راننده تخصیص یافت. مرحلهٔ بعد، شروع مأموریت توسط ${wfHolder(r)||'راننده'} است.`;
 } else if(action==='return'){
  next=`برای اصلاح بازگردانده شد. پرونده در کارتابل ${wfHolder(r)||'ثبت‌کننده'} است؛ ثبت‌کننده باید اصلاح و دوباره ارسال کند.`;
 } else if(action==='dispatch_return'){
  next=`به مرحلهٔ تأیید مسئول ناوگان برگشت؛ برای پیگیری، به ${wfHolder(r)||'تأییدکنندهٔ ناوگان'} مراجعه کنید.`;
 } else if(action==='resubmit'||action==='edit'){
  next=`اصلاح شد و دوباره برای تأیید مدیر واحد ارسال شد؛ برای پیگیری، به ${wfHolder(r)||'تأییدکنندهٔ واحد'} مراجعه کنید.`;
 } else if(action==='reject'){next='رد نهایی شد و پرونده بسته شد.';}
 else if(action==='cancel'){next='لغو شد.';}
 return `${head} — ${next}`;
}
async function wfPost(path,b){
 if(wfBusy||serverBusy)return;const stamp=JSON.stringify([path,b]);
 if(wfOperation&&wfOperation.stamp!==stamp){showToast('warning','ابتدا نتیجهٔ ارسال قبلی را از فهرست بررسی کنید.');return}
 wfBusy=true;serverBusy=true;let committed=false,rendered=false;
 if(!wfOperation)wfOperation={stamp,key:crypto.randomUUID()};
 try{
  const result=await apiRequest(path,'POST',b,wfOperation.key);committed=true;wfOperation=null;closeModal();
  await refreshServerState();render();
  wfBusy=false;serverBusy=false;
  await renderWorkflowPanel(true);rendered=true;
  showToast('success',path.startsWith('workflow/requests')?wfStageToast(path,result):'تنظیمات ثبت شد.');
 }catch(e){
  if(e.status){wfOperation=null;if(e.status===401)lockServerView();if(e.status===409)closeModal()}
  showToast(committed?'warning':'error',committed?'عملیات ثبت شد؛ نتیجه را با تازه‌سازی بررسی کنید.':e.message);
 }finally{wfBusy=false;serverBusy=false;if(!rendered)await renderWorkflowPanel(true)}
}
function wfStartSettingsTour(){window.GuideTour?.startSection('workflow-settings')}
function wfAcknowledgeOperation(){openLocalConfirm('بررسی نتیجهٔ ارسال','آیا فهرست و نتیجهٔ ارسال قبلی را بررسی کرده‌اید؟ این دکمه عملیاتی را روی سرور تکرار نمی‌کند.',()=>{wfOperation=null;closeModal();wfRender()})}
function wfFleetCanDispatch(ownership){
 const grants=Array.isArray(workflowData?.permissions)?workflowData.permissions:[];
 return grants.some(g=>g.active!==false&&g.capability==='workflow.dispatch.'+ownership);
}
function wfFleetOwnershipOptions(selected){
 return `${workflowData.settings.org?`<option value="org" ${selected==='org'?'selected':''}>دولتی</option>`:''}${workflowData.settings.contractor?`<option value="contractor" ${selected==='contractor'?'selected':''}>پیمان‌کار</option>`:''}`;
}
function wfFleetLockedNote(){
 const ownership=document.getElementById('wfFleetOwnership')?.value||'org';
 return wfFleetCanDispatch(ownership)?'پس از تأیید موفق مرحلهٔ اول در سرور، انتخاب خودرو و راننده در همین پنجره فعال می‌شود.':'پس از تأیید مرحلهٔ اول، تخصیص خودرو و راننده در کارتابل مسئول تخصیص فعال می‌شود.';
}
function wfFleetLockedText(){const el=document.getElementById('wfFleetLockedText');if(el)el.textContent=wfFleetLockedNote()}
function wfFleetAssignmentFields(ownership){
 if(!wfFleetCanDispatch(ownership))return `<div class="info-box info-box--info full" id="wfFleetAssignmentNote"><span class="info-box-icon" aria-hidden="true">i</span><div class="info-box-text">تأیید مرحلهٔ اول ثبت شد. تخصیص خودرو و راننده در کارتابل مسئول تخصیص انجام می‌شود.</div></div>`;
 const vehicles=(workflowData?.vehicles||[]).filter(v=>v.ownership===ownership&&v.status==='ok');
 if(!vehicles.length)return `<div class="info-box info-box--warning full" id="wfFleetAssignmentNote"><span class="info-box-icon" aria-hidden="true">!</span><div class="info-box-text">خودروی آمادهٔ ${ownership==='org'?'دولتی':'پیمان‌کار'} برای تخصیص وجود ندارد؛ وضعیت خودروها را بررسی کنید.</div></div>`;
 return `<div class="form-group full"><label for="wfFleetVehicle">خودرو (${ownership==='org'?'دولتی':'پیمان‌کار'})</label><select id="wfFleetVehicle" onchange="wfFleetDrivers()">${vehicles.map(v=>`<option value="${v.id}">${esc(v.name)} — ${esc(v.plate)}</option>`).join('')}</select></div><div class="form-group full"><label for="wfFleetDriver">رانندهٔ فعال مرتبط با خودرو</label><select id="wfFleetDriver"></select></div><div id="wfFleetStep2Error" class="info-box info-box--danger full" role="alert" hidden></div><div class="wf-step-actions"><button type="button" class="btn-primary" id="wfFleetDispatchBtn" onclick="wfFleetDispatch()">ثبت تخصیص خودرو و راننده</button></div>`;
}
function wfFleetDrivers(){
 const vehicleId=Number(document.getElementById('wfFleetVehicle')?.value)||0;
 const drivers=(workflowData?.drivers||[]).filter(d=>d.vehicleId===vehicleId);
 const select=document.getElementById('wfFleetDriver'),btn=document.getElementById('wfFleetDispatchBtn');
 if(select)select.innerHTML=drivers.length?drivers.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join(''):'<option value="">رانندهٔ فعالی برای این خودرو ثبت نشده است</option>';
 if(btn)btn.disabled=!drivers.length;
}
function wfFleetMarkApproved(r,ownership){
 const modal=document.querySelector('.wf-fleet-dialog');if(modal){modal.dataset.ownership=ownership;modal.dataset.version=String(r.version)}
 const step1=document.getElementById('wfFleetStep1'),step2=document.getElementById('wfFleetStep2');
 if(step1){step1.classList.remove('is-active');step1.classList.add('is-done')}
 const status1=document.getElementById('wfFleetStep1Status');if(status1){status1.textContent='تأیید شد';status1.className='wf-step-status is-done'}
 const select=document.getElementById('wfFleetOwnership');if(select)select.disabled=true;
 const btn=document.getElementById('wfFleetApproveBtn');if(btn)btn.remove();
 const error1=document.getElementById('wfFleetStep1Error');if(error1)error1.hidden=true;
 if(!step2)return;
 step2.classList.remove('is-locked');step2.classList.add('is-active');step2.setAttribute('aria-disabled','false');
 const status2=document.getElementById('wfFleetStep2Status');if(status2){status2.textContent='فعال — آمادهٔ تخصیص';status2.className='wf-step-status is-active'}
 const body=document.getElementById('wfFleetStep2Body');if(body)body.innerHTML=wfFleetAssignmentFields(ownership);
 if(wfFleetCanDispatch(ownership))wfFleetDrivers();
}
function wfOpenFleetModal(id,action){
 const r=workflowData?.items.find(x=>x.id===id);if(!r||!r.actions.includes(action))return;
 const approved=action==='dispatch'||r.state==='awaiting_dispatch';
 const ownership=r.ownership||(workflowData.settings.org?'org':'contractor');
 closeModal();
 const step1=approved?`<div class="form-group full"><label>مسیر تخصیص</label><p class="wf-fixed-value">${ownership==='org'?'دولتی':'پیمان‌کار'}</p></div>`:`<div class="form-group full"><label for="wfFleetOwnership">مسیر تخصیص</label><select id="wfFleetOwnership" onchange="wfFleetLockedText()">${wfFleetOwnershipOptions(ownership)}</select></div><div id="wfFleetStep1Error" class="info-box info-box--danger full" role="alert" hidden></div><div class="wf-step-actions"><button type="button" class="btn-primary" id="wfFleetApproveBtn" onclick="wfFleetApprove()">تأیید مرحلهٔ اول</button></div>`;
 document.getElementById('modalRoot').innerHTML=`<div class="modal-overlay"><section class="modal-box wf-dialog wf-fleet-dialog" role="dialog" aria-modal="true" aria-labelledby="wfFleetTitle" data-request-id="${r.id}" data-ownership="${esc(ownership)}" data-version="${r.version}">
 <div class="modal-head"><h2 id="wfFleetTitle" class="modal-title">تأیید مسئول ناوگان و تخصیص خودرو</h2><button type="button" class="modal-close" aria-label="بستن" onclick="closeModal()">×</button></div>
 <div class="modal-body form-grid">
  ${wfSummaryCard(r,{modal:true})}
  <section class="wf-modal-step ${approved?'is-done':'is-active'}" id="wfFleetStep1" data-tour="wf-fleet-step1">
   <div class="wf-step-head"><span class="wf-step-num" aria-hidden="true">۱</span><div class="wf-step-title"><strong>مرحلهٔ اول — تأیید اولیهٔ مسئول ناوگان</strong><small>تأیید اطلاعات درخواست و انتخاب مسیر تخصیص (دولتی یا پیمان‌کار).</small></div><span class="wf-step-status ${approved?'is-done':'is-active'}" id="wfFleetStep1Status">${approved?'تأیید شد':'در انتظار تأیید'}</span></div>
   <div class="form-grid">${step1}</div>
  </section>
  <section class="wf-modal-step ${approved?'is-active':'is-locked'}" id="wfFleetStep2" data-tour="wf-fleet-step2" aria-disabled="${approved?'false':'true'}">
   <div class="wf-step-head"><span class="wf-step-num" aria-hidden="true">۲</span><div class="wf-step-title"><strong>مرحلهٔ دوم — اختصاص خودرو و راننده</strong><small>فقط پس از ثبت موفق تأیید مرحلهٔ اول در سرور فعال می‌شود.</small></div><span class="wf-step-status ${approved?'is-active':'is-locked'}" id="wfFleetStep2Status">${approved?'فعال — آمادهٔ تخصیص':'غیرفعال تا تأیید مرحلهٔ اول'}</span></div>
   <div class="form-grid" id="wfFleetStep2Body">${approved?wfFleetAssignmentFields(ownership):`<div class="info-box info-box--muted full" id="wfFleetLockedNote"><span class="info-box-icon" aria-hidden="true">🔒</span><div class="info-box-text" id="wfFleetLockedText">${wfFleetLockedNote()}</div></div>`}</div>
  </section>
 </div>
 <div class="modal-foot"><button type="button" class="btn-secondary" onclick="closeModal()">بستن</button></div>
</section></div>`;
 if(approved&&wfFleetCanDispatch(ownership))wfFleetDrivers();
}
async function wfFleetApprove(){
 const modal=document.querySelector('.wf-fleet-dialog');const id=Number(modal?.dataset.requestId);const r=workflowData?.items.find(x=>x.id===id);
 const err=document.getElementById('wfFleetStep1Error'),btn=document.getElementById('wfFleetApproveBtn'),select=document.getElementById('wfFleetOwnership');
 if(!r||!select)return;
 const ownership=select.value;
 if(!ownership){err.hidden=false;err.textContent='مسیر تخصیص را انتخاب کنید.';return}
 if(wfBusy||serverBusy)return;
 const b={version:r.version,ownership},stamp=JSON.stringify(['workflow/requests/'+id+'/fleet_approve',b]);
 if(wfOperation&&wfOperation.stamp!==stamp){showToast('warning','ابتدا نتیجهٔ ارسال قبلی را بررسی کنید.');return}
 wfBusy=true;serverBusy=true;err.hidden=true;if(btn){btn.disabled=true;btn.textContent='در حال ثبت...'}
 if(!wfOperation)wfOperation={stamp,key:crypto.randomUUID()};
 let approved=false;
 try{
  await apiRequest('workflow/requests/'+id+'/fleet_approve','POST',b,wfOperation.key);approved=true;wfOperation=null;
  wfBusy=false;serverBusy=false;
  await renderWorkflowPanel(true);
  const updated=workflowData?.items?.find(x=>x.id===id);
  if(!updated||!['awaiting_dispatch','scheduled','enroute','delivered'].includes(updated.state))throw Error('وضعیت تازه از سرور دریافت نشد؛ دوباره بررسی کنید.');
  wfFleetMarkApproved(updated,ownership);
  showToast('success','تأیید مسئول ناوگان ثبت شد. اکنون خودرو و راننده را تخصیص دهید.');
 }catch(e){
  if(e.status){wfOperation=null;if(e.status===401)lockServerView()}
  if(approved){err.hidden=false;err.textContent='تأیید در سرور ثبت شد، اما وضعیت تازه دریافت نشد. پنجره را ببندید و دوباره باز کنید یا صفحه را تازه کنید.'}
  else{err.hidden=false;err.textContent=e.message||'تأیید ثبت نشد.';if(btn){btn.disabled=false;btn.textContent='تأیید مرحلهٔ اول'}}
  showToast(approved?'warning':'error',approved?'تأیید ثبت شد؛ وضعیت تازه را بررسی کنید.':(e.message||'تأیید ثبت نشد.'));
 }finally{wfBusy=false;serverBusy=false}
}
async function wfFleetDispatch(){
 const modal=document.querySelector('.wf-fleet-dialog');const id=Number(modal?.dataset.requestId);const r=workflowData?.items?.find(x=>x.id===id);
 const err=document.getElementById('wfFleetStep2Error'),btn=document.getElementById('wfFleetDispatchBtn');
 if(!r)return;
 const vehicleId=Number(document.getElementById('wfFleetVehicle')?.value)||0,driverId=Number(document.getElementById('wfFleetDriver')?.value)||0;
 if(err)err.hidden=true;
 if(!vehicleId){if(err){err.hidden=false;err.textContent='خودرو را انتخاب کنید.'}return}
 if(!driverId){if(err){err.hidden=false;err.textContent='رانندهٔ فعال مرتبط با خودرو را انتخاب کنید.'}return}
 if(wfBusy||serverBusy)return;
 const b={version:r.version,vehicleId,driverIds:[driverId]},stamp=JSON.stringify(['workflow/requests/'+id+'/dispatch',b]);
 if(wfOperation&&wfOperation.stamp!==stamp){showToast('warning','ابتدا نتیجهٔ ارسال قبلی را بررسی کنید.');return}
 wfBusy=true;serverBusy=true;if(btn)btn.disabled=true;
 if(!wfOperation)wfOperation={stamp,key:crypto.randomUUID()};
 let committed=false;
 try{
  const result=await apiRequest('workflow/requests/'+id+'/dispatch','POST',b,wfOperation.key);committed=true;wfOperation=null;closeModal();
  wfBusy=false;serverBusy=false;
  await refreshServerState();render();await renderWorkflowPanel(true);
  showToast('success',wfStageToast('workflow/requests/'+id+'/dispatch',result));
 }catch(e){
  if(e.status){wfOperation=null;if(e.status===401)lockServerView()}
  if(err){err.hidden=false;err.textContent=committed?'عملیات ثبت شد؛ فهرست را تازه کنید.':(e.message||'تخصیص ثبت نشد.')}
  if(btn)btn.disabled=false;
  showToast(committed?'warning':'error',committed?'عملیات ثبت شد؛ نتیجه را با تازه‌سازی بررسی کنید.':(e.message||'تخصیص ثبت نشد.'));
  if(!committed){wfBusy=false;serverBusy=false;try{await renderWorkflowPanel(true)}catch{}}
 }finally{wfBusy=false;serverBusy=false}
}
let wfBellItems=[];
function wfPublishBell(items){
 wfBellItems=Array.isArray(items)?items:[];
 window.workflowPendingItems=wfBellItems.filter(r=>Array.isArray(r.actions)&&r.actions.some(a=>['unit_approve','fleet_approve','dispatch','resubmit'].includes(a))).map(r=>({id:r.id,label:`پروندهٔ ${faNum(r.id)} — ${r.origin} ← ${r.destination}`,state:WF_STATE[r.state]||r.state}));
 window.workflowPendingCount=window.workflowPendingItems.length;
 if(typeof updateBell==='function')updateBell();
}
async function wfRefreshBellOnly(){
 if(!currentUser||serverWorkflowVersion!==1||wfBusy||serverBusy||document.hidden)return;
 if(currentTab==='workflow'&&workflowData){wfPublishBell(workflowData.items);return}
 try{const d=await apiRequest('workflow');if(d?.version===1&&Array.isArray(d.items))wfPublishBell(d.items)}catch{}
}
setTimeout(wfRefreshBellOnly,1200);
setInterval(wfRefreshBellOnly,30000);
setInterval(()=>{if(!document.hidden&&currentTab==='workflow'&&currentUser&&!wfBusy&&!(window.GuideTour&&window.GuideTour.active()))renderWorkflowPanel(true)},30000);
