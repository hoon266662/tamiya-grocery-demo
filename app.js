/* بقالة النور — منطق المتجر (نسخة تجريبية، البيانات من قاعدة مشتركة بتتحدث لحظياً) */
const K = {
  cart: 'bqala_cart_v3',
  orders: 'bqala_orders_v2',
  admin: 'bqala_admin_v2',
  seq: 'bqala_seq_v2',
  welcomed: 'bqala_welcomed_v1'
};
/* رقم تجريبي غير حقيقي — بيتغير من إعدادات صاحب المحل وقت التشغيل الفعلي */
const PHONE_LOCAL = '01000000000';

const state = { cat: 'all', q: '', adminTab: 'products', addOpen: false };

/* ---------- تخزين محلي ---------- */
function readJSON(key, fallback){
  try{ const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }catch(e){ return fallback; }
}
function writeJSON(key, val){
  try{ localStorage.setItem(key, JSON.stringify(val)); }catch(e){}
}
function cart(){ return readJSON(K.cart, {}); }
function saveCart(c){ writeJSON(K.cart, c); }
function orders(){ return readJSON(K.orders, []); }

/* ---------- مساعدات ---------- */
function norm(s){
  return (s||'').toString().toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/\s+/g,' ').trim();
}
function egp(n){
  const v = Math.round(Number(n)||0);
  return v.toLocaleString('en-US') + ' ج.م';
}
function shopName(){ return (Shop.shop && Shop.shop.name) || 'بقالة النور'; }
function shopCity(){ return (Shop.shop && Shop.shop.city) || 'طاميّة'; }
function shopPhone(){ return (Shop.shop && Shop.shop.phone) || PHONE_LOCAL; }
function catOf(id){
  return Shop.cats.find(c => c.id === id) || { id:'x', name:'منتجات', color:'#B07A2A' };
}
function prod(id){ return Shop.products.find(p => String(p.id) === String(id)); }
function cartCount(c){ c = c || cart(); return Object.values(c).reduce((a,b)=>a+(Number(b)||0),0); }
function cartTotal(c){
  c = c || cart();
  return Object.keys(c).reduce((sum,id)=>{
    const p = prod(id); if(!p) return sum;
    return sum + p.price * (Number(c[id])||0);
  },0);
}
function esc(s){
  return (s==null?'':String(s)).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
function toast(msg){
  let el = document.querySelector('.toast');
  if(!el){ el = document.createElement('div'); el.className='toast'; document.body.appendChild(el); }
  el.innerHTML = '<span>'+esc(msg)+'</span>';
  requestAnimationFrame(()=>el.classList.add('on'));
  clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('on'), 2200);
}
function go(hash){ location.hash = hash; }

/* ---------- السلة ---------- */
function addToCart(id, delta){
  const c = cart();
  const next = (Number(c[id])||0) + (delta==null?1:delta);
  if(next <= 0) delete c[id]; else c[id] = next;
  saveCart(c);
  renderCartBar();
  return c;
}

/* ---------- الهيدر وشريط السلة ---------- */
function headerHTML(){
  const n = cartCount();
  return `<header class="topbar">
    <div class="wrap row">
      <a class="brand" href="#/">
        <span class="mark">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <path d="M14 26h36l-3 24a6 6 0 0 1-6 5H23a6 6 0 0 1-6-5z" fill="#fff"/>
            <path d="M22 26c0-7 4-12 10-12s10 5 10 12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>
            <path d="M26 34v10M38 34v10" stroke="#2F6B4F" stroke-width="3" stroke-linecap="round"/>
          </svg>
        </span>
        <span>
          <h1>${esc(shopName())} — ${esc(shopCity())}</h1>
          <p>بقالة البيت توصلك لحد الباب</p>
        </span>
      </a>
      <div class="actions">
        <button class="iconbtn" onclick="playWelcome()" aria-label="سمع رسالة الترحيب">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2B211A" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 10v4h3l4 3.5v-11L7 10H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>
          </svg>
        </button>
        <button class="iconbtn" aria-label="السلة" onclick="go('#/cart')">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#2B211A" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 7h13l-1.6 9.5a2 2 0 0 1-2 1.5H9.6a2 2 0 0 1-2-1.6L6 4H3"/>
            <circle cx="9.5" cy="21" r="1.3" fill="#2B211A" stroke="none"/><circle cx="17" cy="21" r="1.3" fill="#2B211A" stroke="none"/>
          </svg>
          ${n>0?`<b class="badge-n">${n}</b>`:''}
        </button>
      </div>
    </div>
    <div class="demo-strip"><span><b>نسخة تجريبية للعرض:</b> الأسعار للعرض فقط، مفيش دفع أونلاين، ومفيش أي طلب بيتبعت لأي حد</span></div>
  </header>`;
}

