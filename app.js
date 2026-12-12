/* Non-blocking replacement for alert(); confirm() is kept for destructive actions. */
(function(){const root=document.createElement('div');root.className='toast-root';root.setAttribute('role','status');root.setAttribute('aria-live','polite');document.addEventListener('DOMContentLoaded',()=>document.body.appendChild(root));
window.alert=function(msg){const el=document.createElement('div');el.className='toast';el.textContent=String(msg??'');root.appendChild(el);setTimeout(()=>el.remove(),Math.min(9000,3000+String(msg||'').length*45))};})();

const SUPABASE_URL = "https://aznxayaabfbfvqgvotbn.supabase.co";
const SUPABASE_KEY = "sb_publishable_5MBoGZEGJLHk5KGAZB7uog_BV4cANtN";
let recoveryMode=/type=recovery/.test(location.hash+location.search);
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
let currentUser=null, profile=null, currentPage='dashboard', cache={};
let presenceChannel=null, presenceUserId=null, onlineUserIds=new Set();
const navItems=[
 ['dashboard','dashboard','داشبورد',['manager','receptionist','doctor'],'اصلی'],
 ['patients','users','بیماران',['manager','receptionist','doctor'],'بالینی'],
 ['doctors','stethoscope','پزشکان',['manager','receptionist'],'بالینی'],
 ['services','plus-square','خدمات',['manager','receptionist'],'بالینی'],
 ['treatments','clipboard-list','درمان‌ها',['manager','receptionist','doctor'],'بالینی'],
 ['appointments','calendar','نوبت‌دهی',['manager','receptionist'],'بالینی'],
 ['invoices','receipt','فاکتورها',['manager','receptionist','doctor'],'مالی'],
 ['installments','calendar-clock','اقساط',['manager','receptionist'],'مالی'],
 ['insurance','shield-check','بیمه‌ها',['manager','receptionist'],'مالی'],
 ['expenses','wallet','هزینه‌ها',['manager'],'مالی'],
 ['ledger','scale','سهم پزشکان',['manager'],'مالی'],
 ['users','user-cog','کاربران',['manager'],'مدیریت'],
 ['backup','download','پشتیبان و اکسل',['manager'],'مدیریت']
];
const navIcon=name=>{const paths={dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',stethoscope:'<path d="M6 3v5a4 4 0 0 0 8 0V3M4 3h4m4 0h4"/><path d="M10 12v2a5 5 0 0 0 10 0v-1"/><circle cx="20" cy="10" r="2"/>', 'plus-square':'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/>','clipboard-list':'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h3"/>',calendar:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 9h18"/>',receipt:'<path d="M4 2h16v20l-4-2-4 2-4-2-4 2zM8 8h8M8 12h8M8 16h4"/>','calendar-clock':'<rect x="3" y="4" width="14" height="17" rx="2"/><path d="M7 2v4m6-4v4M3 9h14"/><circle cx="18" cy="17" r="4"/><path d="M18 15v2l1 1"/>','shield-check':'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>',wallet:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 8h18M16 14h2"/><path d="M3 5l2-3h14"/>',scale:'<path d="M12 3v18M5 6h14M4 6l-3 7h6zM20 6l-3 7h6zM7 21h10"/>','user-cog':'<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2"/><path d="m19 8 1 1 2-.3v2.6l-2 .4-1 1.7 1 1.7-2.2 1.3-1.3-1.5h-2l-1.3 1.5-2.2-1.3 1-1.7-1-1.7-2-.4V8.7l2-.3 1-1.7-1-1.7L13 3.7l1.3 1.5h2l1.3-1.5 2.2 1.3z"/>','download':'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>'};return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[name]||paths.dashboard)+'</svg>'};
const faNum = n => new Intl.NumberFormat('fa-IR').format(Number(n||0));
const money = n => faNum(n)+' تومان';
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateFa = d => {if(!d)return '—';const raw=String(d);const dt=/^\\d{4}-\\d{2}-\\d{2}$/.test(raw)?new Date(raw+'T12:00:00'):new Date(d);if(!Number.isFinite(dt.getTime()))return '—';const p=jParts(dt);if(!p||![p.year,p.month,p.day].every(Number.isFinite))return '—';const nf=new Intl.NumberFormat('fa-IR',{useGrouping:false});return nf.format(p.year)+'/'+nf.format(p.month).padStart(2,'۰')+'/'+nf.format(p.day).padStart(2,'۰')};
function todayJalali(){const p=jParts(new Date());return p.year+'/'+String(p.month).padStart(2,'0')+'/'+String(p.day).padStart(2,'0')}
function jalaliToGregorian(value){
 const normalized=String(value||'').trim().replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
 const m=normalized.match(/^([0-9]{3,4})[/\-]([0-9]{1,2})[/\-]([0-9]{1,2})$/);
 if(!m)throw new Error('تاریخ را به شکل سال/ماه/روز شمسی وارد کنید؛ مانند ۱۴۰۵/۰۸/۰۸.');
 const jy=Number(m[1]),jm=Number(m[2]),jd=Number(m[3]);
 if(jm<1||jm>12||jd<1||jd>31)throw new Error('تاریخ شمسی معتبر نیست.');
 const start=Date.UTC(jy+621,2,15);
 for(let i=-12;i<380;i++){const d=new Date(start+i*86400000),p=jParts(d);if(p.year===jy&&p.month===jm&&p.day===jd)return d.toISOString().slice(0,10);}
 throw new Error('تاریخ شمسی واردشده معتبر نیست.');
}
function setMsg(el,text,type=''){el.textContent=text;el.className='msg '+type}
function friendlyError(err){
 const code=err?.code||'',raw=String(err?.message||err||'');
 if(code==='42501'||/row.level security|permission denied|not authorized|insufficient privilege/i.test(raw))
  return 'شما اجازه انجام این عملیات را ندارید. این بخش فقط برای مدیر کلینیک فعال است. اگر به این دسترسی نیاز دارید، با مدیر کلینیک تماس بگیرید.';
 if(code==='23505')return 'این مورد قبلاً ثبت شده است و امکان ثبت تکراری آن وجود ندارد.';
 if(code==='23503')return 'این اطلاعات به مورد دیگری وابسته است و امکان انجام عملیات وجود ندارد.';
 if(code==='23502')return 'یکی از اطلاعات ضروری وارد نشده است. لطفاً همه فیلدهای ستاره‌دار را تکمیل کنید.';
 if(/network|fetch|failed to fetch/i.test(raw))return 'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی و دوباره تلاش کنید.';
 return raw||'خطای نامشخصی رخ داد. لطفاً دوباره تلاش کنید.';
}
function showAuth(mode='login'){ try{Object.keys(pageDomCache).forEach(k=>delete pageDomCache[k]);cache={};pageLoadToken++;const pc=$('pageContent');if(pc)pc.replaceChildren();currentPage='dashboard'}catch(_){} $('authView').classList.remove('hidden');$('appView').classList.add('hidden');authMode(mode)}
async function logAuthEvent(userId,action){if(!userId)return;try{const {error}=await sb.from('audit_logs').insert({user_id:userId,action,table_name:'auth',record_id:String(userId)});if(error)console.warn('ثبت رویداد ورود/خروج ناموفق بود:',error.message)}catch(e){console.warn('ثبت رویداد ورود/خروج ناموفق بود:',e)}}
function refreshOnlineUsers(){
 if(presenceChannel){
  const state=presenceChannel.presenceState(),ids=new Set();
  Object.values(state||{}).flat().forEach(p=>{if(p?.user_id)ids.add(String(p.user_id))});
  onlineUserIds=ids;
 }
 const onlineCountEl=document.getElementById('onlineUserCount');
 if(onlineCountEl)onlineCountEl.textContent=faNum(onlineUserIds.size);
 document.querySelectorAll('[data-online-user]').forEach(el=>{
  const online=onlineUserIds.has(el.dataset.onlineUser);
  el.innerHTML=online?'<span class="pill" style="background:#e6f2ef;color:#17645b">آنلاین</span>':'<span class="pill" style="background:#f1f2f4;color:#667085">آفلاین</span>';
 });
}
async function startUserPresence(user){
 if(presenceChannel&&presenceUserId===user.id)return;
 if(presenceChannel){const old=presenceChannel;presenceChannel=null;presenceUserId=null;await sb.removeChannel(old)}
 presenceUserId=user.id;
 const channel=sb.channel('atadent-online-users');
 presenceChannel=channel;
 channel.on('presence',{event:'sync'},refreshOnlineUsers)
  .subscribe(async status=>{
   if(status==='SUBSCRIBED'&&presenceChannel===channel){
    await channel.track({user_id:user.id,full_name:profile?.full_name||'',online_at:new Date().toISOString()});
    refreshOnlineUsers();
   }
  });
}
async function stopUserPresence(){
 const old=presenceChannel;presenceChannel=null;presenceUserId=null;onlineUserIds=new Set();
 if(old)await sb.removeChannel(old);
 refreshOnlineUsers();
}
let authModeNow='login';
function authMode(m){authModeNow=m;$('authTitle').textContent=m==='signup'?'ساخت حساب کاربری':m==='reset'?'بازیابی رمز عبور':'ورود به حساب';$('authSub').textContent=m==='signup'?'حساب کاربری خود را بسازید.':m==='reset'?'ایمیل حساب را وارد کنید.':'برای ادامه، اطلاعات حساب خود را وارد کنید.';$('signupName').classList.toggle('hidden',m!=='signup');$('confirmWrap').classList.toggle('hidden',m!=='signup');$('signupRole').classList.toggle('hidden',m!=='signup');$('password').closest('.field').classList.toggle('hidden',m==='reset');$('authAction').textContent=m==='signup'?'ثبت‌نام':m==='reset'?'ارسال لینک بازیابی':'ورود';$('showSignup').classList.toggle('hidden',m==='signup'||m==='reset');$('showLogin').classList.toggle('hidden',m==='login');setMsg($('authMsg'),'')}
$('showSignup').onclick=()=>authMode('signup');$('showLogin').onclick=()=>authMode('login');$('forgotBtn').onclick=()=>authMode('reset');
$('authAction').onclick=async()=>{
 const email=$('email').value.trim(),password=$('password').value;
 setMsg($('authMsg'),'در حال انجام…');
 try{
  if(authModeNow==='signup'){
   if(!$('fullName').value.trim())throw Error('نام و نام خانوادگی را وارد کنید.');
   if(password.length<6)throw Error('رمز عبور باید حداقل ۶ کاراکتر باشد.');
   if(password!==$('password2').value)throw Error('تکرار رمز عبور مطابقت ندارد.');
   const {data,error}=await sb.auth.signUp({email,password,options:{data:{full_name:$('fullName').value.trim(),requested_role:$('requestedRole').value},emailRedirectTo:location.href.split('#')[0]}});if(error)throw error;
   setMsg($('authMsg'),data.session?'ثبت‌نام انجام شد.':'ثبت‌نام انجام شد؛ ایمیل خود را تأیید کنید و سپس وارد شوید.','ok');
  }else if(authModeNow==='reset'){
   if(!email)throw Error('ایمیل را وارد کنید.');
   const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.href.split('#')[0]});if(error)throw error;setMsg($('authMsg'),'لینک بازیابی به ایمیل شما ارسال شد.','ok');
  }else{
   const {data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;await logAuthEvent(data.user?.id,'login');
  }
 }catch(e){setMsg($('authMsg'),friendlyError(e),'error')}
};
$('logoutBtn').onclick=async()=>{await logAuthEvent(currentUser?.id,'logout');const {error}=await sb.auth.signOut();if(error)throw error;showAuth()};
let recoveryModalShown=false;
function requestPasswordRecovery(){recoveryMode=true;if(!recoveryModalShown){recoveryModalShown=true;setNewPassword()}}
async function bootSession(){
 sb.auth.onAuthStateChange((event,session)=>{
  if(event==='PASSWORD_RECOVERY'){requestPasswordRecovery();return}
  if(event==='SIGNED_IN'&&session&&!currentUser){Promise.resolve().then(()=>enterApp(session.user))}
  if(event==='SIGNED_OUT'){stopUserPresence().catch(e=>console.warn('قطع وضعیت آنلاین ناموفق بود:',e));currentUser=null;profile=null;recoveryMode=false;recoveryModalShown=false;showAuth()}
 });
 const {data,error}=await sb.auth.getSession();
 if(error){showAuth();setMsg($('authMsg'),'خطا در بررسی نشست کاربری: '+friendlyError(error),'error');return}
 if(data.session)await enterApp(data.session.user);else if(!recoveryMode)showAuth();
 if(recoveryMode&&data.session)requestPasswordRecovery();
}
async function enterApp(user){
 currentUser=user;
 const {data,error}=await sb.from('profiles').select('id,full_name,role,is_active').eq('id',user.id).maybeSingle();
 if(error){showAuth();setMsg($('authMsg'),'خطا در دریافت اطلاعات حساب: '+friendlyError(error),'error');return}
 if(!data||!data.is_active){await sb.auth.signOut();setMsg($('authMsg'),'حساب شما هنوز فعال نشده است. با مدیر کلینیک تماس بگیرید.','error');return}
 profile=data;startUserPresence(user).catch(e=>console.warn('وضعیت آنلاین کاربران فعال نشد:',e));$('authView').classList.add('hidden');$('appView').classList.remove('hidden');$('brandUserLabel').textContent=data.full_name+' · '+roleFa(data.role);renderNav();await go('dashboard');if(recoveryMode)requestPasswordRecovery()
}
function setNewPassword(){openModal('تعیین رمز عبور جدید',`<div class="formgrid">${field('new_password','رمز عبور جدید','password',{required:true,wide:true})}${field('new_password2','تکرار رمز عبور','password',{required:true,wide:true})}</div>`,async fd=>{const p=fd.get('new_password');if(p.length<6)throw Error('رمز عبور باید حداقل ۶ کاراکتر باشد.');if(p!==fd.get('new_password2'))throw Error('تکرار رمز عبور مطابقت ندارد.');const r=await sb.auth.updateUser({password:p});if(r.error)throw r.error;recoveryMode=false;recoveryModalShown=false;setMsg($('authMsg'),'رمز عبور با موفقیت تغییر کرد.','ok')},'ذخیره رمز جدید')}
function roleFa(r){return ({manager:'مدیر کل',receptionist:'سوپروایزر',doctor:'پزشک'})[r]||r}
function renderNav(){
 const allowed=navItems.filter(x=>x[3].includes(profile.role));
 const groups=['اصلی','بالینی','مالی','مدیریت'];
 const grouped=groups.map(group=>({group,items:allowed.filter(x=>x[4]===group)})).filter(g=>g.items.length);
 const navButton=x=>`<button class="navbtn ${currentPage===x[0]?'active':''}" data-page="${x[0]}" data-nav-label="${esc(x[2])}"><span class="ico">${navIcon(x[1])}</span><span>${x[2]}</span></button>`;
 $('sideNav').innerHTML='<input class="nav-search" id="sideNavSearch" type="search" placeholder="جست‌وجوی بخش…" aria-label="جست‌وجوی منو">'+grouped.map(g=>'<div class="nav-group"><div class="nav-group-title">'+g.group+'</div>'+g.items.map(navButton).join('')+'</div>').join('')+'<div class="sidefoot">نسخه آغازین · اتصال آنلاین</div>';
 const search=$('sideNavSearch');search.oninput=()=>{const term=search.value.trim().toLocaleLowerCase();$('sideNav').querySelectorAll('.nav-group').forEach(group=>{let visible=0;group.querySelectorAll('[data-page]').forEach(b=>{const show=b.dataset.navLabel.toLocaleLowerCase().includes(term);b.classList.toggle('hidden',!show);if(show)visible++});group.classList.toggle('hidden',visible===0)})};
 const primaryByRole={manager:['dashboard','patients','treatments','invoices'],receptionist:['dashboard','patients','treatments','installments'],doctor:['dashboard','patients','treatments','invoices']};
 const primaryIds=primaryByRole[profile.role]||['dashboard'];
 const primary=allowed.filter(x=>primaryIds.includes(x[0]));
 const more=allowed.filter(x=>!primaryIds.includes(x[0]));
 const mobileHtml=primary.map(navButton).join('');
 const moreActive=more.some(x=>x[0]===currentPage);
 const showMore=profile.role==='manager'||more.length>0;
 $('mobileNav').innerHTML=mobileHtml+(showMore?`<button class="mobile-more-trigger ${moreActive?'active':''}" id="mobileMoreBtn"><span class="ico">☷</span>بیشتر</button>`:'');
 document.querySelectorAll('#sideNav [data-page],#mobileNav [data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page));
 const moreBtn=$('mobileMoreBtn');if(moreBtn)moreBtn.onclick=()=>openMobileMore(more);
}
function openMobileMore(items){
 const root=$('modalRoot'),groups=['اصلی','بالینی','مالی','مدیریت'];
 const grouped=groups.map(group=>({group,items:items.filter(x=>x[4]===group)})).filter(g=>g.items.length);
 const html=grouped.map(g=>'<div class="mobile-more-group">'+g.group+'</div>'+g.items.map(x=>`<button class="mobile-more-item ${currentPage===x[0]?'active':''}" data-more-page="${x[0]}"><span class="ico">${navIcon(x[1])}</span>${x[2]}</button>`).join('')+(g.group==='مدیریت'&&profile.role==='manager'?'<button class="mobile-more-item" id="moreChooseRadiologyFolder"><span class="ico">📁</span>انتخاب دایرکتوری عکس</button>':'')).join('');
 root.innerHTML=`<div class="mobile-more-back" id="mobileMoreBack"><div class="mobile-more-panel"><div class="mobile-more-head"><span>همه بخش‌ها</span><button class="close" id="mobileMoreClose">بستن ✕</button></div><div class="mobile-more-grid">${html}</div></div></div>`;
 const close=()=>root.innerHTML='';$('mobileMoreClose').onclick=close;
 $('mobileMoreBack').onclick=e=>{if(e.target.id==='mobileMoreBack')close()};
 root.querySelectorAll('[data-more-page]').forEach(b=>b.onclick=()=>{const page=b.dataset.morePage;close();go(page)});
 const folderButton=$('moreChooseRadiologyFolder');
 if(folderButton)folderButton.onclick=async()=>{
  folderButton.disabled=true;
  try{
   if(!('showDirectoryPicker' in window))throw new Error('این مرورگر امکان انتخاب پوشه واقعی را ندارد. در این دستگاه عکس‌ها در حافظه محلی امن مرورگر ذخیره می‌شوند.');
   await chooseRadiologyParent();
   alert('پوشه Atadent برای ذخیره عکس‌های این دستگاه ثبت شد.');
   close();
  }catch(err){if(err?.name!=='AbortError')alert(friendlyError(err))}
  finally{if(folderButton.isConnected)folderButton.disabled=false}
 };
}
async function query(table,select='*',opts={}){let q=sb.from(table).select(select);if(opts.order)q=q.order(opts.order,{ascending:opts.ascending??false});if(opts.limit)q=q.limit(opts.limit);const {data,error}=await q;if(error)throw error;return data||[]}
function head(title,desc,action=''){return `<div class="pagehead"><div><h2>${title}</h2><p>${desc}</p></div>${action}</div>`}
function panel(title,content,tools=''){return `<section class="panel"><div class="panelhead"><h3>${title}</h3>${tools}</div>${content}</section>`}
function table(headers,rows){return `<div class="tablewrap"><table><thead><tr>${headers.map((h,i)=>`<th scope="col" data-sort-col="${i}" aria-sort="none">${h}</th>`).join('')}</tr></thead><tbody>${rows||'<tr><td class="empty" colspan="'+headers.length+'">اطلاعاتی ثبت نشده است.</td></tr>'}</tbody></table></div>`}

function sortableCellValue(text){
 const raw=String(text||'').trim().replace(/\u200c/g,' ').replace(/تومان|٪|%|٬|,|،/g,'').trim();
 const normalized=normalizeNumericText(raw);
 const dateMatch=normalized.match(/^(\d{3,4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
 if(dateMatch){try{return {type:'date',value:Date.parse(jalaliToGregorian(normalized)+'T12:00:00Z')}}catch(_){return {type:'text',value:raw}}}
 const numeric=normalized.replace(/\s/g,'');
 if(numeric!==''&&/^-?\d+(\.\d+)?$/.test(numeric))return {type:'number',value:Number(numeric)};
 return {type:'text',value:raw.toLocaleLowerCase()};
}
document.addEventListener('click',e=>{
 const th=e.target.closest('th[data-sort-col]');if(!th)return;
 const table=th.closest('table'),body=table?.tBodies?.[0];if(!body)return;
 const col=Number(th.dataset.sortCol),rows=[...body.rows].filter(row=>!row.querySelector('.empty'));
 if(rows.length<2)return;
 const next=th.getAttribute('aria-sort')==='ascending'?'descending':'ascending';
 table.querySelectorAll('th[data-sort-col]').forEach(h=>h.setAttribute('aria-sort','none'));
 th.setAttribute('aria-sort',next);
 const direction=next==='ascending'?1:-1;
 rows.sort((a,b)=>{
  const av=sortableCellValue(a.cells[col]?.innerText||''),bv=sortableCellValue(b.cells[col]?.innerText||'');
  if(av.type===bv.type&&av.type!=='text')return (av.value-bv.value)*direction;
  return String(av.value).localeCompare(String(bv.value),'fa',{numeric:true,sensitivity:'base'})*direction;
 });
 rows.forEach(row=>body.appendChild(row));
});
function openModal(title,body,onSave,label='ذخیره'){
 $('modalRoot').innerHTML=`<div class="modalback" id="modalBack"><div class="modal"><div class="modalhead"><h3>${title}</h3><button class="close" id="modalClose">✕</button></div><form id="modalForm" novalidate>${body}<div class="actions" style="justify-content:flex-end;margin-top:15px"><button type="button" class="btn ghost" id="cancelModal">انصراف</button><button type="submit" class="btn" id="saveModal">${label}</button></div><div id="modalMsg" class="msg"></div></form></div></div>`;
 const close=()=> $('modalRoot').innerHTML='';$('modalClose').onclick=close;$('cancelModal').onclick=close;$('modalBack').onclick=e=>{if(e.target.id==='modalBack')close()};
 $('modalForm').onsubmit=async e=>{e.preventDefault();const form=e.target,invalid=[...form.elements].find(el=>el.willValidate&&!el.closest('.hidden')&&!el.checkValidity());if(invalid){$('modalMsg').textContent='لطفاً فیلدهای ضروری را کامل کنید: '+(invalid.name||invalid.getAttribute('aria-label')||'اطلاعات ناقص');$('modalMsg').className='msg error';invalid.focus();return;}const btn=$('saveModal');btn.disabled=true;btn.textContent='در حال ذخیره…';$('modalMsg').textContent='در حال ثبت اطلاعات…';$('modalMsg').className='msg';try{await onSave(new FormData(form));close();await go(currentPage)}catch(err){console.error('Modal save failed:',err);$('modalMsg').textContent=friendlyError(err);$('modalMsg').className='msg error';btn.disabled=false;btn.textContent=label}}
}
let activeJalaliInput=null,activeJalaliYear=0,activeJalaliMonth=0;
function normalizeJalaliDigits(v){return String(v||'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c))}
function parseJalaliDate(v){const m=normalizeJalaliDigits(v).match(/^([0-9]{3,4})[/\\-]([0-9]{1,2})[/\\-]([0-9]{1,2})$/);if(!m)return null;return {year:Number(m[1]),month:Number(m[2]),day:Number(m[3])}}
function renderJalaliPicker(){
 const root=$('jalaliPickerRoot'),months=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'],week=['ش','ی','د','س','چ','پ','ج'];
 let html='<div class="jalali-picker-back" data-jp-close><div class="jalali-picker" role="dialog" aria-modal="true" aria-label="تقویم شمسی"><div class="jalali-picker-head"><button type="button" class="jalali-picker-nav" data-jp-prev aria-label="ماه قبل">‹</button><div class="jalali-picker-title">'+months[activeJalaliMonth-1]+' '+faNum(activeJalaliYear)+'</div><button type="button" class="jalali-picker-nav" data-jp-next aria-label="ماه بعد">›</button></div><div class="jalali-picker-grid">';
 html+=week.map(x=>'<div class="jalali-picker-week">'+x+'</div>').join('');
 const first=new Date(jalaliToGregorian(activeJalaliYear+'/'+String(activeJalaliMonth).padStart(2,'0')+'/01')+'T12:00:00Z');
 const offset=(first.getUTCDay()+1)%7;
 for(let i=0;i<offset;i++)html+='<span></span>';
 const today=parseJalaliDate(todayJalali()),selected=parseJalaliDate(activeJalaliInput?.value);
 for(let day=1;day<=31;day++){
  let iso;try{iso=jalaliToGregorian(activeJalaliYear+'/'+activeJalaliMonth+'/'+day)}catch(_){break}
  const isToday=today&&today.year===activeJalaliYear&&today.month===activeJalaliMonth&&today.day===day;
  const isSelected=selected&&selected.year===activeJalaliYear&&selected.month===activeJalaliMonth&&selected.day===day;
  html+='<button type="button" class="jalali-picker-day'+(isToday?' today':'')+(isSelected?' selected':'')+'" data-jp-day="'+day+'">'+faNum(day)+'</button>';
 }
 html+='</div><div class="jalali-picker-foot"><button type="button" class="btn ghost small" data-jp-today>امروز</button><button type="button" class="btn secondary small" data-jp-close>بستن</button></div></div></div>';
 root.innerHTML=html;root.classList.remove('hidden');
}
function openJalaliPicker(input){
 activeJalaliInput=input;const p=parseJalaliDate(input.value)||parseJalaliDate(todayJalali());activeJalaliYear=p.year;activeJalaliMonth=p.month;renderJalaliPicker();
}
function shiftJalaliPicker(delta){activeJalaliMonth+=delta;if(activeJalaliMonth<1){activeJalaliMonth=12;activeJalaliYear--}else if(activeJalaliMonth>12){activeJalaliMonth=1;activeJalaliYear++}renderJalaliPicker()}
function field(name,label,type='text',opts={}){let req=opts.required?'required':'';let val=opts.value??'';if(type==='number'){const isMoney=/مبلغ|amount|gross|discount|claim|net|payout/i.test(name+' '+label);return `<div class="field ${opts.wide?'wide':''}"><label>${label}</label><input name="${name}" type="text" inputmode="decimal" data-number-input="1" ${isMoney?'data-money-input="1"':''} value="${esc(val)}" ${req} ${opts.step?'step="'+opts.step+'"':''} ${opts.min!==undefined?'min="'+opts.min+'"':''} ${opts.max!==undefined?'max="'+opts.max+'"':''} placeholder="${esc(opts.placeholder||'')}"></div>`}if(type==='jalali')return `<div class="field jalali-field ${opts.wide?'wide':''}"><label>${label} (شمسی)</label><div class="jalali-input-wrap"><input name="${name}" type="text" inputmode="none" autocomplete="off" placeholder="انتخاب تاریخ" value="${esc(val||todayJalali())}" readonly ${req}><button type="button" class="btn secondary jalali-picker-btn" aria-label="باز کردن تقویم شمسی" title="انتخاب از تقویم">▦</button></div></div>`;if(type==='select')return `<div class="field ${opts.wide?'wide':''}"><label>${label}</label><select name="${name}" ${req}>${(opts.options||[]).map(o=>`<option value="${esc(o.value)}" ${String(o.value)===String(val)?'selected':''}>${esc(o.label)}</option>`).join('')}</select></div>`;if(type==='textarea')return `<div class="field ${opts.wide?'wide':''}"><label>${label}</label><textarea name="${name}" ${req}>${esc(val)}</textarea></div>`;return `<div class="field ${opts.wide?'wide':''}"><label>${label}</label><input name="${name}" type="${type}" value="${esc(val)}" ${req} ${opts.step?'step="'+opts.step+'"':''} ${opts.min!==undefined?'min="'+opts.min+'"':''} placeholder="${esc(opts.placeholder||'')}"></div>`}
function fval(fd,k){const v=fd.get(k);return v===''?null:v}
const pageDomCache=Object.create(null);
let pageLoadToken=0;
function setSyncStatus(state,message){
 const el=$('syncStatus');if(!el)return;
 el.className='sync-status '+(state==='loading'?'is-loading':state==='ready'?'is-ready':'is-error');
 el.textContent=message;
}
async function go(page){
 const allowed=navItems.some(x=>x[0]===page&&x[3].includes(profile?.role));if(!allowed)page=profile?.role==='doctor'?'patients':'dashboard';
 const root=$('pageContent'),previous=currentPage,token=++pageLoadToken;
 if(previous&&previous!==page&&root.childNodes.length&&!root.querySelector('.page-loading')){
  const fragment=document.createDocumentFragment();
  while(root.firstChild)fragment.appendChild(root.firstChild);
  pageDomCache[previous]=fragment;
 }
 currentPage=page;renderNav();
 if(pageDomCache[page]){
  root.replaceChildren(pageDomCache[page]);
  delete pageDomCache[page];
 }else if(!root.childNodes.length){
  root.innerHTML='<div class="panel page-loading">در حال دریافت اطلاعات…</div>';
 }
 setSyncStatus('loading','در حال به‌روزرسانی…');
 try{
  if(page==='dashboard')await dashboard();
  else if(page==='patients')await patientsPage();
  else if(page==='doctors')await doctorsPage();
  else if(page==='services')await servicesPage();
  else if(page==='treatments')await treatmentsPage();
  else if(page==='invoices')await invoicesPage();
  else if(page==='installments')await installmentsPage();
  else if(page==='appointments')await appointmentsPage();
  else if(page==='insurance')await insurancePage();
  else if(page==='expenses')await expensesPage();
  else if(page==='ledger')await ledgerPage();
  else if(page==='users')await usersPage();
  else if(page==='backup')await backupPage();
  if(token===pageLoadToken&&currentPage===page){setSyncStatus('ready','به هنگام ✓');renderNav()}
 }catch(e){
  if(token===pageLoadToken&&currentPage===page){
   root.innerHTML=head('خطا در بارگذاری','')+`<div class="notice">${esc(friendlyError(e))}</div><button class="btn" onclick="go('${page}')">تلاش دوباره</button>`;
   setSyncStatus('error','به‌روزرسانی ناموفق');
   renderNav();
  }
 }
}
const JMONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const jFmt=new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn',{year:'numeric',month:'numeric',day:'numeric'});
function jParts(d){const o={};jFmt.formatToParts(d).forEach(x=>{if(x.type!=='literal')o[x.type]=Number(x.value)});if(!Number.isFinite(o.year)){const p=jFmt.formatToParts(d);const y=p.find(x=>x.type==='relatedYear')?.value||p.find(x=>x.type==='yearName')?.value||'';const m=String(y).match(/[0-9]{3,4}/);if(m)o.year=Number(m[0])}return o}
function dashMonthKey(d){const x=/^\d{4}-\d{2}-\d{2}$/.test(String(d))?new Date(d+'T12:00:00'):new Date(d);if(isNaN(x))return '';const p=jParts(x);return p.year+'-'+String(p.month).padStart(2,'0')}
function dashMonths(){const a=[];let {year:y,month:m}=jParts(new Date());for(let i=0;i<6;i++){a.unshift({key:y+'-'+String(m).padStart(2,'0'),label:JMONTHS[m-1]});m--;if(m<1){m=12;y--}}return a}
function dashChart(title,series){const ms=dashMonths(),mx=Math.max(1,...series.flatMap(s=>ms.map(m=>Number(s.values[m.key]||0))));const compact=n=>new Intl.NumberFormat('fa-IR',{notation:'compact',maximumFractionDigits:1}).format(Number(n||0));const leg=series.map(s=>'<span><i class="dash-dot" style="background:'+s.color+'"></i>'+esc(s.label)+'</span>').join('');const bars=ms.map(m=>'<div class="dash-month">'+series.map(s=>{const v=Number(s.values[m.key]||0),h=v?Math.max(3,Math.round(v/mx*100)):0;return '<div style="flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px"><span style="font-size:10px;line-height:1.2;color:var(--ink);white-space:nowrap">'+(v?esc(compact(v)):'')+'</span><div class="dash-bar" title="'+esc(s.label)+' · '+esc(m.label)+': '+money(v)+'" style="width:min(70%,26px);height:'+h+'%;min-height:'+(v?3:0)+'px;background:'+s.color+'"></div></div>'}).join('')+'</div>').join('');return panel(title,'<div class="dash-legend">'+leg+'</div><div class="dash-chart" style="height:205px">'+bars+'</div><div style="display:flex;gap:10px">'+ms.map(m=>'<div class="dash-label" style="flex:1">'+esc(m.label)+'</div>').join('')+'</div>')}
function computeInsuranceOutstanding(claims,alloc,filterIds=null){
 const relevantClaims=filterIds?claims.filter(x=>filterIds.has(x.treatment_id)):claims;
 const paid={};
 alloc.forEach(a=>{
  if(filterIds&&!filterIds.has(a.treatment_id))return;
  paid[a.treatment_id]=(paid[a.treatment_id]||0)+Number(a.amount||0);
 });
 const open=relevantClaims.map(x=>Object.assign({},x,{remaining:Math.max(0,Number(x.requested_amount||0)-(paid[x.treatment_id]||0))})).filter(x=>x.remaining>0);
 const due=open.reduce((sum,x)=>sum+x.remaining,0),by={};
 open.forEach(x=>{const n=x.insurance_company_name||'نامشخص';by[n]=(by[n]||0)+x.remaining});
 return {open,due,by};
}
async function dashboard(){
 const ms=dashMonths(),keys=new Set(ms.map(m=>m.key));
 if(profile.role==='doctor'){
  const results=await Promise.all([sb.rpc('get_my_treatments'),sb.rpc('get_my_doctor_ledger'),query('insurance_claims','id,treatment_id,requested_amount,approved_amount,status,created_at,insurance_company_name'),sb.rpc('get_my_insurance_receipts')]);
  if(results[0].error)throw results[0].error;if(results[3].error)throw results[3].error;
  const ts=results[0].data||[],ledger=results[1].data||[],claims=results[2],alloc=results[3].data||[],ids=new Set(ts.map(t=>t.id)),inc={};ms.forEach(m=>inc[m.key]=0);
  ledger.forEach(x=>{const k=dashMonthKey(x.created_at);if(keys.has(k))inc[k]+=Number(x.doctor_amount||0)});
  const {open,due,by}=computeInsuranceOutstanding(claims,alloc,ids);
  const total=ledger.reduce((sum,x)=>sum+Number(x.doctor_amount||0),0);
  const rows=open.map(x=>'<tr><td>'+esc(x.insurance_company_name||'—')+'</td><td>'+money(x.requested_amount)+'</td><td>'+money(Number(x.requested_amount)-x.remaining)+'</td><td>'+money(x.remaining)+'</td></tr>').join('');
  $('pageContent').innerHTML=head('داشبورد پزشک','گزارش مالی و مطالبات مربوط به درمان‌های خودتان.')+
   '<div class="dash-statline"><div class="stat"><small>درآمد سهم شما</small><strong>'+money(total)+'</strong><em>بر اساس مبالغ وصول‌شده</em></div><div class="stat"><small>طلب باز از بیمه‌ها</small><strong>'+money(due)+'</strong><em>'+faNum(open.length)+' مطالبه باز</em></div><div class="stat"><small>درمان‌های شما</small><strong>'+faNum(ts.length)+'</strong><em>درمان تخصیص‌یافته</em></div></div>'+
   '<div class="grid2">'+dashChart('نمودار درآمد ماهانه شما',[{label:'سهم وصول‌شده پزشک',color:'#17645b',values:inc}])+panel('طلب از شرکت‌های بیمه',Object.keys(by).length?table(['شرکت بیمه','مانده طلب'],Object.entries(by).map(([n,v])=>'<tr><td>'+esc(n)+'</td><td>'+money(v)+'</td></tr>').join('')):'<div class="empty">طلب بازی از بیمه ثبت نشده است.</div>')+'</div>'+
   panel('جزئیات مطالبات بیمه',table(['شرکت بیمه','مبلغ مطالبه','وصول‌شده','مانده طلب'],rows))+
   panel('درمان‌های من',table(['تاریخ','شرح درمان','وضعیت'],ts.map(t=>'<tr><td>'+dateFa(t.treatment_date)+'</td><td>'+esc(t.description||'—')+'</td><td><span class="pill">'+esc(t.status)+'</span></td></tr>').join('')))+
   '<div class="notice">هزینه‌های شخصی پزشک در ساختار فعلی سامانه ثبت نمی‌شود؛ بنابراین عدد هزینه نمایش داده نمی‌شود. درآمد و مطالبات فقط مربوط به درمان‌های خودتان است.</div>';
  return;
 }
 const results=await Promise.all([query('patients','id'),query('doctors','id'),query('treatments','id'),query('invoices','id,total_amount,status'),sb.from('payments').select('amount,payer_type,received_at').eq('transaction_type','receipt'),profile.role==='manager'?query('clinic_expenses','amount,expense_date'):Promise.resolve([]),query('insurance_claims','id,treatment_id,requested_amount,approved_amount,status,created_at,insurance_company_name'),sb.from('payments').select('payer_type,allocations').eq('payer_type','insurance').eq('transaction_type','receipt'),profile.role==='manager'?query('cash_transactions','transaction_type,amount,transaction_date,source_type'):Promise.resolve([])]);
 if(results[7].error)throw results[7].error;
 const p=results[0],d=results[1],t=results[2],inv=results[3],py=results[4].data||[],ex=results[5],claims=results[6],cash=results[8]||[],alloc=(results[7].data||[]).flatMap(x=>(x.allocations||[]).map(a=>({treatment_id:a.treatment_id,amount:a.amount})));
 const totalIn=py.reduce((s,x)=>s+Number(x.amount||0),0)+cash.filter(x=>x.transaction_type==='receipt'&&x.source_type!=='treatment_credit').reduce((s,x)=>s+Number(x.amount||0),0),totalEx=ex.reduce((s,x)=>s+Number(x.amount||0),0)+cash.filter(x=>x.transaction_type==='payment').reduce((s,x)=>s+Number(x.amount||0),0),inc={},cost={};ms.forEach(m=>{inc[m.key]=0;cost[m.key]=0});
 py.forEach(x=>{const k=dashMonthKey(x.received_at);if(keys.has(k))inc[k]+=Number(x.amount||0)});ex.forEach(x=>{const k=dashMonthKey(x.expense_date);if(keys.has(k))cost[k]+=Number(x.amount||0)});cash.filter(x=>x.source_type!=='treatment_credit').forEach(x=>{const k=dashMonthKey(x.transaction_date);if(keys.has(k)){if(x.transaction_type==='receipt')inc[k]+=Number(x.amount||0);else if(x.transaction_type==='payment')cost[k]+=Number(x.amount||0)}});
 const {open,due,by}=computeInsuranceOutstanding(claims,alloc);
 const rows=open.map(x=>'<tr><td>'+esc(x.insurance_company_name||'—')+'</td><td>'+money(x.requested_amount)+'</td><td>'+money(x.approved_amount)+'</td><td>'+money(Number(x.requested_amount)-x.remaining)+'</td><td>'+money(x.remaining)+'</td><td><span class="pill">'+esc(statusFa(x.status))+'</span></td></tr>').join('');
 $('pageContent').innerHTML=head('داشبورد مدیر','نمای کلی عملکرد مالی و مطالبات کلینیک')+
  '<div class="cards"><div class="stat"><small>تعداد بیماران</small><strong>'+faNum(p.length)+'</strong><em>پرونده ثبت‌شده</em></div><div class="stat"><small>پزشکان</small><strong>'+faNum(d.length)+'</strong><em>تعریف‌شده در سامانه</em></div><div class="stat"><small>درمان‌ها</small><strong>'+faNum(t.length)+'</strong><em>ثبت‌شده</em></div><div class="stat"><small>فاکتورهای باز</small><strong>'+faNum(inv.filter(x=>x.status!=='paid').length)+'</strong><em>نیازمند پیگیری</em></div></div>'+
  '<div class="dash-statline"><div class="stat"><small>کل دریافت‌ها</small><strong>'+money(totalIn)+'</strong><em>دریافت از بیمار، بیمه و سایر دریافت‌ها</em></div>'+(profile.role==='manager'?'<div class="stat"><small>کل هزینه‌ها</small><strong>'+money(totalEx)+'</strong><em>هزینه‌ها و پرداخت‌های ثبت‌شده کلینیک</em></div>':'')+'<div class="stat"><small>مانده طلب از بیمه‌ها</small><strong>'+money(due)+'</strong><em>'+faNum(open.length)+' مطالبه باز</em></div></div>'+
  '<div class="grid2">'+dashChart(profile.role==='manager'?'نمودار ماهانه درآمد و هزینه':'نمودار ماهانه دریافت‌ها',[{label:'درآمد / دریافت',color:'#17645b',values:inc}].concat(profile.role==='manager'?[{label:'هزینه',color:'#c56a55',values:cost}]:[]))+panel('طلب از شرکت‌های بیمه',Object.keys(by).length?table(['شرکت بیمه','مانده طلب'],Object.entries(by).map(([n,v])=>'<tr><td>'+esc(n)+'</td><td>'+money(v)+'</td></tr>').join('')):'<div class="empty">طلب بازی از بیمه ثبت نشده است.</div>')+'</div>'+
  panel('جزئیات مطالبات بیمه',table(['شرکت بیمه','مبلغ مطالبه','تأیید بیمه','وصول‌شده','مانده طلب','وضعیت'],rows))+
  '<div class="notice">مبالغ به تومان هستند. درآمد بر اساس دریافت‌های ثبت‌شده و هزینه‌ها بر اساس هزینه‌های ثبت‌شده کلینیک محاسبه می‌شوند.</div>';
}
async function patientsPage(){
 const isDoctor=profile.role==='doctor',canSeeCredits=profile.role==='manager';
 const [data,insuranceCompanies,creditRows]=await Promise.all([query('patients','*',{order:'created_at'}),query('insurance_companies','id,name'),canSeeCredits?query('patient_unapplied_credits','*'):Promise.resolve([])]);cache.patients=data;cache.insuranceCompanies=insuranceCompanies;
 let balances=[];
 if(!isDoctor)balances=await query('patient_invoice_balances','*');
 const insuranceName=id=>insuranceCompanies.find(i=>i.id===id)?.name||'—';
 const rows=data.map(x=>{
  const due=isDoctor?null:balances.filter(b=>b.patient_id===x.id).reduce((sum,b)=>sum+Number(b.patient_balance||0),0);
  const credit=canSeeCredits?(creditRows||[]).filter(v=>v.patient_id===x.id).reduce((sum,v)=>sum+Number(v.credit_balance||0),0):null;
  return `<tr data-open-patient="${x.id}" style="cursor:pointer" title="برای مشاهده سوابق درمانی انتخاب کنید"><td>${esc(x.full_name)}</td><td>${esc(x.phone||'—')}</td><td>${esc(x.national_code||'—')}</td><td>${esc(insuranceName(x.primary_insurance_id))}</td><td>${esc(insuranceName(x.supplementary_insurance_id))}</td>${isDoctor?'':`<td>${money(due)}</td>${canSeeCredits?`<td>${money(credit)}</td>`:''}`}<td>${dateFa(x.created_at)}</td><td><button class="btn secondary small" data-open-patient="${x.id}">پرونده</button>${isDoctor?'':` <button class="btn ghost small" data-edit-patient="${x.id}">ویرایش</button>`}</td></tr>`;
 }).join('');
 const headers=isDoctor?['نام بیمار','تلفن','کد ملی','بیمه اصلی','بیمه تکمیلی','تاریخ ثبت','پرونده']:['نام بیمار','تلفن','کد ملی','بیمه اصلی','بیمه تکمیلی','مانده بدهی',...(canSeeCredits?['بستانکاری']:[]),'تاریخ ثبت','عملیات'];
 $('pageContent').innerHTML=head('پرونده بیماران',isDoctor?'پرونده بیماران تخصیص‌یافته به شما و سوابق درمانی آن‌ها.':'پرونده، سوابق پزشکی، مانده بدهی و بستانکاری هر بیمار.',isDoctor?'':`<button class="btn" id="addPatient">＋ بیمار جدید</button>`)+panel('فهرست بیماران',table(headers,rows),`<input class="search" id="tableSearch" placeholder="جستجوی نام، بخشی از نام، کد ملی یا تلفن…">`);
 if(!isDoctor)$('addPatient').onclick=()=>patientModal();
 const openFile=id=>{openPatientFile(id).catch(err=>{console.error('openPatientFile failed:',err);alert('خطا در باز کردن پرونده: '+friendlyError(err));});};
 document.querySelectorAll('#pageContent tr[data-open-patient]').forEach(row=>{
  const id=row.getAttribute('data-open-patient');
  row.onclick=()=>openFile(id);
  const openBtn=row.querySelector('button[data-open-patient]');
  if(openBtn)openBtn.onclick=e=>{e.preventDefault();e.stopPropagation();openFile(id);};
  const editBtn=row.querySelector('button[data-edit-patient]');
  if(editBtn)editBtn.onclick=e=>{e.preventDefault();e.stopPropagation();const item=(cache.patients||[]).find(x=>x.id===id);if(item)patientModal(item);};
 });
 bindSearch();
}
const RADIOLOGY_HANDLE_DB='atadent-local-handles';
const RADIOLOGY_DEVICE_KEY='atadent-radiology-device-id';
function getRadiologyDeviceId(){
 let id=localStorage.getItem(RADIOLOGY_DEVICE_KEY);
 if(!id){id=crypto.randomUUID?crypto.randomUUID():'dev-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);localStorage.setItem(RADIOLOGY_DEVICE_KEY,id)}
 return id;
}
function openRadiologyHandleDB(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(RADIOLOGY_HANDLE_DB,2);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('handles'))db.createObjectStore('handles');if(!db.objectStoreNames.contains('files'))db.createObjectStore('files')};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error('ذخیره تنظیم پوشه ممکن نشد.'));
 });
}
async function getSavedRadiologyParent(){
 const db=await openRadiologyHandleDB();
 return new Promise((resolve,reject)=>{
  const request=db.transaction('handles','readonly').objectStore('handles').get('radiology-parent');
  request.onsuccess=()=>{db.close();resolve(request.result||null)};
  request.onerror=()=>{db.close();reject(request.error)};
 });
}
async function saveRadiologyParent(handle){
 const db=await openRadiologyHandleDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('handles','readwrite');tx.objectStore('handles').put(handle,'radiology-parent');
  tx.oncomplete=()=>{db.close();resolve()};
  tx.onerror=()=>{db.close();reject(tx.error||new Error('ذخیره پوشه انتخاب‌شده ناموفق بود.'))};
 });
}
async function getRadiologyParent(){
 const handle=await getSavedRadiologyParent();if(!handle)return null;
 try{let permission=await handle.queryPermission({mode:'readwrite'});if(permission!=='granted')permission=await handle.requestPermission({mode:'readwrite'});return permission==='granted'?handle:null}catch(_){return null}
}
async function chooseRadiologyParent(){
 if(!('showDirectoryPicker' in window))return null;
 const selected=await window.showDirectoryPicker({id:'atadent-radiology',mode:'readwrite'});
 let handle=selected;
 if(selected.name.toLowerCase()!=='atadent'){try{handle=await selected.getDirectoryHandle('Atadent')}catch(_){handle=await selected.getDirectoryHandle('Atadent',{create:true})}}
 await saveRadiologyParent(handle);return handle;
}
function radiologyPatientFolderName(patientId){return 'Patient_'+String(patientId)}
async function storeRadiologyBlob(deviceId,path,file){
 const db=await openRadiologyHandleDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('files','readwrite');
  tx.objectStore('files').put({blob:file,file_name:file.name||'radiology-image',type:file.type||'image/jpeg',saved_at:new Date().toISOString()},deviceId+'|'+path);
  tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error||new Error('ذخیره تصویر روی همین دستگاه ناموفق بود.'))};
 });
}
async function readRadiologyBlob(deviceId,path){
 const db=await openRadiologyHandleDB();
 return new Promise((resolve,reject)=>{
  const request=db.transaction('files','readonly').objectStore('files').get(deviceId+'|'+path);
  request.onsuccess=()=>{const value=request.result;db.close();resolve(value||null)};
  request.onerror=()=>{db.close();reject(request.error)};
 });
}
async function saveRadiologyLocalFile(patient,file){
 if(!patient.id)throw new Error('شناسه بیمار معتبر نیست.');
 if(!file.type.startsWith('image/'))throw new Error('فقط فایل تصویری قابل انتخاب است.');
 if(file.size>10*1024*1024)throw new Error('حجم تصویر نباید بیشتر از ۱۰ مگابایت باشد.');
 const deviceId=getRadiologyDeviceId(),safe=String(file.name||'radiology-image').replace(/[^a-zA-Z0-9._-]/g,'_');
 const fileName=Date.now()+'-'+safe,relativePath=radiologyPatientFolderName(patient.id)+'/'+fileName;
 const parent=await getRadiologyParent();
 if(parent){
  const patientDir=await parent.getDirectoryHandle(radiologyPatientFolderName(patient.id),{create:true});
  const fileHandle=await patientDir.getFileHandle(fileName,{create:true}),writable=await fileHandle.createWritable();
  await writable.write(file);await writable.close();
  return {file_name:file.name||safe,relative_path:relativePath,device_id:deviceId,storage_backend:'device-folder'};
 }
 await storeRadiologyBlob(deviceId,relativePath,file);
 return {file_name:file.name||safe,relative_path:relativePath,device_id:deviceId,storage_backend:'device-indexeddb'};
}
function showRadiologyImage(url,title,revokeUrl=false){
 const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;gap:12px';
 const bar=document.createElement('div');bar.style.cssText='width:min(100%,1100px);display:flex;justify-content:space-between;align-items:center;color:white;gap:12px';
 const label=document.createElement('strong');label.textContent=title||'تصویر رادیولوژی';
 const close=document.createElement('button');close.className='btn';close.textContent='بستن';close.onclick=()=>{overlay.remove();if(revokeUrl)URL.revokeObjectURL(url)};
 const img=document.createElement('img');img.src=url;img.alt=title||'تصویر رادیولوژی';img.style.cssText='max-width:100%;max-height:calc(100dvh - 90px);object-fit:contain;background:white;border-radius:8px';
 bar.append(label,close);overlay.append(bar,img);overlay.onclick=e=>{if(e.target===overlay)close.click()};document.body.appendChild(overlay);
}
async function openRadiologyLocalFile(item){
 if(item.storage_backend==='cloud'||(!item.storage_backend&&String(item.relative_path||'').split('/')[0]?.length===36)){
  const {data,error}=await sb.storage.from('patient-radiology').createSignedUrl(item.relative_path,300);if(error)throw error;
  showRadiologyImage(data.signedUrl,item.title||item.file_name,false);return;
 }
 const deviceId=getRadiologyDeviceId();
 if(!item.device_id||item.device_id!==deviceId)throw new Error('این عکس روی دستگاه دیگری ذخیره شده است و از این دستگاه قابل مشاهده نیست.');
 let blob=null;
 if(item.storage_backend==='device-folder'){
  const parent=await getRadiologyParent();
  if(!parent)throw new Error('پوشه تصاویر این دستگاه در دسترس نیست. از گزینه «انتخاب پوشه تصاویر» همان پوشه Atadent را دوباره معرفی کنید.');
  const parts=String(item.relative_path||'').split('/');if(parts.length!==2)throw new Error('مسیر ثبت‌شده تصویر معتبر نیست.');
  const dir=await parent.getDirectoryHandle(parts[0]),handle=await dir.getFileHandle(parts[1]);blob=await handle.getFile();
 }else{
  const saved=await readRadiologyBlob(deviceId,item.relative_path);blob=saved?.blob||null;
 }
 if(!blob)throw new Error('فایل تصویر در محل ذخیره‌سازی این دستگاه پیدا نشد.');
 showRadiologyImage(URL.createObjectURL(blob),item.title||item.file_name,true);
}
async function importRadiologyPatientFolder(patient,handle){
 const deviceId=getRadiologyDeviceId();let dir;
 try{dir=await handle.getDirectoryHandle(radiologyPatientFolderName(patient.id))}catch(_){return 0}
 const {data:existing,error}=await sb.from('patient_radiology').select('relative_path,device_id').eq('patient_id',patient.id).eq('device_id',deviceId);if(error)throw error;
 const known=new Set((existing||[]).map(x=>x.relative_path));let added=0;
 for await(const [name,entry] of dir.entries()){
  if(entry.kind!=='file'||! /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(name))continue;
  const path=radiologyPatientFolderName(patient.id)+'/'+name;if(known.has(path))continue;
  const r=await sb.from('patient_radiology').insert({patient_id:patient.id,source_type:'uploaded',title:name,file_name:name,relative_path:path,device_id:deviceId,storage_backend:'device-folder',created_by:currentUser.id});if(r.error)throw r.error;added++;
 }
 return added;
}
async function openPatientFile(id){
 const p=(cache.patients||[]).find(x=>x.id===id);if(!p){alert('اطلاعات بیمار در حافظه صفحه پیدا نشد. صفحه بیماران را تازه‌سازی کنید.');return;}
 const root=$('modalRoot'),close=()=>root.innerHTML='';
 const clinical=[
  ['حساسیت‌های غذایی',p.food_allergies],['حساسیت‌های دارویی',p.drug_allergies],
  ['بیماری‌های زمینه‌ای',p.underlying_conditions],['سوابق جراحی',p.surgery_history],
  ['داروهای مصرفی',p.current_medications]
 ];
 const clinicalHtml=clinical.map(([label,value])=>'<div class="field"><label>'+label+'</label><div class="notice">'+esc(value||'ثبت نشده')+'</div></div>').join('');
 const canManage=profile.role!=='doctor';
 root.innerHTML=`<div class="modalback" id="patientFileBack"><div class="modal" style="width:min(900px,100%)"><div class="modalhead"><h3>پرونده الکترونیک · ${esc(p.full_name)}</h3><button class="close" id="patientFileClose">✕</button></div><div class="cards"><div class="stat"><small>شماره تماس</small><strong style="font-size:15px">${esc(p.phone||'—')}</strong></div><div class="stat"><small>کد ملی</small><strong style="font-size:15px">${esc(p.national_code||'—')}</strong></div></div><section class="panel"><div class="panelhead"><h3>اطلاعات پزشکی</h3>${canManage?'<button class="btn secondary small" id="editPatientMedical">ویرایش اطلاعات</button>':''}</div><div class="formgrid">${clinicalHtml}</div></section><section class="panel"><div class="panelhead"><h3>تصاویر رادیولوژی</h3><div class="actions">${canManage?'<button class="btn small" id="radAddMenu">＋ افزودن تصویر / لینک</button>':''}</div></div><input id="radFileInput" type="file" accept="image/*" multiple hidden><div id="radAddChoices" class="actions hidden" style="justify-content:flex-start;margin:10px 0"><button class="btn secondary small" id="radUploadChoice">انتخاب عکس از دستگاه</button><button class="btn secondary small" id="radLinkChoice">افزودن لینک تصویر</button></div><div id="radList" class="empty">در حال دریافت تصاویر…</div><p class="muted" style="font-size:11px">عکس‌ها در پوشه Atadent و پوشه اختصاصی شناسه هر بیمار، روی همین دستگاه ذخیره می‌شوند. در مرورگرهایی که انتخاب پوشه واقعی ندارند، ذخیره‌سازی محلی امن همین دستگاه استفاده می‌شود.</p></section><section class="panel"><div class="panelhead"><h3>یادداشت پرونده</h3></div><p>${esc(p.notes||'ثبت نشده')}</p></section><section class="panel"><div class="panelhead"><h3>تاریخچه مراجعات و خدمات</h3></div><div id="patientTreatmentsContent" class="empty">در حال دریافت سوابق…</div></section><div id="patientFileError" class="msg error" style="display:none"></div><div class="actions" style="justify-content:flex-end"><button class="btn ghost" id="patientFileClose2">بستن</button></div></div></div>`;
 $('patientFileClose').onclick=close;$('patientFileClose2').onclick=close;$('patientFileBack').onclick=e=>{if(e.target.id==='patientFileBack')close()};
 if(canManage){
  $('editPatientMedical').onclick=()=>patientModal(p);
  $('radAddMenu').onclick=()=> $('radAddChoices').classList.toggle('hidden');
  $('radLinkChoice').onclick=()=>{
   $('radAddChoices').classList.add('hidden');
   openModal('افزودن لینک رادیولوژی',`<div class="formgrid">${field('title','عنوان یا توضیح تصویر','text',{wide:true})}${field('external_url','لینک تصویر','url',{required:true,wide:true,attrs:'dir="ltr" placeholder="https://..."'})}</div>`,async fd=>{
    const url=fd.get('external_url').trim();if(!(url.startsWith('https://')||url.startsWith('http://')))throw new Error('لینک باید با https:// یا http:// شروع شود.');
    const r=await sb.from('patient_radiology').insert({patient_id:id,source_type:'link',title:fval(fd,'title'),external_url:url,created_by:currentUser.id});if(r.error)throw r.error;
   },'ثبت لینک');
  };
  $('radUploadChoice').onclick=async()=>{
   $('radAddChoices').classList.add('hidden');
   try{
    let handle=await getRadiologyParent();
    if(!handle&&'showDirectoryPicker' in window){
     handle=await chooseRadiologyParent();
     if(!handle)throw new Error('برای ادامه، پوشه ذخیره عکس‌ها را از بخش بیشتر ← مدیریت انتخاب کنید.');
    }else if(!handle&&!localStorage.getItem('atadent-radiology-local-fallback-notice')){
     localStorage.setItem('atadent-radiology-local-fallback-notice','1');
     alert('این مرورگر انتخاب پوشه واقعی را پشتیبانی نمی‌کند. عکس‌ها در حافظه محلی امن همین دستگاه ذخیره می‌شوند.');
    }
    $('radFileInput').click();
   }catch(err){if(err?.name!=='AbortError')alert(friendlyError(err))}
  };
  $('radFileInput').onchange=async e=>{
   const files=[...(e.target.files||[])];if(!files.length)return;
   try{
    for(const file of files){
     const saved=await saveRadiologyLocalFile(p,file);
     const r=await sb.from('patient_radiology').insert({patient_id:id,source_type:'uploaded',title:file.name,file_name:saved.file_name,relative_path:saved.relative_path,device_id:saved.device_id,storage_backend:saved.storage_backend,created_by:currentUser.id});
     if(r.error)throw r.error;
    }
    alert('تصاویر روی همین دستگاه ذخیره و مشخصاتشان در پرونده ثبت شد.');
    await openPatientFile(id);
   }catch(err){if(err?.name!=='AbortError')alert(friendlyError(err))}
   finally{e.target.value=''}
  };
 }
 try{
  const {data:rad,error:radError}=await sb.from('patient_radiology').select('*').eq('patient_id',id).order('created_at',{ascending:false});
  if(radError)throw radError;
  const list=$('radList');
  if(!rad?.length)list.innerHTML='<div class="empty">تصویری ثبت نشده است.</div>';
  else list.innerHTML=table(['عنوان','نوع','محل ذخیره / عملیات','تاریخ',''],rad.map(item=>{
   const local=item.source_type==='uploaded'&&item.storage_backend!=='cloud'&&item.device_id===getRadiologyDeviceId();
   const kind=item.source_type==='link'?'لینک اینترنتی':item.storage_backend==='cloud'?'فضای ابری (تصاویر قبلی)':local?'همین دستگاه':'دستگاه دیگر';
   return '<tr><td>'+esc(item.title||item.file_name||'تصویر')+'</td><td>'+kind+'</td><td>'+(item.source_type==='link'?'<a href="'+esc(item.external_url)+'" target="_blank" rel="noopener">بازکردن تصویر</a>':'<span dir="ltr">'+esc(item.relative_path||'')+'</span> <button class="btn secondary small" data-rad-open="'+esc(item.id)+'">بازکردن</button>')+'</td><td>'+dateFa(item.created_at)+'</td><td>'+(canManage?'<button class="btn danger small" data-rad-delete="'+esc(item.id)+'">حذف</button>':'')+'</td></tr>';
  }).join(''));
  list.querySelectorAll('[data-rad-open]').forEach(b=>b.onclick=async()=>{const item=rad.find(x=>x.id===b.dataset.radOpen);try{await openRadiologyLocalFile(item)}catch(err){if(err?.name!=='AbortError')alert(friendlyError(err))}});
  list.querySelectorAll('[data-rad-delete]').forEach(b=>b.onclick=async()=>{const item=rad.find(x=>x.id===b.dataset.radDelete);if(!item||!confirm('این نشانی از پرونده بیمار حذف شود؟ فایل اصلی از پوشه دستگاه پاک نمی‌شود.'))return;const r=await sb.from('patient_radiology').delete().eq('id',item.id);if(r.error)alert(friendlyError(r.error));else await openPatientFile(id)});
 }catch(err){const box=$('radList');if(box)box.textContent='دریافت تصاویر با خطا روبه‌رو شد: '+friendlyError(err)}
 try{
  let treatments=[];
  if(profile.role==='doctor'){const r=await sb.rpc('get_my_treatments');if(r.error)throw r.error;treatments=(r.data||[]).filter(t=>t.patient_id===id)}
  else treatments=await query('treatments','*',{order:'treatment_date'});
  treatments=treatments.filter(t=>t.patient_id===id).sort((a,b)=>new Date(b.treatment_date)-new Date(a.treatment_date));
  const [doctors,services]=await Promise.all([query('doctors','id,full_name'),query('services','id,title')]);
  const rows=treatments.map(t=>`<tr><td>${dateFa(t.treatment_date)}</td><td>${esc(doctors.find(d=>d.id===t.doctor_id)?.full_name||'—')}</td><td>${esc(services.find(x=>x.id===t.service_id)?.title||t.description||'—')}</td><td>${esc(t.description||'—')}</td>${profile.role==='doctor'?'':`<td>${money(t.gross_amount||0)}</td><td>${money(t.discount_amount||0)}</td>`}</tr>`).join('');
  const headers=profile.role==='doctor'?['تاریخ','پزشک','خدمت','شرح']:['تاریخ','پزشک','خدمت','شرح','مبلغ اولیه','تخفیف'];
  $('patientTreatmentsContent').outerHTML=table(headers,rows);
 }catch(err){const box=$('patientFileError');if(box){box.style.display='block';box.textContent='پرونده باز شد، اما دریافت سوابق درمانی با خطا روبه‌رو شد: '+friendlyError(err)}const content=$('patientTreatmentsContent');if(content)content.textContent='سوابق درمانی بارگذاری نشد.'}
}
// Function declaration is already globally available; do not wrap it and recurse.
async function patientModal(x=null){
 const insuranceCompanies=cache.insuranceCompanies||await query('insurance_companies','id,name');
 const insuranceOptions=[{value:'',label:'بدون بیمه'},...insuranceCompanies.map(i=>({value:i.id,label:i.name}))];
 openModal(x?'ویرایش پرونده بیمار':'ثبت بیمار جدید',`<div class="formgrid">${field('full_name','نام و نام خانوادگی','text',{required:true,value:x?.full_name})}${field('phone','شماره تماس','tel',{value:x?.phone})}${field('national_code','کد ملی','text',{value:x?.national_code,attrs:'inputmode="numeric" pattern="[0-9۰-۹٠-٩]*" maxlength="10"'})}${field('gender','جنسیت','select',{value:x?.gender||'',options:[{value:'',label:'انتخاب نشده'},{value:'male',label:'مرد'},{value:'female',label:'زن'}]})}${field('primary_insurance_id','بیمه اصلی','select',{value:x?.primary_insurance_id||'',options:insuranceOptions})}${field('supplementary_insurance_id','بیمه تکمیلی','select',{value:x?.supplementary_insurance_id||'',options:insuranceOptions})}<div class="field wide"><h3 style="margin:8px 0">اطلاعات پزشکی</h3></div>${field('food_allergies','حساسیت‌های غذایی','textarea',{value:x?.food_allergies,wide:true})}${field('drug_allergies','حساسیت‌های دارویی','textarea',{value:x?.drug_allergies,wide:true})}${field('underlying_conditions','بیماری‌های زمینه‌ای','textarea',{value:x?.underlying_conditions,wide:true})}${field('surgery_history','سوابق جراحی','textarea',{value:x?.surgery_history,wide:true})}${field('current_medications','داروهای مصرفی','textarea',{value:x?.current_medications,wide:true})}${field('notes','یادداشت','textarea',{value:x?.notes,wide:true})}</div>`,async fd=>{
  const obj={full_name:fd.get('full_name').trim(),phone:fval(fd,'phone'),national_code:fval(fd,'national_code'),gender:fval(fd,'gender'),primary_insurance_id:fval(fd,'primary_insurance_id')||null,supplementary_insurance_id:fval(fd,'supplementary_insurance_id')||null,food_allergies:fval(fd,'food_allergies'),drug_allergies:fval(fd,'drug_allergies'),underlying_conditions:fval(fd,'underlying_conditions'),surgery_history:fval(fd,'surgery_history'),current_medications:fval(fd,'current_medications'),notes:fval(fd,'notes')};
  const r=x?await sb.from('patients').update(obj).eq('id',x.id):await sb.from('patients').insert({...obj,created_by:currentUser.id});if(r.error)throw r.error;
 });
 const code=$('modalForm').elements.national_code;if(code){code.addEventListener('input',()=>{code.value=code.value.replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^0-9]/g,'').slice(0,10)});}
}
window.editPatient=id=>patientModal(cache.patients.find(x=>x.id===id));
function bindSearch(){const s=$('tableSearch');if(s)s.oninput=()=>{const q=s.value.toLowerCase();document.querySelectorAll('tbody tr').forEach(tr=>tr.style.display=tr.textContent.toLowerCase().includes(q)?'':'none')}}
async function doctorsPage(){
 const [ds,profiles]=await Promise.all([query('doctors','*',{order:'created_at'}),query('profiles','id,full_name,role,is_active')]);cache.doctors=ds;
 const rows=ds.map(d=>`<tr><td>${esc(d.full_name)}</td><td>${esc(d.phone||'—')}</td><td>${esc(d.specialty||'—')}</td><td>${faNum(d.share_percent||0)}٪</td><td>${d.profile_id?esc(profiles.find(p=>p.id===d.profile_id)?.full_name||'متصل'):'بدون حساب ورود'}</td><td><button class="btn ghost small" onclick="editDoctor('${d.id}')">ویرایش</button></td></tr>`).join('');
 $('pageContent').innerHTML=head('پزشکان','درصد سهم ثابت پیش‌فرض هر پزشک؛ در زمان ثبت دریافت قابل ویرایش است.',`<button class="btn" id="addDoctor">＋ پزشک جدید</button>`)+panel('فهرست پزشکان',table(['نام','تلفن','تخصص','درصد سهم پیش‌فرض','حساب کاربری','عملیات'],rows));
 $('addDoctor').onclick=()=>doctorModal(null,profiles);window.editDoctor=id=>doctorModal(ds.find(x=>x.id===id),profiles);
}
function doctorModal(x=null,profiles=[]){
 const linkedElsewhere=(cache.doctors||[]).filter(d=>d.id!==x?.id&&d.profile_id).map(d=>d.profile_id);
 const accountOptions=[{value:'',label:'بدون حساب ورود'},...profiles.filter(p=>p.role==='doctor'&&p.is_active&&(!linkedElsewhere.includes(p.id)||p.id===x?.profile_id)).map(p=>({value:p.id,label:p.full_name||p.id}))];
 openModal(x?'ویرایش پزشک':'تعریف پزشک',`<div class="formgrid">${field('full_name','نام پزشک','text',{required:true,value:x?.full_name})}${field('phone','تلفن','tel',{value:x?.phone})}${field('specialty','تخصص','text',{value:x?.specialty})}${field('profile_id','اتصال حساب ثبت‌نام‌شده','select',{value:x?.profile_id||'',options:accountOptions})}${field('share_percent','درصد سهم پیش‌فرض (%)','number',{required:true,min:0,max:100,step:'0.01',value:x?.share_percent??0})}${field('is_active','وضعیت','select',{value:String(x?.is_active??true),options:[{value:'true',label:'فعال'},{value:'false',label:'غیرفعال'}]})}</div><p class="muted" style="font-size:11px">فقط حساب‌های فعال با نقش پزشک قابل اتصال هستند. پس از اتصال، پزشک فقط درمان‌ها و فاکتورهای مرتبط با خودش را می‌بیند.</p><p class="muted" style="font-size:11px">این درصد برای همه خدمات پزشک یکسان است و هنگام ثبت هر دریافت می‌توان آن را تغییر داد.</p>`,async fd=>{
  const share=Number(fd.get('share_percent'));
  if(!Number.isFinite(share)||share<0||share>100)throw Error('درصد سهم باید بین صفر تا صد باشد.');
  const obj={full_name:fd.get('full_name').trim(),phone:fval(fd,'phone'),specialty:fval(fd,'specialty'),profile_id:fval(fd,'profile_id')||null,share_percent:share,is_active:fd.get('is_active')==='true'};
  const r=x?await sb.from('doctors').update(obj).eq('id',x.id):await sb.from('doctors').insert(obj);
  if(r.error)throw r.error;
 });
}
async function servicesPage(){
 const ds=await query('services','*',{order:'created_at'});cache.services=ds;
 $('pageContent').innerHTML=head('خدمات درمانی','تعریف خدمات و تعرفه پایه.',`<button class="btn" id="addService">＋ خدمت جدید</button>`)+panel('فهرست خدمات',table(['عنوان خدمت','تعرفه پایه','توضیحات','وضعیت',''],ds.map(s=>`<tr><td>${esc(s.title)}</td><td>${money(s.default_price)}</td><td>${esc(s.description||'—')}</td><td>${s.is_active?'فعال':'غیرفعال'}</td><td><button class="btn secondary small" onclick="editService('${s.id}')">ویرایش</button></td></tr>`).join('')));
 $('addService').onclick=()=>serviceModal();window.editService=id=>serviceModal(ds.find(x=>x.id===id));
}
function serviceModal(x=null){openModal(x?'ویرایش خدمت':'تعریف خدمت',`<div class="formgrid">${field('title','عنوان خدمت','text',{required:true,value:x?.title})}${field('default_price','تعرفه پایه (تومان)','number',{required:true,min:0,step:1,value:x?.default_price||0})}${field('description','توضیحات','textarea',{wide:true,value:x?.description})}${field('is_active','وضعیت','select',{value:String(x?.is_active??true),options:[{value:'true',label:'فعال'},{value:'false',label:'غیرفعال'}]})}</div>`,async fd=>{const o={title:fd.get('title').trim(),default_price:Number(fd.get('default_price')),description:fval(fd,'description'),is_active:fd.get('is_active')==='true'};const r=x?await sb.from('services').update(o).eq('id',x.id):await sb.from('services').insert(o);if(r.error)throw r.error})}
async function treatmentsPage(){
 let data=[];
 if(profile.role==='doctor'){const r=await sb.rpc('get_my_treatments');if(r.error)throw r.error;data=r.data||[]}
 else data=await query('treatments','*',{order:'treatment_date'});
 const isDoctor=profile.role==='doctor';
 const [patients,doctors,services,allocations,claims]=await Promise.all([
  query('patients','id,full_name,phone,national_code'),query('doctors','id,full_name,profile_id,share_percent'),query('services','id,title,default_price'),
  isDoctor?Promise.resolve([]):query('payment_allocations','treatment_id'),isDoctor?Promise.resolve([]):query('insurance_claims','treatment_id,requested_amount')
 ]);
 cache.treatments=data;
 const rows=data.map(t=>isDoctor
  ?`<tr><td>${dateFa(t.treatment_date)}</td><td>${esc(patients.find(x=>x.id===t.patient_id)?.full_name||'—')}</td><td>${esc(services.find(x=>x.id===t.service_id)?.title||t.description||'—')}</td><td><span class="pill">${esc(t.status)}</span></td></tr>`
  :`<tr><td>${faNum(t.invoice_number||0)}</td><td>${dateFa(t.treatment_date)}</td><td>${esc(patients.find(x=>x.id===t.patient_id)?.full_name||'—')}</td><td>${esc(doctors.find(x=>x.id===t.doctor_id)?.full_name||'—')}</td><td>${esc(services.find(x=>x.id===t.service_id)?.title||t.description||'—')}</td><td>${money(t.gross_amount)}</td><td>${money(t.discount_amount)}</td><td>${money(t.insurance_share_amount)}</td><td>${money(t.doctor_share_total_amount)}</td><td>${money(t.doctor_share_amount)}</td><td>${money(t.patient_payable_amount)}</td><td>${money(t.patient_balance)}</td><td><span class="pill">${statusFa(t.payment_status)}</span></td><td><button class="btn secondary small" data-edit-treatment="${t.id}">ویرایش</button>${profile.role==='manager'?` <button class="btn danger small" data-delete-treatment="${t.id}">حذف</button>`:''}</td></tr>`).join('');
 $('pageContent').innerHTML=head('درمان‌ها',isDoctor?'ثبت خدمات درمانی پرونده‌های تخصیص‌یافته؛ اطلاعات مالی در دسترس نیست.':'هر خدمت یک ردیف مستقل دارد و ردیف‌های یک فاکتور شماره مشترک دارند.',`<button class="btn" id="addTreatment">＋ ${isDoctor?'ثبت خدمت بیمار':'ثبت درمان'}</button>`)+panel('فهرست درمان‌ها',table(isDoctor?['تاریخ','بیمار','خدمت','وضعیت']:['شماره فاکتور','تاریخ','بیمار','پزشک','خدمت','مبلغ پایه','تخفیف','سهم بیمه','سهم کل پزشک','سهم وصول‌شده پزشک','سهم بیمار','مانده بیمار','وضعیت پرداخت','عملیات'],rows));
 $('addTreatment').onclick=async()=>{try{if(isDoctor)await doctorTreatmentModal(patients,services,doctors.find(d=>d.profile_id===currentUser.id));else await treatmentModal(patients,doctors,services)}catch(e){console.error('Open treatment form failed:',e);alert('فرم ثبت درمان باز نشد: '+friendlyError(e));}};
  if(profile.role==='manager')document.querySelectorAll('[data-delete-treatment]').forEach(b=>b.onclick=async()=>{
   const t=data.find(x=>x.id===b.dataset.deleteTreatment);if(!t)return;
   b.disabled=true;
   try{
    const impactResult=await sb.rpc('get_clinic_treatment_delete_impact',{p_treatment_id:t.id});
    if(impactResult.error)throw impactResult.error;
    const impact=impactResult.data||{};
    const patientAmount=Number(impact.patient_payment_amount||0);
    const patientCount=Number(impact.patient_payment_count||0);
    const ambiguousCount=Number(impact.ambiguous_invoice_payment_count||0);
    let paymentAction='keep_credit';
    if(patientAmount>0||patientCount>0){
     if(ambiguousCount>0 && data.filter(x=>x.invoice_id===t.invoice_id).length>1){
      const keep=confirm('برای این درمان/فاکتور پرداخت بیمار ثبت شده است. بخشی از پرداخت به‌طور دقیق به این درمان تخصیص ندارد.\n\nمبلغ شناسایی‌شده: '+money(patientAmount)+'\n\nبا تأیید، درمان حذف و پرداخت‌ها به‌عنوان بستانکاری بیمار حفظ می‌شوند. حذف پرداخت مبهم مجاز نیست. ادامه می‌دهید؟');
      if(!keep)return;
     }else{
      const keep=confirm('برای این درمان '+money(patientAmount)+' پرداخت بیمار ثبت شده است.\n\nOK: درمان حذف شود و پرداخت به‌عنوان بستانکاری بیمار باقی بماند.\nCancel: انتخاب حذف مبلغ پرداخت مرتبط از سوابق پرداخت بیمار.');
      if(!keep){
       const remove=confirm('مطمئنید مبلغ پرداخت تخصیص‌یافته به همین درمان حذف شود؟ پرداخت‌های مربوط به درمان‌های دیگر دست‌نخورده می‌مانند.');
       if(!remove)return;
       paymentAction='remove_patient_payment';
      }
     }
    }else{
     let msg='این درمان حذف شود؟ این عملیات قابل بازگشت نیست.';
     if(Number(impact.insurance_received_amount||0)>0)msg+='\nدریافتی بیمه به‌عنوان سابقه مالی حفظ و از درمان جدا می‌شود.';
     if(Number(impact.doctor_payout_amount||0)>0||Number(impact.doctor_paid_amount||0)>0)msg+='\nسوابق پرداخت سهم پزشک حفظ می‌شوند.';
     if(!confirm(msg))return;
    }
    const result=await sb.rpc('delete_clinic_treatment',{p_treatment_id:t.id,p_patient_payment_action:paymentAction});
    if(result.error)throw result.error;
    const outcome=result.data||{};
    let done='درمان با موفقیت حذف شد.';
    if(Number(outcome.patient_credit_preserved||0)>0)done+='\nمبلغ '+money(outcome.patient_credit_preserved)+' به‌عنوان بستانکاری بیمار حفظ شد.';
    if(Number(outcome.patient_payment_removed||0)>0)done+='\nمبلغ '+money(outcome.patient_payment_removed)+' از پرداخت‌های مرتبط حذف شد.';
    if(Number(outcome.insurance_receipt_preserved||0)>0)done+='\nدریافتی بیمه حفظ شد.';
    if(Number(outcome.doctor_payout_preserved||0)>0)done+='\nسابقه پرداخت سهم پزشک حفظ شد.';
    alert(done);await treatmentsPage();
   }catch(err){alert(friendlyError(err));b.disabled=false;}
  });
 if(!isDoctor)document.querySelectorAll('[data-edit-treatment]').forEach(b=>b.onclick=()=>editTreatmentModal(data.find(t=>t.id===b.dataset.editTreatment),patients,doctors,services,allocations,claims));
}

