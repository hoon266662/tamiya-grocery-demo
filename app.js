/* بقالة النور — منطق المتجر (نسخة تجريبية، بيانات على المتصفح) */
const K = {
  products:'bqala_products_v2', cart:'bqala_cart_v2', orders:'bqala_orders_v1',
  pass:'bqala_pass_v1', seq:'bqala_seq_v1', auth:'bqala_auth'
};
const STORE_NAME = 'بقالة النور';
const STORE_AREA = 'مركز طاميّة — الفيوم';
/* رقم تجريبي غير حقيقي — بيتغير من هنا لرقم المحل الحقيقي وقت التشغيل الفعلي */
const PHONE_LOCAL = '01000000000';

const state = { cat:'all', q:'', adminTab:'products', addOpen:false };

/* ---------- storage ---------- */
function readJSON(key, fallback){
  try{ const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch(e){ return fallback; }
}
function writeJSON(key, val){
  try{ localStorage.setItem(key, JSON.stringify(val)); }catch(e){}
}
function products(){
  let list = readJSON(K.products, null);
  if(!Array.isArray(list) || !list.length){
    list = DEFAULT_PRODUCTS.map(p => Object.assign({}, p, { oos:false }));
    writeJSON(K.products, list);
  }
  return list;
}
function saveProducts(list){ writeJSON(K.products, list); }
function cart(){ return readJSON(K.cart, {}); }
function saveCart(c){ writeJSON(K.cart, c); }
function orders(){ return readJSON(K.orders, []); }
function adminPass(){ return localStorage.getItem(K.pass) || '1234'; }

/* ---------- helpers ---------- */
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
function catOf(id){ return CATS.find(c => c.id === id) || { name:'منتجات', color:'#B07A2A' }; }
function prod(id){ return products().find(p => p.id === id); }
function cartCount(c){ c = c || cart(); return Object.values(c).reduce((a,b)=>a+(Number(b)||0),0); }
function cartTotal(c){
  c = c || cart(); const list = products();
  return Object.keys(c).reduce((sum,id)=>{
    const p = list.find(x=>x.id===id); if(!p) return sum;
    return sum + p.price * (Number(c[id])||0);
  },0);
}
function esc(s){ return (s==null?'':String(s)).replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
function toast(msg){
  let el = document.querySelector('.toast');
  if(!el){ el = document.createElement('div'); el.className='toast'; document.body.appendChild(el); }
  el.innerHTML = '<span>'+esc(msg)+'</span>';
  requestAnimationFrame(()=>el.classList.add('on'));
  clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('on'), 1800);
}
function go(hash){ location.hash = hash; }

/* ---------- cart actions ---------- */
function addToCart(id, delta){
  const c = cart();
  const next = (Number(c[id])||0) + (delta==null?1:delta);
  if(next <= 0) delete c[id]; else c[id] = next;
  saveCart(c);
  renderCartBar();
  return c;
}

/* ---------- header / cart bar ---------- */
function headerHTML(){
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
          <h1>${STORE_NAME} — طاميّة</h1>
          <p>${STORE_AREA}</p>
        </span>
      </a>
      <button class="iconbtn" aria-label="السلة" onclick="go('#/cart')">
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#2B211A" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
          <path d="M6 7h13l-1.6 9.5a2 2 0 0 1-2 1.5H9.6a2 2 0 0 1-2-1.6L6 4H3"/>
          <circle cx="9.5" cy="21" r="1.3" fill="#2B211A" stroke="none"/><circle cx="17" cy="21" r="1.3" fill="#2B211A" stroke="none"/>
        </svg>
      </button>
    </div>
    <div class="demo-strip"><b>نسخة تجريبية:</b> الأسعار للعرض فقط، ومفيش دفع أونلاين، ومفيش أي طلب بيتبعت لأي حد</div>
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

/* ---------- home ---------- */
function productCard(p){
  const qty = Number(cart()[p.id]) || 0;
  const c = catOf(p.cat);
  const foot = p.oos
    ? `<span class="unit" style="margin:0">غير متوفر حالياً</span>`
    : (qty > 0
      ? `<div class="stepper"><button data-dec="${p.id}" aria-label="تقليل">−</button><b>${qty}</b><button data-inc="${p.id}" aria-label="زيادة">+</button></div>`
      : `<button class="add" data-add="${p.id}" aria-label="أضف ${esc(p.name)}">+</button>`);
  return `<article class="pcard">
    ${p.oos?'<span class="oos">خلص</span>':''}
    <div class="thumb" style="background:${c.color}14">${iconHTML(p,56)}</div>
    <h4 class="name">${esc(p.name)}</h4>
    <div class="unit">${p.brand ? '«' + esc(p.brand) + '» · ' : ''}${esc(p.unit||'')}</div>
    <div class="foot">
      <div class="price">${egp(p.price)}</div>
      ${foot}
    </div>
  </article>`;
}

function gridHTML(){
  const q = norm(state.q);
  const list = products().filter(p =>
    (state.cat === 'all' || p.cat === state.cat) && (!q || norm(p.name + ' ' + (p.brand || '')).includes(q))
  );
  if(!list.length){
    return `<div class="empty">
      <svg viewBox="0 0 64 64" fill="none" stroke="#B9A695" stroke-width="3"><circle cx="28" cy="28" r="16"/><path d="M40 40l12 12" stroke-linecap="round"/></svg>
      <div>مفيش نتائج للبحث ده. جرّب كلمة تانية.</div>
    </div>`;
  }
  return `<div class="grid" id="grid">${list.map(productCard).join('')}</div>`;
}

function renderHome(){
  const cat = CATS.find(c=>c.id===state.cat);
  return `<div class="wrap">
    ${state.q || state.cat!=='all' ? '' : `
    <section class="hero">
      <span class="blob"></span><span class="blob2"></span>
      <h2>بقالة البيت توصلك لحد الباب</h2>
      <p>اطلب من موبايلك في دقيقة، وصاحب المحل يجهّز الطلب ويكلمك. الدفع عند الاستلام.</p>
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
      ${CATS.map(c=>`<button class="chip ${state.cat===c.id?'on':''}" data-cat="${c.id}">
        <span class="dot" style="background:${state.cat===c.id?'#fff':c.color}"></span>${c.name}</button>`).join('')}
    </div>

    <div class="sechead">
      <h3>${cat ? cat.name : 'كل الأصناف'}</h3>
      <span id="count"></span>
      <span class="demo-tag">أسعار تجريبية</span>
    </div>
    <div id="products">${gridHTML()}</div>
    <div class="contact">
      <span>رقم المحل (تجريبي)</span>
      <span class="phonechip" dir="ltr">${PHONE_LOCAL}</span>
    </div>
    <div class="footnote" style="padding-top:0">الرقم ده تجريبي للعرض — مش رقم حقيقي</div>
    <div class="footnote">نسخة تجريبية للعرض — البيانات محفوظة على المتصفح فقط</div>
  </div>`;
}

function updateCount(){
  const el = document.getElementById('count');
  if(!el) return;
  const q = norm(state.q);
  const n = products().filter(p => (state.cat==='all'||p.cat===state.cat) && (!q || norm(p.name + ' ' + (p.brand||'')).includes(q))).length;
  el.textContent = n + ' صنف';
}

/* ---------- router ---------- */
function render(){
  const app = document.getElementById('app');
  const route = (location.hash || '#/').replace('#','');
  let html = '';
  if(route.indexOf('/cart') === 0) html = renderCartPage();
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

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', ()=>{
  document.getElementById('head').innerHTML = headerHTML();
  render();
});