function renderCartBar(){
  const el = document.getElementById('cartbar');
  if(!el) return;
  const r = (location.hash || '#/').replace('#','');
  const hide = r.indexOf('/cart')===0 || r.indexOf('/checkout')===0 || r.indexOf('/done')===0 || r.indexOf('/admin')===0;
  const c = cart(), n = cartCount(c), t = cartTotal(c);
  if(hide || n === 0){ el.innerHTML = ''; return; }
  el.innerHTML = `<div class="inner">
    <div class="count">${n}</div>
    <div>
      <div class="t">سلة المشتريات</div>
      <div class="total">${egp(t)}</div>
    </div>
    <button class="go" onclick="go('#/cart')">عرض السلة
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l-6 6 6 6"/></svg>
    </button>
  </div>`;
}

/* ---------- الرئيسية ---------- */
function productCard(p){
  const qty = Number(cart()[p.id]) || 0;
  const c = catOf(p.cat);
  const hasOffer = p.old_price && p.old_price > p.price;
  const foot = !p.available
    ? `<span class="unit" style="margin:0">غير متوفر حالياً</span>`
    : (qty > 0
      ? `<div class="stepper"><button data-dec="${p.id}" aria-label="تقليل">−</button><b>${qty}</b><button data-inc="${p.id}" aria-label="زيادة">+</button></div>`
      : `<button class="add" data-add="${p.id}" aria-label="أضف ${esc(p.name)}">+</button>`);
  return `<article class="pcard${p.available?'':' off'}">
    ${!p.available ? '<span class="oos">خلص</span>' : (hasOffer ? '<span class="offer">عرض</span>' : '')}
    <div class="thumb" style="background:${c.color}14">${iconHTML(p,56)}</div>
    <h4 class="name">${esc(p.name)}</h4>
    <div class="unit">${p.brand ? '«' + esc(p.brand) + '» · ' : ''}${esc(p.unit||'')}</div>
    ${p.offer ? `<div class="offerline">${esc(p.offer)}</div>` : ''}
    <div class="foot">
      <div class="price">${egp(p.price)}${hasOffer ? `<s>${egp(p.old_price)}</s>` : ''}</div>
      ${foot}
    </div>
  </article>`;
}

function filtered(){
  const q = norm(state.q);
  return Shop.products.filter(p =>
    (state.cat === 'all' || p.cat === state.cat) &&
    (!q || norm(p.name + ' ' + (p.brand || '') + ' ' + (p.unit || '')).includes(q))
  );
}

function gridHTML(){
  const list = filtered();
  if(!list.length){
    return `<div class="empty">
      <svg viewBox="0 0 64 64" fill="none" stroke="#B9A695" stroke-width="3"><circle cx="28" cy="28" r="16"/><path d="M40 40l12 12" stroke-linecap="round"/></svg>
      <div>مفيش نتائج للبحث ده. جرّب كلمة تانية.</div>
    </div>`;
  }
  return `<div class="grid" id="grid">${list.map(productCard).join('')}</div>`;
}