async function editTreatmentModal(t,patients,doctors,services,allocations,claims){
 if(!t)return;
 const hasPayments=allocations.some(a=>a.treatment_id===t.id);
 const claim=claims.find(c=>c.treatment_id===t.id);
 const dp=jParts(new Date(t.treatment_date||Date.now()));
 const dateValue=dp.year+'/'+String(dp.month).padStart(2,'0')+'/'+String(dp.day).padStart(2,'0');
 const body=`<div class="notice">ویرایش این خدمت، مبلغ فاکتور و مانده‌ها را از نو محاسبه می‌کند. پرداخت‌های قبلی حذف یا تغییر نمی‌کنند.${hasPayments?'<br><b>به دلیل وجود پرداخت، پزشک انجام‌دهنده قابل تغییر نیست.</b>':''}${claim?'<br>مطالبه بیمه ثبت‌شده حفظ می‌شود و مبلغ آن در این فرم تغییر نمی‌کند.':''}</div>
 <div class="formgrid">
 ${field('service_id','خدمت','select',{required:true,value:t.service_id,options:services.map(x=>({value:x.id,label:x.title}))})}
 ${field('doctor_id','پزشک انجام‌دهنده','select',{required:true,value:t.doctor_id,options:doctors.map(x=>({value:x.id,label:x.full_name}))})}
 ${field('treatment_date','تاریخ انجام خدمت','jalali',{required:true,value:dateValue})}
 ${field('gross_amount','مبلغ واقعی خدمت (تومان)','number',{required:true,min:0,step:1,value:t.gross_amount})}
 ${field('discount_percent','درصد تخفیف','number',{required:true,min:0,max:100,step:0.01,value:t.discount_percent??0})}
 ${field('discount_amount','مبلغ تخفیف (محاسبه‌شده)','number',{value:t.discount_amount,step:1})}
 ${field('doctor_share_percent','درصد سهم پزشک','number',{required:true,min:0,max:100,step:0.01,value:t.doctor_share_percent??0})}
 <div class="field wide"><label>شرح خدمت</label><textarea name="description">${esc(t.description||'')}</textarea></div>
 </div><p class="muted" style="font-size:11px">سهم وصول‌شده پزشک از پرداخت‌های ثبت‌شده محاسبه می‌شود؛ تغییر درصد، سهم کل خدمت را به‌روزرسانی می‌کند.</p>`;
 openModal('ویرایش درمان',body,async fd=>{
  const gross=Number(fd.get('gross_amount')),percent=Number(fd.get('discount_percent')),share=Number(fd.get('doctor_share_percent'));
  if(!Number.isFinite(gross)||gross<0||!Number.isFinite(percent)||percent<0||percent>100||!Number.isFinite(share)||share<0||share>100)throw Error('مبلغ یا درصدهای واردشده معتبر نیستند.');
  const discount=Math.round(gross*percent/100);
  if(claim&&Number(claim.requested_amount||0)>gross-discount)throw Error('مبلغ نهایی نباید از مبلغ مطالبه ثبت‌شده بیمه کمتر شود؛ ابتدا مطالبه بیمه را اصلاح کنید.');
  const doctorId=hasPayments?t.doctor_id:fd.get('doctor_id');
  const update={service_id:fd.get('service_id'),doctor_id:doctorId,treatment_date:new Date(jalaliToGregorian(fd.get('treatment_date'))+'T12:00:00').toISOString(),gross_amount:gross,discount_amount:discount,discount_percent:percent,doctor_share_percent:share,description:fval(fd,'description')};
  const r=await sb.from('treatments').update(update).eq('id',t.id).select('id').single();if(r.error)throw r.error;
  if(!hasPayments){const existing=await sb.from('patient_doctors').select('id').eq('patient_id',t.patient_id).eq('doctor_id',doctorId).eq('is_active',true).maybeSingle();if(existing.error)throw existing.error;if(!existing.data){const a=await sb.from('patient_doctors').insert({patient_id:t.patient_id,doctor_id:doctorId,assigned_by:currentUser.id});if(a.error)throw a.error}}
 });
 const form=$('modalForm'),grossInput=form.elements.gross_amount,percentInput=form.elements.discount_percent,discountInput=form.elements.discount_amount;
 discountInput.readOnly=true;const recalc=()=>{discountInput.value=Math.round(Number(grossInput.value||0)*Number(percentInput.value||0)/100)};
 grossInput.addEventListener('input',recalc);percentInput.addEventListener('input',recalc);if(hasPayments)form.elements.doctor_id.disabled=true;
}
function bindPatientSearch(searchInput,patientSelect,patients){
 const normalize=value=>String(value??'').toLocaleLowerCase('fa')
  .replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  .replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  .replace(/\s|[-()]/g,'');
 const draw=()=>{
  const term=normalize(searchInput.value);
  const selected=patientSelect.value;
  const matches=!term?patients:patients.filter(p=>
   [p.full_name,p.phone,p.national_code].some(v=>normalize(v).includes(term))
  );
  patientSelect.innerHTML='<option value="">— انتخاب بیمار —</option>'+
   matches.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.full_name||'بدون نام')+(p.phone?' · '+esc(p.phone):'')+'</option>').join('');
  if(matches.some(p=>String(p.id)===String(selected)))patientSelect.value=selected;
  else patientSelect.value='';
 };
 searchInput.addEventListener('input',draw);
 draw();
 return draw;
}
function bindOptionSearch(searchInput,select){
 const normalize=value=>String(value??'').toLocaleLowerCase('fa')
  .replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  .replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  .replace(/\\s|[-()]/g,'');
 const original=[...select.options].map(o=>({value:o.value,text:o.textContent,html:o.outerHTML}));
 const draw=()=>{
  const term=normalize(searchInput.value),selected=select.value;
  const matches=original.filter(o=>!term||normalize(o.text).includes(term));
  select.innerHTML=matches.map(o=>o.html).join('');
  if(matches.some(o=>o.value===selected))select.value=selected;
  else select.value='';
 };
 searchInput.addEventListener('input',draw);
 draw();
 return draw;
}

