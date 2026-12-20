/* Спільний модуль відгуків для всіх сторінок прототипу.
   Кожен відгук іде одразу в Google Форму окремим рядком, без відкриття форми.
   Імʼя й роль питаємо один раз і памʼятаємо для всіх сторінок. */
(function(){
const POST='https://docs.google.com/forms/d/e/1FAIpQLSf6mPWPijcsb9uj9hRctnpC0jrA0cI8I63MFLR81uopsgObpA/formResponse';
const E={name:'entry.1463671402',role:'entry.1559818043',text:'entry.1241761249'};
const ROLES=['Мерчендайзер','Супервайзер','Менеджер','Адміністратор','Клієнт','Інше'];
const VV={yes:'Все так, потрібно',alt:'Зробити інакше',no:'Не потрібно'};
const ld=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let me=ld('proto-user',{name:'',role:''});
let log=ld('proto-fb-log',[]); // {id,sec,title,v,c,t,st:'sent'|'queue'|'sending'}
log.forEach(x=>{if(x.st==='sending')x.st='queue'});
const save=()=>sv('proto-fb-log',log);
let cur=null,vote=null,editMe=false,busy=false;

const css=`.fbx-dim{position:fixed;inset:0;background:#0008;z-index:1000;opacity:0;pointer-events:none;transition:opacity .2s}
.fbx-dim.on{opacity:1;pointer-events:auto}
.fbx{position:fixed;left:50%;bottom:0;width:min(520px,100%);z-index:1001;background:var(--bg);color:var(--ink);border-radius:26px 26px 0 0;padding:14px 18px calc(22px + env(safe-area-inset-bottom));transform:translate(-50%,105%);transition:transform .25s;max-height:90vh;overflow-y:auto;font-family:Manrope,system-ui,sans-serif;box-shadow:0 -10px 40px -10px #0006}
.fbx.on{transform:translate(-50%,0)}
.fbx .grab{width:40px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 12px}
.fbx h3{margin:0;font-size:19px;font-weight:800;line-height:1.2}
.fbx .m{color:var(--mute);font-size:13px}
.fbx .vote{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px 0}
.fbx .vote button,.fbx .chips button{border:0;cursor:pointer;font:inherit;color:var(--ink);min-height:52px;border-radius:14px;background:var(--card);font-weight:700;font-size:13px;line-height:1.15;padding:4px 8px}
.fbx .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.fbx .chips button{min-height:40px;padding:0 12px}
.fbx .vote button.on,.fbx .chips button.on{background:var(--acc);color:var(--accInk)}
.fbx label{display:block;margin-top:10px}.fbx label span{display:block;font-size:12px;font-weight:700;color:var(--mute);margin:0 0 6px 4px}
.fbx input,.fbx textarea{width:100%;box-sizing:border-box;min-height:48px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:10px 14px;font:inherit;font-size:16px}
.fbx textarea{min-height:84px;resize:vertical}
.fbx .go{display:flex;align-items:center;justify-content:center;width:100%;min-height:52px;border:0;border-radius:16px;background:var(--acc);color:var(--accInk);font:inherit;font-weight:800;font-size:15px;cursor:pointer;margin-top:12px}
.fbx .go:disabled{opacity:.35;cursor:not-allowed}
.fbx .ghost{background:var(--card);color:var(--ink);margin-top:8px}
.fbx .me{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px}
.fbx .lnk{border:0;background:none;color:var(--ink);font:inherit;font-weight:700;font-size:13px;text-decoration:underline;cursor:pointer;padding:6px 0;min-height:32px}
.fbx .msg{border-radius:14px;padding:12px 14px;margin-top:12px;font-weight:700;font-size:14px}
.fbx .ok{background:var(--up);color:#fff}.fbx .err{background:var(--card);border:1.5px solid var(--down);color:var(--ink)}
.fbx .it{display:flex;gap:10px;justify-content:space-between;padding:10px 0;border-top:1px solid var(--line);font-size:14px}
.fbx .it:first-child{border-top:0}
.fbx .pill{font-size:11px;font-weight:700;padding:3px 9px;border-radius:10px;background:var(--card);white-space:nowrap;align-self:flex-start}
.fbx .pill.s{background:var(--up);color:#fff}
@media(prefers-reduced-motion:reduce){.fbx,.fbx-dim{transition:none}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const dim=document.createElement('div');dim.className='fbx-dim';
const box=document.createElement('div');box.className='fbx';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
document.body.append(dim,box);
const show=()=>{box.classList.add('on');dim.classList.add('on')};
const hide=()=>{box.classList.remove('on');dim.classList.remove('on');cur=null};
dim.addEventListener('click',hide);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box.classList.contains('on'))hide()});

function post(item){
 const body=new URLSearchParams();
 body.append(E.name,me.name);body.append(E.role,me.role);
 body.append(E.text,'['+item.sec+' · '+item.title+'] '+VV[item.v]+(item.c?': '+item.c:''));
 return fetch(POST,{method:'POST',mode:'no-cors',body});
}
function flush(){
 const q=log.filter(x=>x.st==='queue');if(!q.length||!me.name)return Promise.resolve(0);
 return q.reduce((p,x)=>p.then(()=>{if(x.st!=='queue')return;x.st='sending';return post(x).then(()=>{x.st='sent';save()},e=>{x.st='queue';throw e})}),Promise.resolve()).then(()=>q.length,()=>0);
}
addEventListener('online',()=>flush().then(n=>{if(n)changed()}));
setTimeout(()=>flush().then(n=>{if(n)changed()}),1500);
function changed(){try{FB.onChange&&FB.onChange()}catch(e){}}

function form(state){
 const needMe=!me.name||!me.role||editMe;

 box.innerHTML='<div class="grab"></div><h3>Відгук: '+esc(cur.title)+'</h3><div class="m">'+esc(cur.sec)+'</div>'
 +(needMe?'<label><span>Ваше імʼя (запитуємо один раз)</span><input id="fbx-n" value="'+esc(me.name)+'" placeholder="Імʼя та прізвище" autocomplete="name"></label><div class="chips" id="fbx-r">'+ROLES.map(r=>'<button type="button" data-r="'+r+'" class="'+(me.role===r?'on':'')+'">'+r+'</button>').join('')+'</div>'
   :'<div class="me"><span class="m">Від: <b style="color:var(--ink)">'+esc(me.name)+'</b> · '+esc(me.role)+'</span><button type="button" class="lnk" data-x="me">Змінити</button></div>')
 +'<div class="vote">'+Object.entries(VV).map(([k,t])=>'<button type="button" data-v="'+k+'" class="'+(vote===k?'on':'')+'">'+t+'</button>').join('')+'</div>'
 +'<label style="margin-top:0"><span>Що змінити, додати чи прибрати?</span><textarea id="fbx-c" placeholder="Необовʼязково">'+esc(cur.c||'')+'</textarea></label>'
 +(state==='err'?'<div class="msg err">Не вдалося надіслати: немає зʼєднання. Відгук збережено на цьому пристрої й піде сам, коли зʼявиться мережа.</div>':'')
 +'<button type="button" class="go" id="fbx-go">Надіслати</button>'
 +'<button type="button" class="go ghost" data-x="hist">Мої відгуки'+(log.length?' ('+log.length+')':'')+'</button>';
 check();
}
const $=i=>document.getElementById(i);
function check(){const b=$('fbx-go');if(!b)return;const nm=$('fbx-n')?$('fbx-n').value.trim():me.name;b.disabled=busy||!((vote||($('fbx-c').value||'').trim())&&nm&&me.role)}
function sent(){box.innerHTML='<div class="grab"></div><div class="msg ok" style="margin-top:0">✓ Надіслано. Дякуємо!</div><p class="m" style="margin:10px 2px 0">Відгук пішов організатору. Можете продовжувати клацати й залишати відгуки на інших екранах.</p><button type="button" class="go" data-x="close">Продовжити</button>'}

box.addEventListener('input',e=>{if(e.target.id==='fbx-c')cur.c=e.target.value;check()});
box.addEventListener('click',e=>{
 const t=e.target.closest('button');if(!t)return;
 if(t.dataset.v){vote=t.dataset.v;box.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b===t));check();return}
 if(t.dataset.r){me.role=t.dataset.r;box.querySelectorAll('[data-r]').forEach(b=>b.classList.toggle('on',b===t));check();return}
 const x=t.dataset.x;
 if(x==='me'){editMe=true;form();return}
 if(x==='close'){hide();return}
 if(x==='hist'){hist();return}
 if(x==='back'){cur?form():hide();return}
 if(t.id==='fbx-go'){
  const n=$('fbx-n');if(n){me.name=n.value.trim();}if(!me.name||!me.role)return;
  sv('proto-user',me);editMe=false;
  const item={id:Date.now(),sec:cur.sec,key:cur.key,title:cur.title,v:vote||'alt',c:($('fbx-c').value||'').trim(),t:new Date().toISOString(),st:'sending'};
  busy=true;t.textContent='Надсилаю…';t.disabled=true;
  log.unshift(item);save();
  post(item).then(()=>{item.st='sent';save();busy=false;vote=null;cur.c='';sent();changed()},
   ()=>{item.st='queue';save();busy=false;form('err');changed()});
 }
});
function hist(){
 box.innerHTML='<div class="grab"></div><h3>Мої відгуки</h3>'
 +(log.length?'<div style="margin-top:10px">'+log.map(i=>'<div class="it"><span><b>'+esc(i.sec+' · '+i.title)+'</b><br><span class="m">'+esc(VV[i.v]+(i.c?': '+i.c:''))+'</span></span><span class="pill '+(i.st==='sent'?'s':'')+'">'+(i.st==='sent'?'надіслано':i.st==='sending'?'надсилаю…':'у черзі')+'</span></div>').join('')+'</div>':'<p class="m">Поки порожньо.</p>')
 +(me.name?'<p class="m">Від: '+esc(me.name)+' · '+esc(me.role)+'</p>':'')
 +'<button type="button" class="go ghost" data-x="'+(cur?'back':'close')+'">'+(cur?'Назад':'Закрити')+'</button>';
 show();
}
const FB={
 open(sec,key,title){cur={sec,key,title,c:''};vote=null;busy=false;editMe=false;form();show();setTimeout(()=>{const f=$('fbx-n')&&!me.name?$('fbx-n'):null;f&&f.focus()},250)},
 history(){cur=null;hist()},
 sentFor(sec,key){return log.some(i=>i.sec===sec&&i.key===key)},
 count(){return log.length},
 onChange:null
};
window.FB=FB;
})();