function renderHome(){
  const cat = Shop.cats.find(c=>c.id===state.cat);
  const updated = Shop.ts ? new Date(Shop.ts).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'}) : '';
  return `<div class="wrap">
    ${Shop.offline ? `<div class="notice-banner" style="margin-top:12px">مفيش نت دلوقتي — بتشوف آخر نسخة محفوظة من الأصناف.</div>` : ''}
    ${state.q || state.cat!=='all' ? '' : `
    <section class="hero">
      <span class="blob"></span><span class="blob2"></span>
      <h2>بقالة البيت توصلك لحد الباب</h2>
      <p>دي نسخة تجريبية للعرض — الطلب مش بيتبعت لأي حد. في النسخة الحقيقية الطلب بيوصل لصاحب المحل على واتساب.</p>
      <a class="cta" href="#products">اتفرج على الأصناف
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg>
      </a>
      <svg class="heroicon" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M12 26h40l-4 26a7 7 0 0 1-7 6H23a7 7 0 0 1-7-6z" fill="#fff" opacity=".92"/>
        <path d="M22 26c0-8 4-13 10-13s10 5 10 13" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".92"/>
        <circle cx="27" cy="36" r="3.4" fill="#C4552B"/><circle cx="38" cy="42" r="3.4" fill="#E39A2E"/>
      </svg>
    </section>`}

    <div class="search">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
      <input id="q" type="search" inputmode="search" placeholder="دوّر على صنف… طماطم، لبن، أرز" value="${esc(state.q)}" aria-label="بحث">
      <button class="clr" id="clr" style="display:${state.q?'grid':'none'}" aria-label="مسح البحث">✕</button>
    </div>

    <div class="chips">
      <button class="chip ${state.cat==='all'?'on':''}" data-cat="all">كل الأقسام</button>
      ${Shop.cats.map(c=>`<button class="chip ${state.cat===c.id?'on':''}" data-cat="${c.id}">
        <span class="dot" style="background:${state.cat===c.id?'#fff':c.color}"></span>${esc(c.name)}</button>`).join('')}
    </div>

    <div class="sechead">
      <h3>${cat ? esc(cat.name) : 'كل الأصناف'}</h3>
      <span id="count">${filtered().length} صنف</span>
      <span class="demo-tag">الأسعار للعرض فقط</span>
    </div>
    <div id="products">${gridHTML()}</div>
    <div class="updated">آخر تحديث للأسعار من المحل: ${updated}${Shop.offline?' (نسخة محفوظة)':''}</div>
    <div class="contact">
      <span>رقم المحل (تجريبي)</span>
      <span class="phonechip" dir="ltr">${esc(shopPhone())}</span>
    </div>
    <div class="footnote" style="padding-top:0">الرقم ده تجريبي للعرض — مش رقم حقيقي</div>
    <div class="footnote">الأسعار والأصناف دي للعرض التجريبي — مفيش أي طلب حقيقي بيتم</div>
    <button class="btn ghost sm" id="installBtn" style="display:none;margin-bottom:16px" onclick="installApp()">ثبّت التطبيق على الموبايل</button>
  </div>`;
}

function updateCount(){
  const el = document.getElementById('count');
  if(el) el.textContent = filtered().length + ' صنف';
}

/* ---------- راوتر ---------- */
function render(){
  const app = document.getElementById('app');
  const head = document.getElementById('head');
  if(head) head.innerHTML = headerHTML();
  const route = (location.hash || '#/').replace('#','');
  let html = '';
  if(!Shop.ready){
    html = `<div class="wrap"><div class="card empty" style="margin-top:20px">جاري تحميل الأصناف من المحل…</div></div>`;
  } else if(Shop.failed && !Shop.products.length){
    html = `<div class="wrap"><div class="card empty" style="margin-top:20px">
      <div>مش قادرين نجيب الأصناف دلوقتي. اتأكد من النت وجرّب تاني.</div>
      <div style="margin-top:14px"><button class="btn" onclick="Shop.refresh()">جرّب تاني</button></div>
    </div></div>`;
  } else if(route.indexOf('/cart') === 0) html = renderCartPage();
  else if(route.indexOf('/checkout') === 0) html = renderCheckoutPage();
  else if(route.indexOf('/done') === 0) html = renderDonePage();
  else if(route.indexOf('/admin') === 0) html = renderAdminPage();
  else {
    const m = route.match(/^\/c\/([a-z]+)/);
    state.cat = m ? m[1] : 'all';
    html = renderHome();
  }
  app.innerHTML = html;
  if(!route.startsWith('/admin')) window.scrollTo(0,0);
  updateCount();
  renderCartBar();
  bindInputs();
  if(window.installReady) document.getElementById('installBtn') && (document.getElementById('installBtn').style.display='flex');
}