async function doctorTreatmentModal(patients,services,doctor){
 if(!doctor)throw new Error('حساب پزشک به پرونده پزشک متصل نشده است؛ مدیر باید اتصال را تکمیل کند.');
 openModal('ثبت خدمت در پرونده بیمار',`<div class="formgrid"><div class="field wide"><label>انتخاب بیمار</label><input name="patient_search" type="search" class="search" placeholder="جستجو با نام، شماره تماس یا کد ملی" autocomplete="off" style="margin-bottom:7px"><select name="patient_id" required><option value="">— انتخاب بیمار —</option>${patients.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.full_name||'بدون نام')+(x.phone?' · '+esc(x.phone):'')+'</option>').join('')}</select></div><div class="field"><label>جستجوی خدمت</label><input name="service_search" type="search" class="search" placeholder="نام خدمت را بنویسید" autocomplete="off"><label style="margin-top:7px">انتخاب خدمت</label><select name="service_id" required><option value="">— انتخاب خدمت —</option>${services.filter(x=>x.is_active!==false).map(x=>`<option value="${esc(x.id)}">${esc(x.title)}</option>`).join('')}</select></div>${field('treatment_date','تاریخ انجام خدمت','jalali',{required:true,value:todayJalali()})}${field('description','شرح خدمت و یادداشت بالینی','textarea',{wide:true})}</div><p class="muted" style="font-size:11px">این ثبت فقط در پرونده درمانی ذخیره می‌شود و پزشک به قیمت، تخفیف، فاکتور یا اطلاعات مالی دسترسی ندارد.</p>`,async fd=>{
  const r=await sb.from('treatments').insert({patient_id:fd.get('patient_id'),doctor_id:doctor.id,service_id:fd.get('service_id'),description:fval(fd,'description'),treatment_date:new Date(jalaliToGregorian(fd.get('treatment_date'))+'T12:00:00').toISOString(),gross_amount:0,discount_amount:0,status:'completed',created_by:currentUser.id});
  if(r.error)throw r.error;
 });
 const doctorForm=$('modalForm');
 bindPatientSearch(doctorForm.elements.patient_search,doctorForm.elements.patient_id,patients);
 bindOptionSearch(doctorForm.elements.service_search,doctorForm.elements.service_id);
}
async function treatmentModal(patients,doctors,services){
 let ins=[],rates=[];
 const rowHtml=i=>`<div class="treatment-line panel" data-line style="padding:12px;margin:10px 0"><div class="panelhead"><b>خدمت ${faNum(i+1)}</b><button type="button" class="btn ghost small" data-remove>حذف</button></div><div class="formgrid">
 <div class="field"><label>جستجوی خدمت</label><input name="service_search" type="search" class="search" placeholder="نام خدمت را بنویسید" autocomplete="off"><label style="margin-top:7px">خدمت</label><select name="service_id" required>${services.filter(x=>x.is_active!==false).map(x=>`<option value="${x.id}" data-price="${Number(x.default_price||0)}">${esc(x.title)}</option>`).join('')}</select></div>
 <div class="field"><label>پزشک انجام‌دهنده</label><select name="doctor_id" required>${doctors.map(x=>`<option value="${x.id}">${esc(x.full_name)}</option>`).join('')}</select></div>
 <div class="field"><label>مبلغ واقعی خدمت</label><input name="gross" type="text" inputmode="decimal" data-number-input="1" data-money-input="1" min="1" step="1" required></div>
 <div class="field"><label>درصد تخفیف همین خدمت</label><input name="percent" type="number" min="0" max="100" step="0.01" value="0"></div>
 <div class="field"><label>مبلغ تخفیف</label><input name="discount" type="text" inputmode="decimal" data-number-input="1" data-money-input="1" value="0"></div><div class="field"><label>سهم بیمار</label><input name="net" readonly value="0"></div>
 <div class="field"><label>بیمه</label><select name="insurer"><option value="">بدون بیمه</option>${ins.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div>
 <div class="field"><label>سهم بیمه</label><input name="claim" type="text" inputmode="decimal" data-number-input="1" data-money-input="1" min="0" step="1" value="0" readonly></div>
 <div class="field wide"><label>شرح خدمت</label><textarea name="description"></textarea></div></div></div>`;
 const body=`<div class="formgrid"><div class="field wide"><label>انتخاب بیمار</label><input name="patient_search" type="search" class="search" placeholder="جستجو با نام، شماره تماس یا کد ملی" autocomplete="off" style="margin-bottom:7px"><div style="display:flex;gap:8px;align-items:center"><select name="patient_id" required style="flex:1;min-width:0"><option value="">— انتخاب بیمار —</option>${patients.map(x=>`<option value="${x.id}">${esc(x.full_name)}${x.phone?' · '+esc(x.phone):''}</option>`).join('')}</select><button type="button" class="btn secondary small" id="addPatientInline">＋ بیمار جدید</button></div></div><div id="inlinePatientFields" class="panel hidden" style="padding:10px"><div class="formgrid">${field('new_patient_name','نام و نام خانوادگی','text',{required:true})}${field('new_patient_phone','شماره تماس','tel')}${field('new_patient_national_code','کد ملی','text',{attrs:'inputmode="numeric" pattern="[0-9۰-۹٠-٩]*" maxlength="10"'})}</div><div class="actions"><button type="button" class="btn secondary small" id="saveInlinePatient">ثبت و انتخاب بیمار</button></div><div id="inlinePatientMsg" class="msg"></div></div>${field('treatment_date','تاریخ مراجعه','jalali',{required:true,value:todayJalali()})}</div><section class="panel" style="padding:12px;margin-top:12px"><div class="panelhead"><h3>خدمات این فاکتور</h3><button type="button" class="btn secondary small" id="addLine">＋ افزودن خدمت</button></div><div id="lines">${rowHtml(0)}</div><div class="cards"><div class="stat"><small>جمع اولیه</small><strong id="sumGross">۰</strong></div><div class="stat"><small>جمع تخفیف</small><strong id="sumDiscount">۰</strong></div><div class="stat"><small>جمع پس از تخفیف</small><strong id="sumNet">۰</strong></div><div class="stat"><small>سهم بیمه</small><strong id="sumClaim">۰</strong></div><div class="stat"><small>سهم بیمار</small><strong id="sumPatient">۰</strong></div></div></section><section class="panel" style="padding:12px"><h3 style="font-size:14px;margin:0 0 10px">نحوه پرداخت</h3><div class="formgrid">${field('payment_mode','روش پرداخت','select',{options:[{value:'cash',label:'نقدی (تسویه کامل)'},{value:'installment',label:'اقساطی'}]})}<div id="installmentFields" class="formgrid hidden">${field('installment_count','تعداد اقساط','number',{required:true,min:1,max:36,step:1,value:3})}${field('first_due_date','تاریخ اولین سررسید','jalali',{required:true,value:todayJalali()})}</div></div><p class="muted" style="font-size:11px;margin:8px 0 0">در حالت نقدی، سهم بیمار همان لحظه به‌طور کامل دریافت و ثبت می‌شود. در حالت اقساطی، بدهی بیمار به اقساط مساوی ماهانه تقسیم می‌شود؛ سهم بیمه جداگانه باقی می‌ماند.</p></section><p class="muted">هر خدمت ردیف مستقل دارد؛ تخفیف درصدی فقط روی همان خدمت اعمال می‌شود. تمام ردیف‌ها شماره فاکتور مشترک خواهند داشت.</p>`;

 openModal('ثبت مراجعه و فاکتور چندخدمتی',body,async fd=>{
  const patientId=fd.get('patient_id'),lines=[...document.querySelectorAll('#lines [data-line]')].map(el=>{
   const v=n=>el.querySelector('[name="'+n+'"]').value,g=Number(normalizeNumericText(v('gross'))||0),p=Number(v('percent')||0),d=Number(normalizeNumericText(v('discount'))||0),c=Number(normalizeNumericText(v('claim'))||0),ins=v('insurer')||null;
   return {service_id:v('service_id'),doctor_id:v('doctor_id'),gross:g,percent:p,discount:d,net:Math.max(0,g-d),claim:c,insurer:ins,description:v('description')||null};
  });
  if(!lines.length||lines.some(x=>!x.service_id||!x.doctor_id||!Number.isFinite(x.gross)||x.gross<=0))throw Error('برای هر خدمت، پزشک و مبلغ معتبر وارد کنید.');
  if(lines.some(x=>!Number.isFinite(x.discount)||x.discount<0||x.discount>x.gross))throw Error('مبلغ تخفیف هر خدمت باید بین صفر و مبلغ اولیه همان خدمت باشد.');
  if(lines.some(x=>!Number.isFinite(x.percent)||x.percent<0||x.percent>100||!Number.isFinite(x.claim)||x.claim<0||x.claim>x.net||(x.claim>0&&!x.insurer)))throw Error('درصد تخفیف یا مبلغ مطالبه بیمه معتبر نیست.');
  const payload=lines.map(x=>({
   service_id:x.service_id,doctor_id:x.doctor_id,description:x.description,
   gross_amount:x.gross,discount_amount:x.discount,discount_percent:x.percent,
   insurance_company_id:x.insurer,insurance_requested_amount:x.claim,
   insurance_approved_amount:0
  }));
  const paymentMode=fd.get('payment_mode');
  const r=await sb.rpc('create_clinic_invoice_with_payment',{
   p_patient_id:patientId,
   p_treatment_date:new Date(jalaliToGregorian(fd.get('treatment_date'))+'T12:00:00').toISOString(),
   p_lines:payload,
   p_payment_mode:paymentMode,
   p_installment_count:paymentMode==='installment'?Number(fd.get('installment_count')):null,
   p_first_due_date:paymentMode==='installment'?jalaliToGregorian(fd.get('first_due_date')):null,
   p_description:'فاکتور چندخدمتی'
  });
  if(r.error)throw r.error;
 });
 const managerForm=$('modalForm'),patientSelect=managerForm.elements.patient_id;
 const refreshPatientSearch=bindPatientSearch(managerForm.elements.patient_search,patientSelect,patients);
 const inlineBox=$('inlinePatientFields'),inlineName=managerForm.elements.new_patient_name; if(inlineName)inlineName.required=false;const inlineNationalCode=$('modalForm').elements.new_patient_national_code;if(inlineNationalCode)inlineNationalCode.addEventListener('input',()=>{inlineNationalCode.value=inlineNationalCode.value.replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^0-9]/g,'').slice(0,10)});let previousPatientId=patientSelect.value;$('addPatientInline').onclick=()=>{if(inlineBox.classList.contains('hidden')){previousPatientId=patientSelect.value;if(![...patientSelect.options].some(o=>o.value===''))patientSelect.add(new Option('— انتخاب بیمار —','',true,true),0);patientSelect.value='';inlineBox.classList.remove('hidden');if(inlineName)inlineName.required=true;$('modalForm').elements.new_patient_name.focus();}else{inlineBox.classList.add('hidden');if(inlineName)inlineName.required=false;patientSelect.value=previousPatientId;}};$('saveInlinePatient').onclick=async()=>{const name=$('modalForm').elements.new_patient_name.value.trim(),msg=$('inlinePatientMsg'),btn=$('saveInlinePatient');if(!name){msg.textContent='نام بیمار را وارد کنید.';msg.className='msg error';return;}btn.disabled=true;try{const f=$('modalForm').elements;const obj={full_name:name,phone:f.new_patient_phone.value.trim()||null,national_code:f.new_patient_national_code.value.trim()||null,created_by:currentUser.id};const result=await sb.from('patients').insert(obj).select('id,full_name').single();if(result.error)throw result.error;patients.push(result.data);cache.patients=patients;refreshPatientSearch();const sel=f.patient_id;sel.add(new Option(result.data.full_name,result.data.id,true,true));sel.value=result.data.id;previousPatientId=result.data.id;f.patient_search.value='';refreshPatientSearch();sel.value=result.data.id;f.new_patient_name.value='';f.new_patient_phone.value='';f.new_patient_national_code.value='';inlineBox.classList.add('hidden');if(inlineName)inlineName.required=false;msg.textContent='بیمار ثبت و انتخاب شد.';msg.className='msg';}catch(e){msg.textContent=friendlyError(e);msg.className='msg error';}finally{btn.disabled=false;}};
 const paymentModeSelect=$('modalForm').elements.payment_mode;
 const installmentFields=$('installmentFields');
 const syncPaymentFields=()=>{const required=paymentModeSelect.value==='installment';installmentFields.classList.toggle('hidden',!required);const count=$('modalForm').elements.installment_count,due=$('modalForm').elements.first_due_date;if(count)count.required=required;if(due)due.required=required;};
 paymentModeSelect.addEventListener('change',syncPaymentFields);
 syncPaymentFields();
 const root=$('lines');let n=1;
 const rawNum=input=>Number(normalizeNumericText(input?.value)||0);
 const calcLine=el=>{
  const gross=rawNum(el.querySelector('[name=gross]'));
  const percent=Number(el.querySelector('[name=percent]').value||0);
  const discount=rawNum(el.querySelector('[name=discount]'));
  const net=Math.max(0,gross-discount);
  const insurerId=el.querySelector('[name=insurer]').value;
  const company=ins.find(x=>x.id===insurerId);
  const rate=rates.find(x=>x.insurance_company_id===insurerId&&x.service_id===el.querySelector('[name=service_id]').value);
  let claim=0;
  if(insurerId&&rate){
   const kind=String(rate.coverage_type||'').toLowerCase();
   const value=Number(rate.coverage_value||0);
   if(['percent','percentage','percent_rate','rate'].includes(kind))claim=net*value/100;
   else if(['fixed','amount','flat','fixed_amount'].includes(kind))claim=Math.min(net,value);
   else claim=net*(100-Number(company?.franchise_percent||0))/100;
  }else if(insurerId){
   claim=net*(100-Number(company?.franchise_percent||0))/100;
  }
  claim=Math.min(net,Math.max(0,Math.round(claim)));
  el.querySelector('[name=discount]').value=new Intl.NumberFormat('en-US').format(discount);
  el.querySelector('[name=net]').value=new Intl.NumberFormat('en-US').format(net-claim);
  el.querySelector('[name=claim]').value=new Intl.NumberFormat('en-US').format(claim);
  return {gross,discount,net,claim,patient:net-claim,percent};
 };
 const calc=()=>{
  let g=0,d=0,n=0,c=0,p=0;
  root.querySelectorAll('[data-line]').forEach(el=>{const x=calcLine(el);g+=x.gross;d+=x.discount;n+=x.net;c+=x.claim;p+=x.patient});
  $('sumGross').textContent=money(g);$('sumDiscount').textContent=money(d);$('sumNet').textContent=money(n);$('sumClaim').textContent=money(c);$('sumPatient').textContent=money(p);
 };
 const bind=el=>{
  const svc=el.querySelector('[name=service_id]'),gross=el.querySelector('[name=gross]'),percent=el.querySelector('[name=percent]'),discount=el.querySelector('[name=discount]'),insurer=el.querySelector('[name=insurer]');
  bindOptionSearch(el.querySelector('[name=service_search]'),svc);
  svc.onchange=()=>{gross.value=new Intl.NumberFormat('en-US').format(Number(svc.selectedOptions[0]?.dataset.price||0));calc()};
  gross.oninput=()=>{const g=rawNum(gross),p=Number(percent.value||0);discount.value=new Intl.NumberFormat('en-US').format(Math.round(g*p/100));calc()};
  percent.oninput=()=>{const g=rawNum(gross),p=Number(percent.value||0);discount.value=new Intl.NumberFormat('en-US').format(Math.round(g*p/100));calc()};
  discount.oninput=()=>{const g=rawNum(gross),d=rawNum(discount);percent.value=g>0?Math.min(100,Math.max(0,Math.round(d/g*10000)/100)):0;calc()};
  insurer.onchange=calc;
  el.querySelector('[data-remove]').onclick=()=>{if(root.querySelectorAll('[data-line]').length>1){el.remove();calc()}};
  svc.dispatchEvent(new Event('change'));
 };
 bind(root.firstElementChild);$('addLine').onclick=()=>{const w=document.createElement('div');w.innerHTML=rowHtml(n++);root.appendChild(w.firstElementChild);bind(root.lastElementChild)};
 Promise.all([query('insurance_companies','id,name,franchise_percent').catch(()=>[]),query('insurance_service_rates','*').catch(()=>[])]).then(([companies,serviceRates])=>{ins=companies;rates=serviceRates;root.querySelectorAll('[name=insurer]').forEach(sel=>{const selected=sel.value;sel.innerHTML='<option value="">بدون بیمه</option>'+ins.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('');sel.value=selected;});calc();}).catch(e=>console.warn('Insurance options could not be loaded:',e));
}

