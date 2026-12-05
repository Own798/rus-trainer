(function(){const C=window.RT_CFG||{},hd=document.querySelector('header'),pill=document.createElement('div');
pill.style.cssText='position:absolute;right:14px;top:12px;font-size:12px;text-align:right;max-width:55%';hd.appendChild(pill);
const set=(t,c)=>{pill.innerHTML=t+(sb?' · <a id="lo" style="text-decoration:underline">выйти</a>':'');pill.style.color=c||'#fff';const l=pill.querySelector('#lo');if(l)l.onclick=out};
let sb=null,cid=null,ver=0,uid=null,dirty=false,busy=false,tm,orig;
if(!C.url||!C.key||!window.supabase){set('локально · облако не подключено','#ffd27a');return}
sb=supabase.createClient(C.url,C.key,{auth:{persistSession:true,autoRefreshToken:true}});
const cnt=d=>`спортсменов ${(d.students||[]).length}, групп ${(d.groups||[]).length}, платежей ${(d.pays||[]).length}, отметок ${Object.keys(d.att||{}).length}`;
const by=(a,b)=>{const m=new Map();(a||[]).forEach(x=>m.set(x.id,x));(b||[]).forEach(x=>m.set(x.id,x));return[...m.values()]};
function merge(l,r){const o={...r,...l};['groups','students','pays'].forEach(k=>o[k]=by(r[k],l[k]));o.att={...r.att,...l.att};o.cancel={...r.cancel,...l.cancel};
const s=new Set();o.log=[...(l.log||[]),...(r.log||[])].filter(x=>{const k=x.t+x.m;if(s.has(k))return false;s.add(k);return true}).slice(0,200);return o}
const take=(d,v)=>{S=Object.assign(S,d);ver=v;orig();render()};
function sched(){clearTimeout(tm);tm=setTimeout(push,dirty?600:0)}
async function push(){if(busy||!cid||!dirty)return;if(!navigator.onLine){set('офлайн · не сохранено','#ffd27a');return}
busy=true;set('⟳ отправка');const snap=JSON.stringify(S);
try{const u=await sb.from('club_state').update({data:JSON.parse(snap),version:ver+1,updated_by:uid,updated_at:new Date().toISOString()}).eq('club_id',cid).eq('version',ver).select('version');
if(u.error)throw u.error;
if(!u.data.length){const r=await sb.from('club_state').select('data,version').eq('club_id',cid).single();if(r.error)throw r.error;take(merge(S,r.data.data||{}),r.data.version);dirty=true;set('⟳ слияние с изменениями с другого устройства')}
else{ver=u.data[0].version;dirty=JSON.stringify(S)!==snap;set(dirty?'⟳ отправка':'☁ сохранено на сервере '+new Date().toLocaleTimeString('ru-RU',{timeZone:'Asia/Yekaterinburg',hour:'2-digit',minute:'2-digit'}),'#9be5b0')}
}catch(e){set('⚠ не сохранено: '+(e.message||e),'#ff9a9a');dirty=true;setTimeout(sched,15000)}
finally{busy=false;if(dirty)sched()}}
async function boot(){set('⟳ загрузка');const m=await sb.from('members').select('club_id').limit(1);if(m.error)return set('⚠ '+m.error.message,'#ff9a9a');
if(m.data.length)cid=m.data[0].club_id;else{const c=await sb.rpc('claim_club',{p_name:S.club});if(c.error){set('нет доступа','#ff9a9a');return alert('Нет доступа к клубу: '+c.error.message)}cid=c.data}
const r=await sb.from('club_state').select('data,version').eq('club_id',cid).single();if(r.error)return set('⚠ '+r.error.message,'#ff9a9a');
const rd=r.data.data||{},hasC=(rd.students||[]).length+(rd.groups||[]).length,hasL=S.students.length+S.groups.length;ver=r.data.version;
if(hasC&&!hasL)take(rd,ver);
else if(hasL){const was=hasC?'слияние с облаком':'перенос локальных данных';take(merge(S,rd),ver);dirty=true;await push();
const v=await sb.from('club_state').select('data').eq('club_id',cid).single();const ok=!dirty&&!v.error&&JSON.stringify(cnt(v.data.data))==JSON.stringify(cnt(S));
alert((ok?'Готово ('+was+'). На сервере проверено: ':'Не удалось подтвердить на сервере. Локально: ')+cnt(S)+'. Локальные данные не удалены.')}
else{set('☁ облако пусто · готово','#9be5b0')}
window.addEventListener('online',sched);document.addEventListener('visibilitychange',async()=>{if(document.visibilityState=='visible'){if(dirty)return sched();const x=await sb.from('club_state').select('data,version').eq('club_id',cid).single();if(!x.error&&x.data.version>ver&&!dirty)take(x.data.data,x.data.version)}});
if(dirty)sched()}
function login(){const m=modal('<h2 style="margin-top:0">Вход в РУСЬ | TRAINER</h2><label>Эл. почта</label><input id="em" type="email" autocomplete="username"><label>Пароль (от 8 знаков)</label><input id="pw" type="password" autocomplete="current-password"><button class="b w" id="in">Войти</button><div class="g" style="margin-top:8px"><button class="b s" id="su">Регистрация владельца</button><button class="b s" id="rs">Забыли пароль</button></div><div class="mu" id="ms" style="margin-top:8px"></div>');
m.onclick=null;const v=i=>m.querySelector(i).value.trim(),say=t=>m.querySelector('#ms').textContent=t;
m.querySelector('#in').onclick=async()=>{const r=await sb.auth.signInWithPassword({email:v('#em'),password:v('#pw')});if(r.error)return say(r.error.message);uid=r.data.user.id;m.remove();boot()};
m.querySelector('#su').onclick=async()=>{const r=await sb.auth.signUp({email:v('#em'),password:v('#pw')});if(r.error)return say(r.error.message);say(r.data.session?'Аккаунт создан, нажмите «Войти».':'Проверьте почту и подтвердите адрес, затем нажмите «Войти».')};
m.querySelector('#rs').onclick=async()=>{const r=await sb.auth.resetPasswordForEmail(v('#em'),{redirectTo:location.origin});say(r.error?r.error.message:'Письмо для сброса пароля отправлено.')}}
async function out(){if(dirty&&!confirm('Есть несохранённые изменения. Выйти всё равно?'))return;await sb.auth.signOut();location.reload()}
async function init(){orig=window.save;window.save=function(){orig();dirty=true;sched()};
sb.auth.onAuthStateChange(ev=>{if(ev=='PASSWORD_RECOVERY'){const p=prompt('Новый пароль (от 8 знаков):');if(p)sb.auth.updateUser({password:p}).then(r=>alert(r.error?r.error.message:'Пароль изменён'))}});
const{data:{session}}=await sb.auth.getSession();if(!session){set('нужен вход','#ffd27a');return login()}uid=session.user.id;boot()}
const w=setInterval(()=>{if(typeof db!=='undefined'&&db){clearInterval(w);init()}},100);
})();