function bindInputs(){
  const q = document.getElementById('q');
  if(q){
    q.addEventListener('input', e=>{
      state.q = e.target.value;
      const g = document.getElementById('products');
      if(g) g.innerHTML = gridHTML();
      const clr = document.getElementById('clr');
      if(clr) clr.style.display = state.q ? 'grid' : 'none';
      updateCount();
    });
  }
}

document.addEventListener('click', e=>{
  const t = e.target.closest('[data-add],[data-inc],[data-dec],[data-cat],[data-del]');
  if(!t) return;
  if(t.dataset.add){ addToCart(t.dataset.add, 1); const g=document.getElementById('products'); if(g) g.innerHTML = gridHTML(); else render(); toast('اتضاف للسلة'); }
  else if(t.dataset.inc){ addToCart(t.dataset.inc, 1); const g=document.getElementById('products'); if(g) g.innerHTML = gridHTML(); else render(); }
  else if(t.dataset.dec){ addToCart(t.dataset.dec, -1); const g=document.getElementById('products'); if(g) g.innerHTML = gridHTML(); else render(); }
  else if(t.dataset.cat){
    const id = t.dataset.cat;
    const target = id === 'all' ? '#/' : '#/c/' + id;
    if(location.hash === target) render(); else location.hash = target;
  }
  else if(t.dataset.del){ const c = cart(); delete c[t.dataset.del]; saveCart(c); render(); }
});

/* ---------- الترحيب الصوتي ---------- */
function maybeWelcome(){
  let seen = null;
  try{ seen = localStorage.getItem(K.welcomed); }catch(e){}
  if(seen) return;
  showWelcome();
}
function showWelcome(){
  const w = document.getElementById('welcome');
  if(!w) return;
  const n = document.getElementById('wName'), c = document.getElementById('wCity'), t = document.getElementById('wText');
  if(n) n.textContent = shopName();
  if(c) c.textContent = shopCity();
  if(t) t.textContent = (Shop.shop && Shop.shop.welcome_text) || '';
  w.hidden = false;
}
function startWelcome(play){
  try{ localStorage.setItem(K.welcomed, '1'); }catch(e){}
  const w = document.getElementById('welcome');
  if(w) w.hidden = true;
  if(play !== false) playWelcome();
}
function playWelcome(){
  const a = document.getElementById('welcomeAudio');
  if(!a){ return; }
  try{ a.currentTime = 0; }catch(e){}
  const p = a.play();
  if(p && p.catch) p.catch(()=>toast('الصوت مش راضي يشتغل — جرّب تضغط زرار الصوت تاني'));
}
function stopWelcome(){
  const a = document.getElementById('welcomeAudio');
  if(a){ try{ a.pause(); a.currentTime = 0; }catch(e){} }
  const bar = document.getElementById('audiobar');
  if(bar) bar.hidden = true;
}
function bindAudio(){
  const a = document.getElementById('welcomeAudio');
  const bar = document.getElementById('audiobar');
  if(!a || !bar) return;
  a.addEventListener('play', ()=>{ bar.hidden = false; });
  a.addEventListener('ended', ()=>{ bar.hidden = true; });
  a.addEventListener('pause', ()=>{ bar.hidden = true; });
}

/* ---------- التحديث اللحظي + PWA ---------- */
function startRefresh(){
  setInterval(()=>{ if(document.visibilityState === 'visible') Shop.refresh(); }, 60000);
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState === 'visible') Shop.refresh(); });
  window.addEventListener('focus', ()=>Shop.refresh());
  window.addEventListener('online', ()=>Shop.refresh());
}

function registerSW(){
  if(!('serviceWorker' in navigator)) return;
  if(location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}

let installEvt = null;
window.addEventListener('beforeinstallprompt', e=>{
  e.preventDefault();
  installEvt = e;
  window.installReady = true;
  const b = document.getElementById('installBtn');
  if(b) b.style.display = 'flex';
});
function installApp(){
  if(!installEvt) return;
  installEvt.prompt();
  installEvt = null;
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', async ()=>{
  bindAudio();
  Shop.on(()=>render());
  render();
  await Shop.load();
  startRefresh();
  registerSW();
  maybeWelcome();
});