function invoiceStatusLabel(invoice,balance){
 if(invoice.status==='cancelled')return 'لغوشده';
 const patientDue=Number(balance?.patient_balance||0),insuranceDue=Number(balance?.insurance_balance||0);
 if(patientDue>0&&insuranceDue>0)return 'مانده بیمار و بیمه';
 if(patientDue>0)return 'مانده بدهی بیمار';
 if(insuranceDue>0)return 'سهم بیمار تسویه · مانده بیمه';
 return 'تسویه‌شده';
}
async function invoicesPage(){
 const isDoctor=profile.role==='doctor';
 if(isDoctor){
  const [invoiceResult,pat]=await Promise.all([
   sb.rpc('get_my_invoices'),
   query('patients','id,full_name')
  ]);
  if(invoiceResult.error)throw invoiceResult.error;
  const inv=invoiceResult.data||[];
  const rows=inv.map(x=>{
   return `<tr><td>${faNum(x.invoice_number)}</td><td>${esc(pat.find(p=>p.id===x.patient_id)?.full_name||'—')}</td><td>${money(x.own_net_total)}</td><td>${dateFa(x.created_at)}</td><td><button class="btn secondary small" onclick="openInvoiceReceipt('${x.id}')">رسید خدمات من</button></td></tr>`;
  }).join('');
  $('pageContent').innerHTML=head('فاکتورهای خدمات من','فقط فاکتورهایی نمایش داده می‌شوند که دست‌کم یک درمان متعلق به شما داشته باشند. مبلغ نمایش‌داده‌شده فقط جمع خدمات خودتان است.')+
   panel('فهرست فاکتورها',table(['شماره فاکتور','بیمار','جمع خدمات شما','تاریخ','رسید'],rows));
  return;
 }
 const [inv,pat,balances,ts]=await Promise.all([query('invoices','*',{order:'created_at'}),query('patients','id,full_name'),query('patient_invoice_balances','*',{order:'created_at'}),query('treatments','id,invoice_id,gross_amount,discount_amount,insurance_share_amount')]);
 const rows=inv.map(x=>{const b=balances.find(v=>v.invoice_id===x.id),lines=ts.filter(t=>t.invoice_id===x.id),gross=lines.reduce((s,t)=>s+Number(t.gross_amount||0),0),discount=lines.reduce((s,t)=>s+Number(t.discount_amount||0),0),net=lines.reduce((s,t)=>s+Number(t.gross_amount||0)-Number(t.discount_amount||0),0);return `<tr><td>${faNum(x.invoice_number)}</td><td>${esc(pat.find(p=>p.id===x.patient_id)?.full_name||'—')}</td><td>${money(net)}</td><td>${money(discount)}</td><td>${money(b?.patient_balance||0)}</td><td>${money(b?.insurance_balance||0)}</td><td><span class="pill">${invoiceStatusLabel(x,b)}</span></td><td>${dateFa(x.created_at)}</td><td><button class="btn secondary small" onclick="openInvoiceReceipt('${x.id}')">رسید</button></td></tr>`}).join('');
 const patientDue=balances.reduce((s,x)=>s+Number(x.patient_balance||0),0);
 $('pageContent').innerHTML=head('فاکتورها','فاکتورهای چندخدمتی، مانده بدهی بیمار و مطالبات بیمه.')+panel('مانده مطالبات',`<div class="cards"><div class="stat"><small>مانده بدهی بیماران</small><strong>${money(patientDue)}</strong></div><div class="stat"><small>تعداد فاکتورهای باز</small><strong>${faNum(balances.filter(x=>Number(x.patient_balance||0)>0).length)}</strong></div></div>`)+panel('فهرست فاکتورها',table(['شماره','بیمار','مبلغ نهایی','تخفیف خدمات','مانده بیمار','مانده بیمه','وضعیت','تاریخ','رسید'],rows));
}

async function openInvoiceReceipt(invoiceId){
 const isDoctor=profile.role==='doctor';
 const [invoiceResult,ts,patients,doctors,services,invoiceListResult]=await Promise.all([
  isDoctor?sb.rpc('get_my_invoices'):sb.from('invoices').select('*').eq('id',invoiceId).single(),
  query('treatments','*',{order:'treatment_date'}),
  query('patients','id,full_name,national_code,phone'),
  query('doctors','id,full_name'),
  query('services','id,title'),
  isDoctor?sb.rpc('get_my_invoices'):query('invoices','id,invoice_number,patient_id')
 ]);
 if(invoiceResult.error)throw invoiceResult.error;
 if(invoiceListResult.error)throw invoiceListResult.error;
 const invoices=isDoctor?(invoiceListResult.data||[]):invoiceListResult.data||[];
 const inv=isDoctor?invoices.find(x=>x.id===invoiceId):invoiceResult.data;
 if(!inv)throw new Error('فاکتور متعلق به خدمات شما پیدا نشد.');
 const patient=patients.find(p=>p.id===inv.patient_id),patientInv=invoices.filter(x=>x.patient_id===inv.patient_id),patientTreatments=ts.filter(t=>patientInv.some(x=>x.id===t.invoice_id));
 const opts=patientTreatments.map(t=>`<label class="field" data-receipt-row="${t.id}" style="display:${t.invoice_id===invoiceId?'flex':'none'};gap:8px;align-items:center"><input type="checkbox" name="receiptItem" value="${t.id}" ${t.invoice_id===invoiceId?'checked':''}><span>فاکتور ${faNum(patientInv.find(x=>x.id===t.invoice_id)?.invoice_number||0)} · ${esc(services.find(x=>x.id===t.service_id)?.title||'خدمت')} · ${dateFa(t.treatment_date)} · ${esc(doctors.find(d=>d.id===t.doctor_id)?.full_name||'')}</span></label>`).join('');
 openModal('انتخاب خدمات برای رسید',`<p>بیمار: <b>${esc(patient?.full_name||'')}</b></p><div class="field"><label>محدوده رسید</label><select id="receiptScope"><option value="invoice">فقط همین فاکتور</option><option value="history">تمام خدمات امروز و مراجعات گذشته</option></select></div><div id="receiptList">${opts}</div>`,async()=>{},'بستن');
 $('saveModal').onclick=()=>$('modalRoot').innerHTML='';
 $('receiptScope').onchange=()=>document.querySelectorAll('[data-receipt-row]').forEach(label=>{const t=patientTreatments.find(x=>x.id===label.dataset.receiptRow);label.style.display=$('receiptScope').value==='history'||t.invoice_id===invoiceId?'flex':'none';label.querySelector('input').checked=$('receiptScope').value==='history'||t.invoice_id===invoiceId});
 const selected=()=>[...document.querySelectorAll('[name=receiptItem]:checked')].map(c=>patientTreatments.find(t=>t.id===c.value)).filter(Boolean);
 const html=items=>{const gross=items.reduce((a,t)=>a+Number(t.gross_amount),0),discount=items.reduce((a,t)=>a+Number(t.discount_amount),0);return `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>رسید آتادنت</title><style>body{font-family:Tahoma,Arial;padding:28px;color:#18332f}h2{text-align:center}table{width:100%;border-collapse:collapse;margin-top:22px}th,td{border:1px solid #aaa;padding:8px;text-align:right}.total{font-weight:bold}
.sync-status{display:flex;align-items:center;gap:6px;width:max-content;max-width:min(42vw,210px);margin:0;padding:4px 9px;border:1px solid var(--line,#dce5df);border-radius:999px;background:var(--surface,#fff);color:var(--muted,#66756d);font-size:12px;line-height:1.5}
.sync-status::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}
.sync-status.is-loading{color:#a66b12;background:#fff9e9;border-color:#f0dfb8}
.sync-status.is-loading::before{background:#d99a28;box-shadow:0 0 0 3px #d99a2822;animation:syncPulse 1.2s ease-in-out infinite}
.sync-status.is-ready{color:#16834b;background:#effaf3;border-color:#ccebd7}
.sync-status.is-error{color:#b54747;background:#fff3f2;border-color:#f1d0cd}
@keyframes syncPulse{50%{opacity:.35}}
.topbrand .sync-status{flex:none;font-size:11px;white-space:nowrap}
@media(max-width:520px){.topbar{padding:0 10px}.topbrand{gap:7px}.top-logo{width:38px;height:38px}.topbrand .sync-status{font-size:10px;padding:3px 6px;gap:4px;max-width:none}.brand-name{font-size:14px}.brand-user{font-size:10px}}
</style><h2>رسید خدمات درمانی آتادنت</h2><p>بیمار: ${esc(patient?.full_name||'')} · کد ملی: ${esc(patient?.national_code||'—')} · تلفن: ${esc(patient?.phone||'—')}</p><table><thead><tr><th>شماره فاکتور</th><th>تاریخ</th><th>خدمت</th><th>پزشک</th><th>مبلغ اولیه</th><th>درصد تخفیف</th><th>تخفیف</th><th>نهایی</th></tr></thead><tbody>${items.map(t=>`<tr><td>${faNum(patientInv.find(x=>x.id===t.invoice_id)?.invoice_number||0)}</td><td>${dateFa(t.treatment_date)}</td><td>${esc(services.find(x=>x.id===t.service_id)?.title||'—')}</td><td>${esc(doctors.find(d=>d.id===t.doctor_id)?.full_name||'—')}</td><td>${money(t.gross_amount)}</td><td>${faNum(t.discount_percent||0)}٪</td><td>${money(t.discount_amount)}</td><td>${money(Number(t.gross_amount)-Number(t.discount_amount))}</td></tr>`).join('')}</tbody><tfoot><tr class="total"><td colspan="4">جمع کل</td><td>${money(gross)}</td><td></td><td>${money(discount)}</td><td>${money(gross-discount)}</td></tr></tfoot></table></html>`};
 const actions=document.createElement('div');actions.className='actions';actions.innerHTML='<button type="button" class="btn secondary" id="receiptWord">خروجی Word</button><button type="button" class="btn" id="receiptPdf">چاپ / ذخیره PDF</button>';$('modalForm').insertBefore(actions,$('modalMsg'));
 $('receiptWord').onclick=()=>{const items=selected();if(!items.length)return alert('حداقل یک خدمت را انتخاب کنید.');const blob=new Blob(['\ufeff',html(items)],{type:'application/msword'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Atadent-receipt.doc';a.click();URL.revokeObjectURL(url)};
 $('receiptPdf').onclick=()=>{const items=selected();if(!items.length)return alert('حداقل یک خدمت را انتخاب کنید.');const w=window.open('','_blank');if(!w)return alert('اجازه بازشدن پنجره چاپ را بدهید.');w.document.write(html(items));w.document.close();w.focus();w.print()};
}

function statusFa(s){return ({open:'باز',partial:'پرداخت ناقص',paid:'تسویه‌شده',pending:'در انتظار',approved:'تأییدشده',rejected:'ردشده'})[s]||esc(s)||'—'}
async function installmentsPage(){
 const [xs,ins,patients,links]=await Promise.all([query('invoice_installments','*',{order:'due_date'}),query('invoices','id,invoice_number,patient_id'),query('patients','id,full_name'),query('installment_payment_links','*')]);
 const rows=xs.map(x=>{const paid=links.filter(l=>l.installment_id===x.id).reduce((a,l)=>a+Number(l.amount),0),inv=ins.find(i=>i.id===x.invoice_id),remaining=Math.max(0,Number(x.amount)-paid);return remaining>0?`<tr><td>${esc(patients.find(p=>p.id===inv?.patient_id)?.full_name||'—')}</td><td>${faNum(inv?.invoice_number||0)}</td><td>${dateFa(x.due_date)}</td><td>${money(x.amount)}</td><td>${money(paid)}</td><td>${money(remaining)}</td><td><button class="btn small" data-collect-installment="${x.id}">ثبت وصول قسط</button></td></tr>`:''}).join('');
 $('pageContent').innerHTML=head('اقساط و سررسیدها','فقط اقساط باز و مانده‌دار نمایش داده می‌شوند؛ ثبت وصول هر قسط از همین صفحه انجام می‌شود.',`<button class="btn" id="addInstallment">＋ تعریف قسط</button>`)+panel('فهرست اقساط پرداخت‌نشده',rows?table(['بیمار','فاکتور','سررسید','مبلغ','وصول‌شده','مانده','عملیات'],rows):'<div class="empty">قسط پرداخت‌نشده‌ای وجود ندارد.</div>');$('addInstallment').onclick=()=>installmentModal();document.querySelectorAll('[data-collect-installment]').forEach(b=>b.onclick=()=>paymentModal(b.dataset.collectInstallment,'patient'));
}
async function installmentModal(){
 const [inv,pat,old,links,balances]=await Promise.all([query('invoices','id,invoice_number,patient_id,total_amount,status'),query('patients','id,full_name'),query('invoice_installments','*'),query('installment_payment_links','*'),query('patient_invoice_balances','*')]);
 openModal('تعریف قسط',`<div class="formgrid">${field('invoice_id','فاکتور','select',{required:true,options:inv.filter(x=>x.status!=='cancelled').map(x=>({value:x.id,label:'فاکتور '+x.invoice_number+' · '+(pat.find(p=>p.id===x.patient_id)?.full_name||'')}))})}${field('due_date','تاریخ سررسید','jalali',{required:true,value:todayJalali()})}${field('amount','مبلغ قسط','number',{required:true,min:1,step:1})}${field('description','توضیحات')}</div>`,async fd=>{const x=inv.find(i=>i.id===fd.get('invoice_id')),a=Number(fd.get('amount')),scheduled=old.filter(i=>i.invoice_id===x.id).reduce((v,i)=>v+Number(i.amount),0),paid=links.filter(l=>old.some(i=>i.id===l.installment_id&&i.invoice_id===x.id)).reduce((v,l)=>v+Number(l.amount),0);const balance=balances.find(v=>v.invoice_id===x.id),patientOutstanding=Number(balance?.patient_balance||0);if(scheduled-paid+a>patientOutstanding)throw Error('مجموع مانده اقساط از بدهی واقعی بیمار بیشتر است؛ سهم بیمه از مبلغ اقساط کسر شده است.');const r=await sb.from('invoice_installments').insert({invoice_id:x.id,due_date:jalaliToGregorian(fd.get('due_date')),amount:a,description:fval(fd,'description'),created_by:currentUser.id});if(r.error)throw r.error});
}
async function appointmentsPage(){
 const [xs,patients,doctors]=await Promise.all([query('appointments','*',{order:'appointment_at'}),query('patients','id,full_name,phone'),query('doctors','id,full_name')]),now=Date.now(),due=xs.filter(x=>x.reminder_at&&!x.reminder_done_at&&new Date(x.reminder_at).getTime()<=now&&!['cancelled','completed'].includes(x.status));
 const rows=xs.map(x=>`<tr><td>${esc(patients.find(p=>p.id===x.patient_id)?.full_name||'—')}</td><td>${esc(doctors.find(d=>d.id===x.doctor_id)?.full_name||'—')}</td><td>${dateFa(x.appointment_at)} ${new Date(x.appointment_at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})}</td><td>${esc(appointmentStatusFa(x.status))}</td><td>${dateFa(x.reminder_at)}</td><td><button class="btn ghost small" onclick="markAppointmentReminder('${x.id}')">${x.reminder_done_at?'پیگیری شد':'ثبت تماس'}</button></td></tr>`).join('');
 const dueRows=due.map(x=>`<tr><td>${esc(patients.find(p=>p.id===x.patient_id)?.full_name||'')}</td><td>${esc(patients.find(p=>p.id===x.patient_id)?.phone||'')}</td><td>${dateFa(x.appointment_at)}</td><td><button class="btn small" onclick="markAppointmentReminder('${x.id}')">تماس گرفتم</button></td></tr>`).join('');
 $('pageContent').innerHTML=head('نوبت‌دهی','ثبت نوبت و یادآوری تماس بیمار پیش از مراجعه.',`<button class="btn" id="addAppointment">＋ نوبت جدید</button>`)+panel('تماس‌های پیگیری سررسیده',due.length?table(['بیمار','تلفن','تاریخ نوبت','اقدام'],dueRows):'<div class="empty">تماس پیگیری سررسیدشده‌ای ندارید.</div>')+panel('نوبت‌ها',table(['بیمار','پزشک','زمان','وضعیت','یادآوری تماس','پیگیری'],rows));
 $('addAppointment').onclick=()=>appointmentModal(patients,doctors);window.markAppointmentReminder=async id=>{const r=await sb.from('appointments').update({reminder_done_at:new Date().toISOString()}).eq('id',id);if(r.error)throw r.error;await go('appointments')};
}
function appointmentStatusFa(s){return ({scheduled:'رزرو',confirmed:'تأییدشده',completed:'انجام‌شده',cancelled:'لغوشده',no_show:'عدم مراجعه'})[s]||s}
function appointmentModal(patients,doctors){
 openModal('ثبت نوبت',`<div class="formgrid">${field('patient_id','بیمار','select',{required:true,options:patients.map(x=>({value:x.id,label:x.full_name}))})}${field('doctor_id','پزشک','select',{required:true,options:doctors.map(x=>({value:x.id,label:x.full_name}))})}${field('appointment_date','تاریخ نوبت','jalali',{required:true,value:todayJalali()})}${field('appointment_time','ساعت','text',{required:true,placeholder:'۱۴:۳۰'})}${field('duration_minutes','مدت (دقیقه)','number',{value:30,min:5,step:5})}${field('reminder_days','چند روز قبل برای تماس یادآوری شود؟','number',{value:2,min:0,step:1})}${field('notes','توضیحات','textarea',{wide:true})}</div>`,async fd=>{const m=String(fd.get('appointment_time')).match(/^([0-2]?[0-9]):([0-5][0-9])$/);if(!m||Number(m[1])>23)throw Error('ساعت را مانند ۱۴:۳۰ وارد کنید.');const date=jalaliToGregorian(fd.get('appointment_date')),at=new Date(date+'T'+m[1].padStart(2,'0')+':'+m[2]+':00').toISOString(),days=Number(fd.get('reminder_days')||0),reminder=new Date(new Date(at).getTime()-days*86400000).toISOString(),r=await sb.from('appointments').insert({patient_id:fd.get('patient_id'),doctor_id:fd.get('doctor_id'),appointment_at:at,duration_minutes:Number(fd.get('duration_minutes')||30),notes:fval(fd,'notes'),reminder_at:reminder,created_by:currentUser.id});if(r.error)throw r.error});
}

function methodFa(m){return ({cash:'نقدی',card:'کارت‌خوان',transfer:'انتقال وجه / کارت‌به‌کارت',cheque:'چک (ثبت قدیمی)',other:'سایر (ثبت قدیمی)'})[m]||m}
async function paymentModal(initialInstallmentId=null,initialPayer='patient'){
 const [patients,ins,ts,doctors,installments,installmentLinks]=await Promise.all([query('patients','id,full_name'),query('insurance_companies','id,name'),query('treatments','id,patient_id,doctor_id,invoice_id,description,gross_amount,discount_amount,insurance_company_id,doctor_share_percent'),query('doctors','id,full_name,share_percent'),query('invoice_installments','*'),query('installment_payment_links','*')]);
 const inv=await query('invoices','id,invoice_number,patient_id,total_amount').catch(()=>[]);
 const body=`<div class="formgrid">${field('payer_type','دریافت از','select',{options:[{value:'patient',label:'بیمار'},{value:'insurance',label:'شرکت بیمه'}]})}<div id="payerSelect">${field('patient_id','بیمار','select',{required:true,options:patients.map(x=>({value:x.id,label:x.full_name}))})}</div>${field('invoice_id','فاکتور (اختیاری)','select',{options:[{value:'',label:'بدون انتخاب'},...inv.map(x=>({value:x.id,label:'فاکتور '+x.invoice_number}))]})}${field('installment_id','اتصال به قسط (اختیاری)','select',{options:[{value:'',label:'پرداخت عادی'},...installments.filter(x=>Number(x.amount)>installmentLinks.filter(l=>l.installment_id===x.id).reduce((a,l)=>a+Number(l.amount),0)).map(x=>({value:x.id,label:'قسط سررسید '+dateFa(x.due_date)+' · '+money(Number(x.amount)-installmentLinks.filter(l=>l.installment_id===x.id).reduce((a,l)=>a+Number(l.amount),0))}))]})}${field('amount','مبلغ کل دریافتی (تومان)','number',{required:true,min:1,step:1})}${field('reference_number','شماره پیگیری','text')}${field('description','توضیحات','textarea',{wide:true})}<div class="wide"><label style="font-size:12px;font-weight:700">تخصیص خودکار به خدمت انتخاب‌شده (اطلاعات درمان از پرونده خوانده می‌شود؛ نیازی به ثبت دوباره نیست)</label><div id="allocRows"></div><button type="button" class="btn secondary small" id="addAlloc">＋ افزودن درمان</button></div></div>`;
 openModal('ثبت دریافت وجه',body,async fd=>{
  const payer=fd.get('payer_type'),allocations=[...document.querySelectorAll('.allocrow')].map(row=>({treatment_id:row.querySelector('[name=treatment_id]').value,amount:Number(row.querySelector('[name=alloc_amount]').value),share_percent:Number(row.querySelector('[name=share_percent]').value)}));
  const amount=Number(fd.get('amount'));if(!allocations.length)throw Error('حداقل یک درمان برای تخصیص انتخاب کنید.');
  if(allocations.some(a=>!Number.isFinite(a.share_percent)||a.share_percent<0||a.share_percent>100))throw Error('درصد سهم باید بین صفر تا صد باشد.');
  if(allocations.reduce((s,a)=>s+a.amount,0)!==amount)throw Error('جمع تخصیص‌ها باید دقیقاً برابر مبلغ دریافتی باشد.');
  const args={p_payer_type:payer,p_patient_id:payer==='patient'?fd.get('patient_id'):null,p_insurance_company_id:payer==='insurance'?fd.get('insurance_company_id'):null,p_invoice_id:fval(fd,'invoice_id'),p_amount:amount,p_allocations:allocations,p_description:fval(fd,'description')};
  const installmentId=fd.get('installment_id');const r=installmentId?await sb.rpc('record_installment_payment',{p_installment_id:installmentId,p_payer_type:payer,p_patient_id:args.p_patient_id,p_amount:amount,p_allocations:allocations,p_description:args.p_description}):await sb.rpc('record_clinic_payment',args);if(r.error)throw r.error;
 },'ثبت دریافت');
 const f=$('modalForm').elements,payerType=f.payer_type,selectWrap=$('payerSelect');
 f.invoice_id.onchange=()=>{const chosen=inv.find(x=>x.id===f.invoice_id.value);if(chosen&&payerType.value==='patient'){if(f.patient_id)f.patient_id.value=chosen.patient_id;}refreshAlloc()};
 f.amount.addEventListener('input',()=>{const only=document.querySelectorAll('.allocrow');if(only.length===1){const a=only[0].querySelector('[name=alloc_amount]');if(a)a.value=f.amount.value}});
 const relevantTs=()=>{const inst=installments.find(x=>x.id===f.installment_id?.value);if(inst)return ts.filter(t=>t.invoice_id===inst.invoice_id);const invoiceId=f.invoice_id?.value,base=invoiceId?ts.filter(t=>t.invoice_id===invoiceId):ts;return payerType.value==='patient'?base.filter(t=>t.patient_id===f.patient_id?.value):base.filter(t=>t.insurance_company_id&&t.insurance_company_id===f.insurance_company_id?.value)};
 const allocRow=()=>{
  const options=relevantTs();
  const first=options[0];
  const defaultShare=first?(payerType.value==='insurance'?Number(first.doctor_share_percent??0):Number(doctors.find(d=>d.id===first.doctor_id)?.share_percent??0)):0;
  const shareField=payerType.value==='insurance'?'<input type="hidden" name="share_percent" value="'+defaultShare+'">':field('share_percent','درصد سهم پزشک (%)','number',{required:true,min:0,max:100,step:'0.01',value:defaultShare});
  return `<div class="allocrow formgrid" style="border:1px solid var(--line);padding:9px;border-radius:10px;margin-top:8px">${field('treatment_id','درمان','select',{required:true,options:options.map(t=>({value:t.id,label:(patients.find(p=>p.id===t.patient_id)?.full_name||'')+' · '+(t.description||'درمان')+' · '+money(t.gross_amount-t.discount_amount)}))})}${field('alloc_amount','مبلغ تخصیص (تومان)','number',{required:true,min:1,step:1})}${shareField}</div>`;
 };
 function bindAllocRows(){document.querySelectorAll('.allocrow').forEach(row=>{const sel=row.querySelector('[name=treatment_id]');if(sel&&!sel.dataset.shareBound){sel.dataset.shareBound='1';sel.onchange=()=>{const t=ts.find(x=>x.id===sel.value);const d=doctors.find(x=>x.id===t?.doctor_id);row.querySelector('[name=share_percent]').value=payerType.value==='insurance'?Number(t?.doctor_share_percent??0):(d?.share_percent??0);};}})}
 function refreshAlloc(){$('allocRows').innerHTML=allocRow();bindAllocRows()}
 function setPayer(){selectWrap.innerHTML=payerType.value==='patient'?field('patient_id','بیمار','select',{required:true,options:patients.map(x=>({value:x.id,label:x.full_name}))}):field('insurance_company_id','شرکت بیمه','select',{required:true,options:ins.map(x=>({value:x.id,label:x.name}))});const sel=selectWrap.querySelector('select');if(sel)sel.onchange=refreshAlloc;refreshAlloc()}
 payerType.onchange=setPayer;f.installment_id.onchange=()=>{const chosen=installments.find(x=>x.id===f.installment_id.value);if(chosen){payerType.value='patient';setPayer();const invoice=inv.find(x=>x.id===chosen.invoice_id);if(invoice&&f.patient_id)f.patient_id.value=invoice.patient_id;f.invoice_id.value=chosen.invoice_id;refreshAlloc()}else refreshAlloc()};payerType.value=initialPayer;setPayer();if(initialInstallmentId){f.installment_id.value=initialInstallmentId;f.installment_id.dispatchEvent(new Event('change'))}$('addAlloc').onclick=()=>{$('allocRows').insertAdjacentHTML('beforeend',allocRow());bindAllocRows()};
}
async function insurancePage(){
 const [companies,claims]=await Promise.all([query('insurance_companies','*',{order:'created_at'}),query('insurance_claims','*',{order:'created_at'})]);cache.insurance=companies;
 $('pageContent').innerHTML=head('بیمه‌ها و مطالبات','تعریف شرکت‌های بیمه و پیگیری و ثبت وصول مطالبات بیمه.',`<button class="btn secondary" id="collectInsurance">＋ ثبت وصول بیمه</button><button class="btn" id="addIns">＋ شرکت بیمه</button>`)+panel('شرکت‌های بیمه',table(['نام شرکت','درصد فرانشیز','وضعیت'],companies.map(x=>`<tr><td>${esc(x.name)}</td><td>${faNum(Number(x.franchise_percent||0))}٪</td><td>${x.is_active?'فعال':'غیرفعال'}</td></tr>`).join('')))+panel('مطالبات بیمه',table(['شناسه درمان','مبلغ مطالبه','تأیید بیمه','وصول/وضعیت'],claims.map(c=>`<tr><td>${esc(c.treatment_id.slice(0,8))}…</td><td>${money(c.requested_amount)}</td><td>${money(c.approved_amount)}</td><td><span class="pill">${statusFa(c.status)}</span></td></tr>`).join('')));
 $('collectInsurance').onclick=()=>paymentModal(null,'insurance');
 $('addIns').onclick=()=>openModal('تعریف شرکت بیمه',`<div class="formgrid">${field('name','نام شرکت','text',{required:true})}${field('franchise_percent','درصد فرانشیز (%)','number',{required:true,min:0,max:100,step:0.01,value:0})}${field('notes','یادداشت','textarea',{wide:true})}</div>`,async fd=>{const percent=Number(fd.get('franchise_percent'));if(!Number.isFinite(percent)||percent<0||percent>100)throw new Error('درصد فرانشیز باید بین صفر تا صد باشد.');const r=await sb.from('insurance_companies').insert({name:fd.get('name').trim(),franchise_percent:percent,notes:fval(fd,'notes')});if(r.error)throw r.error});
}
async function expensesPage(){
 const [ds,tx]=await Promise.all([
  query('clinic_expenses','*',{order:'expense_date'}),
  query('cash_transactions','*',{order:'transaction_date'})
 ]);
 cache.expenses=ds;cache.cashTransactions=tx;
 const cashRows=tx.map(x=>'<tr><td><span class="pill">'+(x.transaction_type==='receipt'?'دریافت':'پرداخت')+'</span></td><td>'+esc(x.title)+'</td><td>'+esc(x.party_name||'—')+'</td><td>'+esc(x.category||'—')+'</td><td>'+money(x.amount)+'</td><td>'+dateFa(x.transaction_date)+'</td><td>'+esc(x.description||'—')+'</td><td><button class="btn secondary small" data-cash-edit="'+x.id+'">ویرایش</button> <button class="btn danger small" data-cash-delete="'+x.id+'">حذف</button></td></tr>').join('');
 $('pageContent').innerHTML=head('هزینه‌ها و پرداخت‌ها','ثبت هزینه‌های جاری و مدیریت پرداخت‌ها و دریافت‌های عمومی.',`<button class="btn" id="addExpense">＋ ثبت هزینه</button>`)+
 panel('هزینه‌های جاری',table(['عنوان','دسته‌بندی','مبلغ','تاریخ','توضیحات'],ds.map(x=>'<tr><td>'+esc(x.title)+'</td><td>'+esc(x.category||'—')+'</td><td>'+money(x.amount)+'</td><td>'+dateFa(x.expense_date)+'</td><td>'+esc(x.description||'—')+'</td></tr>').join('')))+
 panel('پرداخت‌ها و دریافت‌ها',`<div class="actions" style="justify-content:flex-start;margin-bottom:12px"><button class="btn" id="addCashReceipt">＋ ثبت دریافت</button><button class="btn secondary" id="addCashPayment">＋ ثبت پرداخت</button></div>`+
 table(['نوع','عنوان','طرف حساب','دسته‌بندی','مبلغ','تاریخ','توضیحات','عملیات'],cashRows)+
 '<div class="notice" style="margin-top:12px">توجه: ثبت تسویه و پرداخت به پزشکان فقط از مسیر «مالی ← سهم پزشکان ← ثبت تسویه پزشک» انجام می‌شود. در این بخش امکان ثبت پرداخت به پزشک وجود ندارد.</div>');
 $('addExpense').onclick=()=>{
  const defaults=['اجاره','حقوق و دستمزد','مواد و تجهیزات','آب، برق و گاز','تعمیر و نگهداری','تبلیغات','مالیات و عوارض','سایر'];
  const cats=[...new Set([...defaults,...ds.map(x=>x.category).filter(Boolean)])];
  openModal('ثبت هزینه',`<div class="formgrid">${field('title','عنوان هزینه','text',{required:true})}<div class="field"><label>دسته‌بندی هزینه</label><div style="display:flex;gap:8px;align-items:center"><select name="category" id="expenseCategory" style="flex:1"><option value="">انتخاب دسته‌بندی</option>${cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('')}</select><button type="button" class="btn secondary" id="addExpenseCategory" title="افزودن دسته‌بندی">＋</button></div><div id="newExpenseCategoryWrap" style="display:none;margin-top:8px;gap:8px"><input id="newExpenseCategory" type="text" placeholder="نام دسته‌بندی جدید" style="flex:1"><button type="button" class="btn small" id="saveExpenseCategory">افزودن</button></div></div>${field('amount','مبلغ (تومان)','number',{required:true,min:1,step:1})}${field('expense_date','تاریخ','jalali',{value:todayJalali()})}${field('description','توضیحات','textarea',{wide:true})}</div>`,async fd=>{const r=await sb.from('clinic_expenses').insert({title:fd.get('title').trim(),category:fval(fd,'category'),amount:Number(normalizeNumericText(fd.get('amount'))),expense_date:jalaliToGregorian(fd.get('expense_date')),description:fval(fd,'description'),created_by:currentUser.id});if(r.error)throw r.error});
  $('newExpenseCategory').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('saveExpenseCategory').click()}});
  $('addExpenseCategory').onclick=()=>{const w=$('newExpenseCategoryWrap');w.style.display=w.style.display==='none'?'flex':'none';if(w.style.display==='flex')$('newExpenseCategory').focus()};
  $('saveExpenseCategory').onclick=()=>{const input=$('newExpenseCategory'),name=input.value.trim();if(!name)return;const sel=$('expenseCategory');let opt=[...sel.options].find(o=>o.value===name);if(!opt){opt=document.createElement('option');opt.value=name;opt.textContent=name;sel.appendChild(opt)}sel.value=name;input.value='';$('newExpenseCategoryWrap').style.display='none'};
 };
 const cashModal=(type,row=null)=>{
  const isReceipt=type==='receipt',label=isReceipt?'دریافت':'پرداخت';
  const body='<div class="formgrid">'+field('title','عنوان '+label,'text',{required:true,value:row?.title||''})+
   field('party_name',isReceipt?'دریافت از':'پرداخت به','text',{value:row?.party_name||''})+
   field('category','دسته‌بندی','text',{value:row?.category||''})+
   field('amount','مبلغ (تومان)','number',{required:true,min:1,step:1,value:row?.amount||''})+
   field('transaction_date','تاریخ','jalali',{value:row?.transaction_date?dateFa(row.transaction_date).replace(/-/g,'/'):todayJalali()})+
   field('description','توضیحات','textarea',{wide:true,value:row?.description||''})+'</div>';
  openModal((row?'ویرایش ':'ثبت ')+label,body,async fd=>{
   const payload={transaction_type:type,title:fd.get('title').trim(),party_name:fval(fd,'party_name'),category:fval(fd,'category'),amount:Number(normalizeNumericText(fd.get('amount'))),transaction_date:jalaliToGregorian(fd.get('transaction_date')),description:fval(fd,'description')};
   const q=row?sb.from('cash_transactions').update(payload).eq('id',row.id):sb.from('cash_transactions').insert({...payload,created_by:currentUser.id});
   const r=await q;if(r.error)throw r.error;
  },row?'ذخیره تغییرات':'ثبت '+label);
 };
 $('addCashReceipt').onclick=()=>cashModal('receipt');
 $('addCashPayment').onclick=()=>cashModal('payment');
 document.querySelectorAll('[data-cash-edit]').forEach(b=>b.onclick=()=>{const row=tx.find(x=>x.id===b.dataset.cashEdit);if(row)cashModal(row.transaction_type,row)});
 document.querySelectorAll('[data-cash-delete]').forEach(b=>b.onclick=async()=>{const row=tx.find(x=>x.id===b.dataset.cashDelete);if(!row||!confirm('این رکورد حذف شود؟'))return;b.disabled=true;const r=await sb.from('cash_transactions').delete().eq('id',row.id);if(r.error){alert(friendlyError(r.error));b.disabled=false;return}await go('expenses')});
}

async function ledgerPage(){
 const isManager=profile.role==='manager';
 const rows=isManager?await query('doctor_ledger','*',{order:'created_at'}):((await sb.rpc('get_my_doctor_ledger')).data||[]);
 const [allocations,payments]=isManager?await Promise.all([query('payment_allocations','id,payment_id'),query('payments','id,payer_type')]):[[],[]];
 const docs=isManager?await query('doctors','id,full_name,share_percent'):[];
 const treatments=isManager?await query('treatments','id,doctor_id,doctor_share_total_amount,gross_amount,discount_amount,doctor_share_percent'):[];cache.ledger=rows;
 const summaries=isManager?docs.map(d=>{
  const tr=treatments.filter(t=>t.doctor_id===d.id), led=rows.filter(x=>x.doctor_id===d.id);
  const total=tr.reduce((sum,t)=>sum+Number(t.doctor_share_total_amount||0),0);
  let patientCollected=0,insuranceCollected=0,paid=0;
  led.forEach(x=>{const a=allocations.find(z=>z.id===x.payment_allocation_id),p=payments.find(z=>z.id===a?.payment_id);if(p?.payer_type==='insurance')insuranceCollected+=Number(x.doctor_amount||0);else patientCollected+=Number(x.doctor_amount||0);paid+=Number(x.paid_to_doctor||0)});
  const collected=patientCollected+insuranceCollected;
  return {doctor:d,total,patientCollected,insuranceCollected,collected,pending:Math.max(0,total-collected),paid,debt:collected-paid};
 }):[];
 const body=isManager
  ?table(['پزشک','سهم کل از خدمات','سهم وصولی از بیمار','سهم وصولی از بیمه','مجموع سهم وصول‌شده','سهم وصول‌نشده','پرداخت‌شده به پزشک','مانده بدهی به پزشک'],summaries.map(x=>'<tr><td>'+esc(x.doctor.full_name)+'</td><td>'+money(x.total)+'</td><td>'+money(x.patientCollected)+'</td><td>'+money(x.insuranceCollected)+'</td><td>'+money(x.collected)+'</td><td>'+money(x.pending)+'</td><td>'+money(x.paid)+'</td><td>'+money(x.debt)+'</td></tr>').join(''))
  :table(['مبلغ وصول‌شده','درصد سهم','سهم وصولی پزشک','سهم کلینیک','پرداخت‌شده به پزشک','تاریخ'],rows.map(x=>'<tr><td>'+money(x.received_amount)+'</td><td>'+faNum(x.share_percent)+'٪</td><td>'+money(x.doctor_amount)+'</td><td>'+money(x.clinic_amount)+'</td><td>'+money(x.paid_to_doctor)+'</td><td>'+dateFa(x.created_at)+'</td></tr>').join(''));
 $('pageContent').innerHTML=head('دفتر سهم پزشکان',isManager?'سهم کل از خدمات ثبت‌شده محاسبه می‌شود؛ سهم وصولی بیمار و بیمه جداگانه و بر اساس مبالغ واقعاً دریافت‌شده است.':'سهم وصول‌شده شما از مبالغی که واقعاً دریافت شده‌اند.',isManager?`<button class="btn" id="addDoctorPayout">＋ ثبت تسویه پزشک</button>`:'')+panel('خلاصه سهم پزشکان',body);
 if(isManager)$('addDoctorPayout').onclick=()=>doctorPayoutModal(docs,treatments,rows);
}

async function doctorPayoutModal(doctors,treatments,ledgerRows){
 const body=`<div class="formgrid">${field('doctor_id','پزشک','select',{required:true,options:doctors.map(d=>({value:d.id,label:d.full_name}))})}${field('description','توضیحات','text',{wide:true})}</div><div id="doctorPayoutRows"></div><div class="notice">فقط سهم وصول‌شده و تسویه‌نشده قابل پرداخت است. مبالغ هر خدمت را می‌توانید تغییر دهید.</div>`;
 openModal('ثبت تسویه پزشک',body,async fd=>{
  const allocations=[...document.querySelectorAll('.payout-row')].filter(row=>row.querySelector('[name="include"]').checked).map(row=>({treatment_id:row.dataset.treatment,amount:Number(normalizeNumericText(row.querySelector('[name="payout_amount"]').value))}));
  if(!allocations.length||allocations.some(x=>!Number.isFinite(x.amount)||x.amount<=0))throw Error('حداقل یک خدمت و مبلغ معتبر برای تسویه انتخاب کنید.');
  const amount=allocations.reduce((s,x)=>s+x.amount,0);
  const r=await sb.rpc('record_doctor_payout',{p_doctor_id:fd.get('doctor_id'),p_amount:amount,p_allocations:allocations,p_description:fval(fd,'description')});
  if(r.error)throw r.error;
 },'ثبت تسویه');
 const form=$('modalForm').elements;
 const draw=()=>{
  const doctorId=form.doctor_id.value;
  const items=treatments.filter(t=>t.doctor_id===doctorId).map(t=>{
   const led=ledgerRows.filter(x=>x.treatment_id===t.id);
   const collected=led.reduce((s,x)=>s+Number(x.doctor_amount||0),0);
   const paid=led.reduce((s,x)=>s+Number(x.paid_to_doctor||0),0);
   return {...t,remaining:Math.max(0,collected-paid)};
  }).filter(t=>t.remaining>0);
  $('doctorPayoutRows').innerHTML=items.length?'<div class="panel" style="padding:10px;margin-top:12px"><b>خدمات دارای سهم قابل تسویه</b>'+items.map(t=>`<label class="payout-row" data-treatment="${t.id}" style="display:grid;grid-template-columns:24px 1fr 130px;gap:8px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)"><input name="include" type="checkbox" checked><span>${esc(t.description||'خدمت')} · ${money(t.remaining)} تومان</span><input name="payout_amount" type="text" inputmode="decimal" data-number-input="1" data-money-input="1" min="1" max="${t.remaining}" step="1" value="${new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(t.remaining)}" style="width:100%"></label>`).join('')+'</div>':'<div class="empty">برای این پزشک سهم وصول‌شده تسویه‌نشده وجود ندارد.</div>';
 };
 form.doctor_id.onchange=draw;draw();
}

const ATADENT_BACKUP_TABLES=['profiles','doctors','insurance_companies','services','patients','patient_doctors','patient_radiology','invoices','treatments','payments','invoice_installments','appointments','insurance_service_rates','clinic_expenses','cash_transactions','audit_logs'];
async function readAllRows(tableName){
 const all=[];let start=0,chunk=1000;
 while(true){const {data,error}=await sb.from(tableName).select('*').order(tableName==='patient_invoice_balances'?'invoice_id':'id').range(start,start+chunk-1);if(error)throw error;const rows=data||[];all.push(...rows);if(rows.length<chunk)break;start+=chunk;}
 return all;
}
function downloadAtadentFile(content,fileName,mime){
 const blob=new Blob([content],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=fileName;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function backupStatus(message,type=''){const el=$('backupStatus');if(el){el.textContent=message;el.className='notice '+(type||'')}}
async function backupPage(){
 $('pageContent').innerHTML=head('پشتیبان‌گیری و خروجی اکسل','دریافت نسخه پشتیبان قابل‌بازیابی و گزارش‌های مدیریتی در قالب Excel.')+
 '<div class="grid2">'+
 panel('پشتیبان‌گیری کامل','<p>از همه جدول‌های اصلی کلینیک، از جمله ارتباط بیمار و پزشک و اطلاعات رادیولوژی، یک فایل JSON تهیه می‌شود. این فایل برای بازیابی اطلاعات در آتادنت است.</p><button class="btn" id="createBackup">↓ دریافت نسخه پشتیبان</button><p class="muted" style="font-size:11px">پیشنهاد: فایل پشتیبان را در گوشی و یک محل امن دیگر نگهداری کنید.</p>')+
 panel('بازیابی اطلاعات','<p>فایل پشتیبان قبلی آتادنت را انتخاب کنید تا اطلاعات آن با اطلاعات فعلی ادغام شود.</p><input id="backupFile" type="file" accept=".json,application/json" class="hidden"><button class="btn secondary" id="chooseBackup">↑ انتخاب فایل پشتیبان</button><p class="muted" style="font-size:11px">رکوردهای هم‌شناسه به‌روزرسانی می‌شوند؛ اطلاعات فعلیِ خارج از فایل حذف نمی‌شوند.</p>')+
 '</div>'+
 panel('خروجی اکسل','<div class="field"><label for="excelTable">انتخاب جدول برای خروجی</label><select id="excelTable" class="input"><option value="__all__">همه جداول</option><option value="profiles">کاربران (profiles)</option><option value="doctors">پزشکان (doctors)</option><option value="insurance_companies">شرکت‌های بیمه (insurance_companies)</option><option value="services">خدمات (services)</option><option value="patients">بیماران (patients)</option><option value="invoices">فاکتورها (invoices)</option><option value="treatments">درمان‌ها (treatments)</option><option value="payments">دریافت‌ها و پرداخت‌ها (payments)</option><option value="invoice_installments">اقساط (invoice_installments)</option><option value="appointments">نوبت‌ها (appointments)</option><option value="insurance_service_rates">تعرفه‌های بیمه (insurance_service_rates)</option><option value="clinic_expenses">هزینه‌های کلینیک (clinic_expenses)</option><option value="cash_transactions">پرداخت‌ها و دریافت‌ها (cash_transactions)</option><option value="audit_logs">سوابق فعالیت (audit_logs)</option><option value="__reports__">گزارش‌های مدیریتی (۱۴ برگه)</option></select></div><div class="formgrid"><div class="field"><label for="reportFrom">از تاریخ (اختیاری؛ فقط گزارش‌ها)</label><input id="reportFrom" type="date"></div><div class="field"><label for="reportTo">تا تاریخ (اختیاری؛ فقط گزارش‌ها)</label><input id="reportTo" type="date"></div></div><button class="btn" id="createExcel">↓ دریافت فایل Excel</button><p class="muted" style="font-size:11px">گزینه اول، همه ۱۵ جدول اصلی را در شیت‌های جداگانه صادر می‌کند. می‌توانید فقط یک جدول یا گزارش‌های مدیریتی را هم انتخاب کنید.</p>')+
 '<div id="backupStatus" class="notice">پشتیبان‌گیری و خروجی اکسل فقط برای مدیر کلینیک فعال است.</div>'+
 '<div class="notice">فایل پشتیبان شامل اطلاعات سامانه است؛ رمز عبور کاربران در آن قرار نمی‌گیرد. بازیابی، داده‌های دارای شناسه یکسان را جایگزین می‌کند و رکوردهای دیگر را حذف نمی‌کند.</div>';
 $('createBackup').onclick=async()=>{
  const btn=$('createBackup');btn.disabled=true;backupStatus('در حال جمع‌آوری اطلاعات…');
  try{
   const entries=await Promise.all(ATADENT_BACKUP_TABLES.map(async name=>[name,await readAllRows(name)]));
   const payload={app:'Atadent',format:'atadent-json-backup',version:1,created_at:new Date().toISOString(),tables:ATADENT_BACKUP_TABLES,data:Object.fromEntries(entries)};
   downloadAtadentFile(JSON.stringify(payload,null,2),'Atadent-Backup-'+new Date().toISOString().slice(0,10)+'.json','application/json;charset=utf-8');
   backupStatus('نسخه پشتیبان با موفقیت آماده و دانلود شد.','ok');
  }catch(e){backupStatus('تهیه پشتیبان ناموفق بود: '+friendlyError(e),'error')}
  finally{btn.disabled=false}
 };
 $('chooseBackup').onclick=()=>$('backupFile').click();
 $('backupFile').onchange=async e=>{
  const file=e.target.files&&e.target.files[0];if(!file)return;
  if(file.size>50*1024*1024){backupStatus('حجم فایل بیشتر از ۵۰ مگابایت است.','error');e.target.value='';return}
  try{
   const backup=JSON.parse(await file.text());
   if(backup.app!=='Atadent'||backup.format!=='atadent-json-backup'||!backup.data||ATADENT_BACKUP_TABLES.some(t=>t!=='patient_doctors'&&!Array.isArray(backup.data[t])))throw new Error('این فایل، نسخه پشتیبان معتبر آتادنت نیست یا همه جدول‌های لازم را ندارد.');
   const total=ATADENT_BACKUP_TABLES.reduce((n,t)=>n+(backup.data[t]||[]).length,0);
   if(!confirm('فایل انتخاب‌شده شامل '+faNum(total)+' رکورد است.\\n\\nرکوردهای هم‌شناسه در اطلاعات فعلی جایگزین می‌شوند. رکوردهای اضافه حذف نمی‌شوند.\\n\\nقبل از ادامه، از اطلاعات فعلی هم پشتیبان بگیرید. بازیابی انجام شود؟'))return;
   const btn=$('chooseBackup');btn.disabled=true;backupStatus('در حال بازیابی اطلاعات؛ صفحه را نبندید…');
   const {data,error}=await sb.rpc('restore_atadent_backup',{p_backup:backup});if(error)throw error;
   cache={};Object.keys(pageDomCache).forEach(k=>delete pageDomCache[k]);
   backupStatus(data&&data.message?data.message:'بازیابی انجام شد. صفحه را تازه‌سازی کنید.','ok');
   alert('بازیابی اطلاعات انجام شد. برای مشاهده همه تغییرات، صفحه را تازه‌سازی کنید.');
  }catch(err){backupStatus('بازیابی ناموفق بود: '+friendlyError(err),'error')}
  finally{const b=$('chooseBackup');if(b)b.disabled=false;e.target.value=''}
 };
 $('createExcel').onclick=async()=>{
  const btn=$('createExcel');btn.disabled=true;backupStatus('در حال آماده‌سازی گزارش‌های اکسل…');
  try{
   if(!window.XLSX)throw new Error('کتابخانه ساخت Excel بارگذاری نشده است. اتصال اینترنت را بررسی و صفحه را تازه‌سازی کنید.');
   const selected=$('excelTable').value;
   if(selected!=='__reports__'){
    const tables=selected==='__all__'?ATADENT_BACKUP_TABLES:[selected];
    const entries=await Promise.all(tables.map(async n=>[n,await readAllRows(n)]));
    const wb=XLSX.utils.book_new();
    entries.forEach(([name,rows])=>{
     const safeRows=rows.length?rows:[{'نتیجه':'این جدول در حال حاضر رکوردی ندارد.'}];
     const ws=XLSX.utils.json_to_sheet(safeRows),ref=ws['!ref'];if(ref)ws['!autofilter']={ref};
     const keys=Object.keys(safeRows[0]||{});ws['!cols']=keys.map(k=>({wch:Math.min(36,Math.max(14,k.length+4,...safeRows.slice(0,80).map(x=>String(x[k]??'').length+2)))}));
     XLSX.utils.book_append_sheet(wb,ws,name.slice(0,31));
    });
    XLSX.writeFile(wb,'Atadent-Tables-'+new Date().toISOString().slice(0,10)+'.xlsx');
    backupStatus('خروجی اکسل با '+faNum(tables.length)+' شیت جدول آماده شد.','ok');
    return;
   }
   const names=['patients','doctors','services','insurance_companies','treatments','invoices','payments','clinic_expenses','cash_transactions','invoice_installments','appointments','patient_invoice_balances','insurance_claims','doctor_ledger','payment_allocations'];
   const entries=await Promise.all(names.map(async n=>[n,await readAllRows(n)]));
   const d=Object.fromEntries(entries),from=$('reportFrom').value,to=$('reportTo').value;
   if(from&&to&&from>to)throw new Error('تاریخ شروع نباید بعد از تاریخ پایان باشد.');
   const inRange=value=>{if(!from&&!to)return true;const day=String(value||'').slice(0,10);return !!day&&(!from||day>=from)&&(!to||day<=to)};
   const patients=d.patients,doctors=d.doctors,services=d.services,insurers=d.insurance_companies;
   const pMap=new Map(patients.map(x=>[x.id,x])),dMap=new Map(doctors.map(x=>[x.id,x])),sMap=new Map(services.map(x=>[x.id,x])),iMap=new Map(insurers.map(x=>[x.id,x]));
   const invoiceMap=new Map(d.invoices.map(x=>[x.id,x])),treatmentMap=new Map(d.treatments.map(x=>[x.id,x]));
   const ts=d.treatments.filter(x=>inRange(x.treatment_date)),invBalances=d.patient_invoice_balances.filter(x=>inRange(x.created_at));
   const pays=d.payments.filter(x=>inRange(x.received_at)),expenses=d.clinic_expenses.filter(x=>inRange(x.expense_date)),cashTx=d.cash_transactions.filter(x=>inRange(x.transaction_date));
   const claims=d.insurance_claims.filter(x=>inRange(x.created_at)),ledger=d.doctor_ledger.filter(x=>inRange(x.created_at));
   const appointments=d.appointments.filter(x=>inRange(x.appointment_at)),installments=d.invoice_installments.filter(x=>inRange(x.due_date));
   const fmtDate=x=>x?dateFa(x):'',sheets=[];
   const add=(name,rows)=>sheets.push([name,rows]);
   add('بیماران',patients.map(x=>({'نام بیمار':x.full_name,'کد ملی':x.national_code,'تلفن':x.phone,'جنسیت':x.gender,'بیمه اصلی':iMap.get(x.primary_insurance_id)?.name||'','بیمه تکمیلی':iMap.get(x.supplementary_insurance_id)?.name||'','حساسیت غذایی':x.food_allergies,'حساسیت دارویی':x.drug_allergies,'بیماری‌های زمینه‌ای':x.underlying_conditions,'سوابق جراحی':x.surgery_history,'داروهای مصرفی':x.current_medications,'یادداشت':x.notes,'تاریخ ثبت':fmtDate(x.created_at)})));
   add('پرداخت‌ها و دریافت‌ها',cashTx.map(x=>({'نوع':x.transaction_type==='receipt'?'دریافت':'پرداخت','عنوان':x.title,'طرف حساب':x.party_name||'','دسته‌بندی':x.category||'','مبلغ (تومان)':Number(x.amount||0),'تاریخ':fmtDate(x.transaction_date),'توضیحات':x.description||''})));
   add('پزشکان',doctors.map(x=>({'نام پزشک':x.full_name,'تخصص':x.specialty,'تلفن':x.phone,'درصد سهم':Number(x.share_percent||0),'وضعیت':x.is_active?'فعال':'غیرفعال'})));
   add('خدمات',services.map(x=>({'عنوان خدمت':x.title,'شرح':x.description,'قیمت پیش‌فرض (تومان)':Number(x.default_price||0),'وضعیت':x.is_active?'فعال':'غیرفعال'})));
   const treatmentRows=ts.map(x=>({'تاریخ':fmtDate(x.treatment_date),'شماره فاکتور':x.invoice_number||invoiceMap.get(x.invoice_id)?.invoice_number||'','بیمار':pMap.get(x.patient_id)?.full_name||'','پزشک':dMap.get(x.doctor_id)?.full_name||'','خدمت':sMap.get(x.service_id)?.title||x.description||'','مبلغ ناخالص':Number(x.gross_amount||0),'تخفیف':Number(x.discount_amount||0),'مبلغ خالص':Number(x.gross_amount||0)-Number(x.discount_amount||0),'درصد سهم پزشک':Number(x.doctor_share_percent||0),'سهم پزشک':Number(x.doctor_share_total_amount||0),'مانده بیمار':Number(x.patient_balance||0),'وضعیت پرداخت':x.payment_status||'','بیمه':iMap.get(x.insurance_company_id)?.name||'','مطالبه بیمه':Number(x.insurance_requested_amount||0),'وضعیت مطالبه':x.insurance_claim_status||''}));
   add('درمان‌ها',treatmentRows);
   const invoiceRows=invBalances.map(x=>({'شماره فاکتور':x.invoice_number,'تاریخ':fmtDate(x.created_at),'بیمار':x.patient_name,'شرح':invoiceMap.get(x.invoice_id)?.description||'','مبلغ خالص':Number(x.net_total||0),'سهم بیمه':Number(x.insurance_expected||0),'پرداخت بیمار':Number(x.patient_paid||0),'دریافت بیمه':Number(x.insurance_paid||0),'مانده بیمار':Number(x.patient_balance||0),'مانده بیمه':Number(x.insurance_balance||0),'کل مانده':Number(x.total_outstanding||0),'وضعیت':x.status}));
   add('فاکتورها',invoiceRows);
   const paymentRows=pays.map(x=>({'تاریخ دریافت':fmtDate(x.received_at),'نوع تراکنش':x.transaction_type==='doctor_payout'?'پرداخت به پزشک':'دریافت','پرداخت‌کننده':x.payer_type==='insurance'?'بیمه':x.payer_type==='patient'?'بیمار':'—','بیمار':pMap.get(x.patient_id)?.full_name||'','بیمه':iMap.get(x.insurance_company_id)?.name||'','پزشک':dMap.get(x.doctor_id)?.full_name||'','شماره فاکتور':invoiceMap.get(x.invoice_id)?.invoice_number||'','مبلغ (تومان)':Number(x.amount||0),'شماره پیگیری':x.reference_number||'','توضیحات':x.description||''}));
   add('دریافت‌ها',paymentRows);
   add('بدهکاران',invBalances.filter(x=>Number(x.patient_balance||0)>0).map(x=>({'بیمار':x.patient_name,'شماره فاکتور':x.invoice_number,'تاریخ':fmtDate(x.created_at),'مبلغ فاکتور':Number(x.net_total||0),'پرداخت‌شده':Number(x.patient_paid||0),'مانده بدهی':Number(x.patient_balance||0)})));
   const payMap=new Map(pays.map(x=>[x.id,x])),paidByTreatment={};
   d.payment_allocations.forEach(a=>{const pay=payMap.get(a.payment_id);if(pay&&pay.payer_type==='insurance'&&pay.transaction_type==='receipt')paidByTreatment[a.treatment_id]=(paidByTreatment[a.treatment_id]||0)+Number(a.amount||0)});
   const claimRows=claims.map(x=>{const t=treatmentMap.get(x.treatment_id),paid=paidByTreatment[x.treatment_id]||0;return {'بیمه':x.insurance_company_name||iMap.get(x.insurance_company_id)?.name||'','بیمار':pMap.get(t?.patient_id)?.full_name||'','پزشک':dMap.get(t?.doctor_id)?.full_name||'','شرح درمان':t?.description||sMap.get(t?.service_id)?.title||'','مبلغ درخواستی':Number(x.requested_amount||0),'مبلغ تأییدشده':Number(x.approved_amount||0),'وصول‌شده':paid,'مانده مطالبه':Math.max(0,Number(x.requested_amount||0)-paid),'وضعیت':x.status,'تاریخ ثبت':fmtDate(x.created_at)}});
   add('مطالبات بیمه',claimRows);
   const ledgerRows=ledger.map(x=>({'تاریخ':fmtDate(x.created_at),'پزشک':dMap.get(x.doctor_id)?.full_name||'','بیمار':pMap.get(treatmentMap.get(x.treatment_id)?.patient_id)?.full_name||'','شرح درمان':treatmentMap.get(x.treatment_id)?.description||'','مبلغ وصولی مبنا':Number(x.received_amount||0),'درصد سهم':Number(x.share_percent||0),'سهم پزشک':Number(x.doctor_amount||0),'سهم کلینیک':Number(x.clinic_amount||0),'پرداخت‌شده به پزشک':Number(x.paid_to_doctor||0)}));
   add('حساب پزشکان',ledgerRows);
   const performance=doctors.map(doc=>{
    const docTs=ts.filter(t=>t.doctor_id===doc.id),docLed=ledger.filter(x=>x.doctor_id===doc.id);
    const gross=docTs.reduce((s,x)=>s+Number(x.gross_amount||0)-Number(x.discount_amount||0),0);
    const shareTotal=docTs.reduce((s,x)=>s+Number(x.doctor_share_total_amount||0),0);
    const collected=docLed.reduce((s,x)=>s+Number(x.doctor_amount||0),0),paid=docLed.reduce((s,x)=>s+Number(x.paid_to_doctor||0),0);
    return {'پزشک':doc.full_name,'تعداد درمان':docTs.length,'مبلغ خالص خدمات':gross,'سهم کل محاسبه‌شده':shareTotal,'سهم وصول‌شده':collected,'سهم وصول‌نشده':Math.max(0,shareTotal-collected),'پرداخت‌شده به پزشک':paid,'مانده قابل پرداخت':Math.max(0,collected-paid)};
   });
   add('عملکرد پزشکان',performance);
   add('هزینه‌ها',expenses.map(x=>({'تاریخ':fmtDate(x.expense_date),'عنوان':x.title,'دسته‌بندی':x.category||'','مبلغ (تومان)':Number(x.amount||0),'توضیحات':x.description||''})));
   add('اقساط',installments.map(x=>({'تاریخ سررسید':fmtDate(x.due_date),'شماره فاکتور':invoiceMap.get(x.invoice_id)?.invoice_number||'','بیمار':pMap.get(invoiceMap.get(x.invoice_id)?.patient_id)?.full_name||'','مبلغ قسط':Number(x.amount||0),'توضیحات':x.description||''})));
   add('نوبت‌ها',appointments.map(x=>({'تاریخ و ساعت':x.appointment_at?(dateFa(x.appointment_at)+' '+String(x.appointment_at).slice(11,16)):'','بیمار':pMap.get(x.patient_id)?.full_name||'','پزشک':dMap.get(x.doctor_id)?.full_name||'','مدت (دقیقه)':Number(x.duration_minutes||0),'وضعیت':x.status,'یادداشت':x.notes||''})));
   const totalReceipts=pays.filter(x=>x.transaction_type==='receipt').reduce((s,x)=>s+Number(x.amount||0),0);
   const doctorShare=ledger.reduce((s,x)=>s+Number(x.doctor_amount||0),0),clinicShare=ledger.reduce((s,x)=>s+Number(x.clinic_amount||0),0),totalExpenses=expenses.reduce((s,x)=>s+Number(x.amount||0),0);
   add('سود عملیاتی',[{'شرح':'مجموع دریافت‌های ثبت‌شده','مبلغ (تومان)':totalReceipts},{'شرح':'سهم وصول‌شده پزشکان','مبلغ (تومان)':doctorShare},{'شرح':'درآمد کلینیک پس از سهم پزشکان','مبلغ (تومان)':clinicShare},{'شرح':'هزینه‌های ثبت‌شده','مبلغ (تومان)':totalExpenses},{'شرح':'مانده عملیاتی پس از هزینه‌ها (بدون مالیات)','مبلغ (تومان)':clinicShare-totalExpenses}]);
   const wb=XLSX.utils.book_new();
   sheets.forEach(([name,rows])=>{
    const ws=XLSX.utils.json_to_sheet(rows.length?rows:[{'نتیجه':'داده‌ای برای این بازه ثبت نشده است.'}]),ref=ws['!ref'];
    if(ref)ws['!autofilter']={ref};
    const keys=Object.keys(rows[0]||{'نتیجه':''});
    ws['!cols']=keys.map(k=>({wch:Math.min(34,Math.max(14,k.length+4,...rows.slice(0,80).map(r=>String(r[k]??'').length+2)))}));
    XLSX.utils.book_append_sheet(wb,ws,name.slice(0,31));
   });
   XLSX.writeFile(wb,'Atadent-Reports-'+new Date().toISOString().slice(0,10)+'.xlsx');
   backupStatus('فایل Excel با '+faNum(sheets.length)+' برگه گزارش آماده شد.','ok');
  }catch(e){backupStatus('ساخت فایل Excel ناموفق بود: '+friendlyError(e),'error')}
  finally{btn.disabled=false}
 };
}

async function usersPage(){
 const {data:ds,error}=await sb.rpc('admin_list_users');
 if(error)throw error;
 cache.profiles=ds||[];
 const users=cache.profiles;
 const isSuperAdmin=(currentUser?.email||'').toLowerCase()==='meysam.adabi.1365@gmail.com';
 const managerCount=users.filter(x=>x.role==='manager'&&x.is_active).length;
 const {data:loginRows,error:loginError}=await sb.from('audit_logs').select('user_id,created_at').eq('table_name','auth').eq('action','login').order('created_at',{ascending:false}).limit(5000);
 if(loginError)console.warn('دریافت آخرین ورود کاربران ناموفق بود:',loginError.message);
 const lastLoginByUser=new Map();
 (loginRows||[]).forEach(row=>{if(row.user_id&&!lastLoginByUser.has(String(row.user_id)))lastLoginByUser.set(String(row.user_id),row.created_at)});
 const lastLoginLabel=value=>{if(!value)return '—';const d=new Date(value);if(!Number.isFinite(d.getTime()))return '—';return dateFa(value)+' · '+new Intl.DateTimeFormat('fa-IR',{hour:'2-digit',minute:'2-digit'}).format(d)};
 $('pageContent').innerHTML=head('مدیریت کاربران','فهرست ثبت‌نام‌کنندگان، آخرین ورود، وضعیت آنلاین و مدیریت نقش و دسترسی.')+
  '<div class="cards">'+
  '<div class="stat"><small>کل کاربران</small><strong>'+faNum(users.length)+'</strong></div>'+
  '<div class="stat"><small>مدیران فعال</small><strong>'+faNum(managerCount)+'</strong></div>'+
  '<div class="stat"><small>کاربران آنلاین</small><strong id="onlineUserCount">'+faNum(onlineUserIds.size)+'</strong></div>'+
  '<div class="stat"><small>ایمیل تأییدشده</small><strong>'+faNum(users.filter(x=>x.email_confirmed).length)+'</strong></div>'+
  '<div class="stat"><small>ایمیل تأییدنشده</small><strong>'+faNum(users.filter(x=>!x.email_confirmed).length)+'</strong></div>'+
  '</div>'+
  panel('فهرست کاربران','<div class="toolbar" style="margin-bottom:12px"><input id="userSearch" class="search" placeholder="جست‌وجو با نام یا ایمیل"><span class="muted" style="font-size:11px">تغییر نقش فقط برای مدیران مجاز است.</span></div><div id="usersTable"></div>');
 const draw=()=>{
  const term=($('userSearch')?.value||'').trim().toLowerCase();
  const shown=users.filter(x=>(x.full_name||'').toLowerCase().includes(term)||(x.email||'').toLowerCase().includes(term));
  $('usersTable').innerHTML=table(['نام','ایمیل','نقش فعلی','آخرین ورود','وضعیت آنلاین','تأیید ایمیل','وضعیت حساب','عملیات'],shown.map(x=>'<tr>'+
   '<td>'+esc(x.full_name||'—')+'</td><td dir="ltr" style="text-align:right">'+esc(x.email||'—')+'</td>'+
   '<td><span class="pill">'+roleFa(x.role)+'</span></td>'+
   '<td>'+esc(lastLoginLabel(lastLoginByUser.get(String(x.user_id))))+'</td>'+
   '<td><span data-online-user="'+esc(x.user_id)+'"></span></td>'+
   '<td>'+(x.email_confirmed?'<span class="pill" style="background:#e6f2ef;color:#17645b">تأییدشده</span>':'<span class="pill" style="background:#fff3dc;color:#8a6424">تأییدنشده</span>')+'</td>'+
   '<td>'+(x.is_active?'فعال':'غیرفعال')+'</td>'+
   '<td>'+(x.role==='manager'&&!isSuperAdmin?'<span class="muted">فقط مدیر کل</span>':'<button class="btn secondary small" data-user-edit="'+esc(x.user_id)+'">ویرایش</button>')+'</td></tr>').join(''));
  document.querySelectorAll('[data-user-edit]').forEach(b=>b.onclick=()=>changeUser(b.dataset.userEdit));
  refreshOnlineUsers();
 };
 $('userSearch').addEventListener('input',draw);
 const changeUser=id=>{
  const x=users.find(p=>p.user_id===id);if(!x)return;
  openModal('ویرایش کاربر · '+esc(x.full_name||x.email),'<div class="notice">ایمیل: <span dir="ltr">'+esc(x.email)+'</span><br>وضعیت تأیید ایمیل: '+(x.email_confirmed?'تأییدشده':'تأییدنشده')+'</div><div class="formgrid">'+
   field('role','نقش','select',{value:x.role,options:[...(isSuperAdmin?[{value:'manager',label:'مدیر کل'}]:[]),{value:'doctor',label:'پزشک'},{value:'receptionist',label:'سوپروایزر'}]})+
   field('is_active','وضعیت حساب','select',{value:String(x.is_active),options:[{value:'true',label:'فعال'},{value:'false',label:'غیرفعال'}]})+
   '</div><p class="muted" style="font-size:11px">اگر نقش کاربر را به پزشک تغییر می‌دهید، باید حساب او را در بخش پزشکان به پرونده پزشک متصل کنید. آخرین مدیر فعال قابل غیرفعال‌سازی یا تنزل نقش نیست.</p>',
   async fd=>{
    if(id===currentUser.id&&(fd.get('role')!=='manager'||fd.get('is_active')!=='true'))throw Error('برای جلوگیری از قفل‌شدن مدیریت، نمی‌توانید نقش یا وضعیت حساب خودتان را کاهش دهید.');
    const r=await sb.rpc('admin_update_user',{p_user_id:id,p_role:fd.get('role'),p_is_active:fd.get('is_active')==='true'});
    if(r.error)throw r.error;
   });
 };
 draw();
}
// Capture patient-file clicks at document level so mobile/table event bubbling cannot swallow them.
function normalizeNumericText(value){return String(value??'').replace(/[٬,،\s]/g,'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));}
function formatMoneyInput(input){let raw=normalizeNumericText(input.value).replace(/[^0-9.\-]/g,'');if(raw===''||raw==='-'||!Number.isFinite(Number(raw)))return;const negative=raw.startsWith('-')?'-':'';raw=raw.replace(/-/g,'');const parts=raw.split('.');const integer=(parts.shift()||'').replace(/\B(?=(\d{3})+(?!\d))/g,',');const fraction=parts.length?'.'+parts.join('').slice(0,2):'';input.value=negative+integer+fraction;}
document.addEventListener('focusin',e=>{const el=e.target;if(el.matches('[data-money-input]'))el.value=normalizeNumericText(el.value)});
document.addEventListener('focusout',e=>{const el=e.target;if(el.matches('[data-money-input]'))formatMoneyInput(el)});document.addEventListener('submit',e=>{e.target.querySelectorAll('[data-number-input]').forEach(el=>{el.value=normalizeNumericText(el.value)})},true);
document.addEventListener('click',e=>{
 const edit=e.target.closest('[data-edit-patient]');
 if(edit)return;
 const target=e.target.closest('[data-open-patient]');
 if(!target)return;
 e.preventDefault();
 e.stopPropagation();
 const row=target.closest('tr');
 const id=target.getAttribute('data-open-patient')||(row&&row.getAttribute('data-open-patient'));
 if(!id){alert('شناسه بیمار پیدا نشد.');return;}
 if(typeof window.openPatientFile!=='function'){alert('تابع باز کردن پرونده بارگذاری نشده است. صفحه را تازه‌سازی کنید.');return;}
 let result;
 try{
  result=window.openPatientFile(id);

 }catch(err){console.error(err);alert('باز کردن پرونده با خطا مواجه شد. دوباره تلاش کنید.');throw err;}
 Promise.resolve(result).catch(err=>{
  console.error('Patient file click failed:',err);
  alert('خطا در باز کردن پرونده: '+friendlyError(err));
 });
},true);
document.addEventListener('click',e=>{
 const trigger=e.target.closest('.jalali-picker-btn');
 if(trigger){const input=trigger.parentElement.querySelector('input[name]');if(input)openJalaliPicker(input);return}
 const root=$('jalaliPickerRoot');if(!root||root.classList.contains('hidden'))return;
 if(e.target.closest('[data-jp-prev]')){shiftJalaliPicker(-1);return}
 if(e.target.closest('[data-jp-next]')){shiftJalaliPicker(1);return}
 if(e.target.closest('[data-jp-today]')){const p=parseJalaliDate(todayJalali());activeJalaliYear=p.year;activeJalaliMonth=p.month;renderJalaliPicker();return}
 const day=e.target.closest('[data-jp-day]');
 if(day&&activeJalaliInput){activeJalaliInput.value=activeJalaliYear+'/'+String(activeJalaliMonth).padStart(2,'0')+'/'+String(Number(day.dataset.jpDay)).padStart(2,'0');activeJalaliInput.dispatchEvent(new Event('input',{bubbles:true}));activeJalaliInput.dispatchEvent(new Event('change',{bubbles:true}));root.classList.add('hidden');root.innerHTML='';activeJalaliInput=null;return}
 if(e.target.closest('[data-jp-close]')){if(e.target.classList.contains('jalali-picker-back')||e.target.closest('.jalali-picker-foot')){root.classList.add('hidden');root.innerHTML='';activeJalaliInput=null}}
});
window.__atadentReady = Promise.resolve()
 .then(() => bootSession())
 .catch(err => {
  console.error('Atadent startup failed:', err);
  try { showAuth(); setMsg($('authMsg'), 'راه‌اندازی برنامه با خطا مواجه شد: ' + friendlyError(err), 'error'); } catch (_) {}
 })
 .finally(() => {
  window.__atadentReadyDone = true;
  window.dispatchEvent(new Event('atadent-ready'));
 });
