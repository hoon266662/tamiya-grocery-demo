/* لوحة صاحب المحل — إدارة متجر كاملة (مخزون، طلبات، مبيعات، أرباح) */
const A = { list: [], orders: [], cat: 'all', addOpen: false, loaded: false, busy: false };

async function adminRpc(fn, args){
  const r = await sbRpc(fn, args);
  if(r && r.ok === false) throw new Error(r.error || 'مش قادر أكمّل');
  return r ? r.data : null;
}
function adminSession(){
  try{ return JSON.parse(sessionStorage.getItem(K.admin) || 'null'); }catch(e){ return null; }
}
function lowStockLimit(){ return Number((Shop.shop && Shop.shop.low_stock) || 5) || 5; }
function money(n){ return egp(Math.round(Number(n) || 0)); }

function adminLogin(){
  const pin = (document.getElementById('pw').value || '').trim();
  const btn = document.querySelector('#loginForm button');
  if(!pin){ document.getElementById('pw').closest('.field').classList.add('bad'); return; }
  btn.disabled = true; btn.textContent = 'بيدخل…';
  adminRpc('grocery_admin_check', { p_shop: SHOP_SLUG, p_pin: pin }).then(shop=>{
    sessionStorage.setItem(K.admin, JSON.stringify({ pin: pin, name: shop.name }));
    A.loaded = false; A.list = []; A.orders = [];
    render(); toast('أهلاً بيك — أنت في لوحة المحل');
    loadAdmin();
  }).catch(err=>{
    btn.disabled = false; btn.textContent = 'دخول';
    const f = document.getElementById('pw').closest('.field');
    f.classList.add('bad');
    f.querySelector('.err').textContent = err.message || 'الرقم السري غلط';
  });
}

function adminLoginHTML(){
  return `<div class="wrap">
    <div class="page-head">${backBtn('#/')}<h2>لوحة صاحب المحل</h2></div>
    <div class="card">
      <div style="text-align:center;margin-bottom:14px">
        <div style="width:64px;height:64px;border-radius:18px;background:#F3F7F4;display:grid;place-items:center;margin:0 auto 10px">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#2F6B4F" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4" fill="#2F6B4F"/></svg>
        </div>
        <div style="font-size:14px;color:var(--muted)">ادخل الرقم السري عشان تدير المتجر</div>
      </div>
      <form id="loginForm" onsubmit="event.preventDefault();adminLogin()">
        <div class="field"><label for="pw">الرقم السري</label>
          <input id="pw" type="password" inputmode="numeric" placeholder="••••" autocomplete="off">
          <div class="err">الرقم السري غلط</div>
        </div>
        <button class="btn" type="submit">دخول</button>
      </form>
      <div class="hint" style="text-align:center;margin-top:10px">الرقم السري مع صاحب المحل — تقدر تغيّره من الإعدادات.</div>
    </div>
  </div>`;
}

async function loadAdmin(){
  const s = adminSession(); if(!s) return;
  A.busy = true; render();
  try{
    const [rows, ords] = await Promise.all([
      adminRpc('grocery_admin_products', { p_shop: SHOP_SLUG, p_pin: s.pin }),
      adminRpc('grocery_admin_orders', { p_shop: SHOP_SLUG, p_pin: s.pin })
    ]);
    A.list = Array.isArray(rows) ? rows : [];
    A.orders = (Array.isArray(ords) ? ords : []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    A.loaded = true;
  }catch(e){
    toast('مش قادر أجيب البيانات: ' + e.message);
    if(/الرقم|محاولات/.test(e.message || '')) sessionStorage.removeItem(K.admin);
  }
  A.busy = false;
  render();
}

/* ---------- حسابات ---------- */
function dayKey(d){ const x = new Date(d); return x.getFullYear() + '-' + (x.getMonth()+1) + '-' + x.getDate(); }
function stats(){
  const limit = lowStockLimit();
  const today = dayKey(new Date());
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  let todayTotal = 0, todayCount = 0, monthTotal = 0, monthCount = 0, monthProfit = 0, missingCost = false;
  const byDay = {};
  for(let i = 6; i >= 0; i--){
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    byDay[dayKey(d)] = 0;
  }
  const sold = {};
  A.orders.forEach(o=>{
    const d = new Date(o.created_at);
    const total = Number(o.total) || 0;
    if(dayKey(d) === today){ todayTotal += total; todayCount++; }
    if(d >= monthStart){ monthTotal += total; monthCount++; }
    const k = dayKey(d);
    if(byDay[k] !== undefined) byDay[k] += total;
    (o.items || []).forEach(it=>{
      const qty = Number(it.qty) || 0;
      sold[String(it.id)] = (sold[String(it.id)] || 0) + qty;
      if(d >= monthStart){
        const p = A.list.find(x => String(x.id) === String(it.id));
        const cost = p ? Number(p.cost) : NaN;
        if(p && isFinite(cost) && p.cost !== null && p.cost !== '') monthProfit += (Number(it.price) - cost) * qty;
        else missingCost = true;
      }
    });
  });
  const low = A.list.filter(p => Number(p.stock) > 0 && Number(p.stock) <= limit);
  const out = A.list.filter(p => Number(p.stock) <= 0);
  const maxDay = Math.max(1, ...Object.values(byDay));
  return { limit, todayTotal, todayCount, monthTotal, monthCount, monthProfit, missingCost,
           byDay, sold, low, out, maxDay };
}

function kpi(label, value, note){
  return `<div class="kpi"><div class="kpi-l">${esc(label)}</div><div class="kpi-v">${value}</div>${note?`<div class="kpi-n">${esc(note)}</div>`:''}</div>`;
}

function adminHomeHTML(){
  const s = stats();
  return `<div class="notice-banner" style="text-align:start">أرقام تجريبية للعرض — بتترجع لوحدها كل ٦ ساعات.</div>
  <div class="kpis">
    ${kpi('مبيعات اليوم', money(s.todayTotal))}
    ${kpi('طلبات اليوم', s.todayCount)}
    ${kpi('أصناف قربت تخلص', s.low.length, 'أقل من ' + s.limit)}
    ${kpi('ربح إجمالي تقديري قبل المصاريف', money(s.monthProfit), s.missingCost ? 'فيه أصناف من غير تكلفة' : 'تقديري')}
  </div>
  ${s.out.length ? `<div class="card" style="margin-bottom:12px">
    <div class="card-h">خلص من المخزن (${s.out.length})</div>
    ${s.out.slice(0,6).map(p=>`<div class="minirow"><span>${esc(p.name)}</span><b class="danger">خلص</b></div>`).join('')}
    <div class="hint">الأصناف دي مش ظاهرة للزباين دلوقتي.</div>
  </div>` : ''}
  <div class="card">
    <div class="card-h">قرب يخلص (${s.low.length})</div>
    ${s.low.length ? s.low.slice(0,8).map(p=>`<div class="minirow"><span>${esc(p.name)}</span><b class="warn">${p.stock} متبقي</b></div>`).join('') : `<div class="hint">كل الأصناف كمياتها كويسة.</div>`}
  </div>
  <div class="card" style="margin-top:12px">
    <div class="card-h">آخر الطلبات (معاينة)</div>
    ${A.orders.length ? A.orders.slice(0,4).map(o=>`<div class="minirow"><span>#${o.id} · ${new Date(o.created_at).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'})}</span><b>${money(o.total)}</b></div>`).join('') : `<div class="hint">لسه مفيش طلبات معاينة.</div>`}
  </div>`;
}

function adminProductsHTML(){
  const all = A.list;
  const s = stats();
  const list = (A.cat && A.cat !== 'all') ? all.filter(p => p.cat === A.cat) : all;
  const cats = Shop.cats;
  return `<div class="card">
    <div class="card-h">الأصناف (${all.length})<button class="btn sm" style="width:auto;margin-inline-start:auto;padding:8px 14px;box-shadow:none" onclick="A.addOpen=!A.addOpen;render()">+ صنف جديد</button></div>
    <select id="adminCat" class="adm-select">
      <option value="all" ${(A.cat==='all')?'selected':''}>كل الأقسام (${all.length})</option>
      ${cats.map(c=>`<option value="${c.id}" ${A.cat===c.id?'selected':''}>${esc(c.name)} (${all.filter(p=>p.cat===c.id).length})</option>`).join('')}
    </select>
    ${A.addOpen ? `
    <form id="addForm" class="addform">
      <input name="name" placeholder="اسم الصنف" required>
      <input name="brand" placeholder="الماركة (اختياري)">
      <div class="two">
        <input name="price" placeholder="السعر" inputmode="decimal" required>
        <input name="unit" placeholder="الوحدة (كيلو، علبة…)">
      </div>
      <div class="two">
        <input name="stock" placeholder="الكمية" inputmode="numeric">
        <input name="cost" placeholder="سعر التكلفة (اختياري)" inputmode="decimal">
      </div>
      <div class="two">
        <select name="cat">${cats.map(c=>`<option value="${c.id}" ${A.cat===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
        <button class="btn sm" type="submit" style="padding:11px">أضف الصنف</button>
      </div>
    </form>` : ''}
    ${A.busy && !all.length ? `<div class="empty">جاري تحميل الأصناف…</div>` : ''}
    ${list.map(p=>{
      const q = Number(p.stock);
      const low = q > 0 && q <= s.limit;
      const costTxt = (p.cost === null || p.cost === undefined || p.cost === '') ? '' : p.cost;
      return `<div class="prow">
      <div class="thumb" style="background:${catOf(p.cat).color}14">${iconHTML(p,26)}</div>
      <div class="fields">
        <input class="w" value="${esc(p.name)}" data-pid="${p.id}" data-f="name" aria-label="اسم الصنف">
        <input value="${esc(p.brand||'')}" data-pid="${p.id}" data-f="brand" aria-label="الماركة" placeholder="الماركة (اختياري)">
        <div class="sub">
          <input value="${p.price}" data-pid="${p.id}" data-f="price" inputmode="decimal" aria-label="السعر">
          <input value="${esc(p.unit||'')}" data-pid="${p.id}" data-f="unit" aria-label="الوحدة" placeholder="الوحدة">
          <select data-pid="${p.id}" data-f="cat" aria-label="القسم">
            ${cats.map(c=>`<option value="${c.id}" ${c.id===p.cat?'selected':''}>${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="sub" style="grid-template-columns:1fr 1fr 1fr">
          <input value="${p.old_price==null?'':p.old_price}" data-pid="${p.id}" data-f="old_price" inputmode="decimal" placeholder="قبل العرض">
          <input value="${esc(p.offer||'')}" data-pid="${p.id}" data-f="offer" placeholder="نص العرض">
          <input value="${costTxt}" data-pid="${p.id}" data-f="cost" inputmode="decimal" placeholder="التكلفة" aria-label="سعر التكلفة">
        </div>
        <div class="meta">
          <label class="avail"><input type="checkbox" data-pid="${p.id}" data-f="available" ${p.available?'checked':''}> متوفر</label>
          <span class="stockbox">
            <input value="${q}" data-pid="${p.id}" data-f="stock" inputmode="numeric" aria-label="الكمية">
            <span class="stocklbl ${q<=0?'danger':(low?'warn':'')}">${q<=0?'خلص':(low?'قرب يخلص':'الكمية')}</span>
          </span>
          <span class="muted">${egp(p.price)}</span>
          <button data-pdel="${p.id}">حذف</button>
        </div>
      </div>
    </div>`;}).join('')}
  </div>
  <div class="hint" style="text-align:center;margin-top:10px">أي تعديل بيتحفظ على السيرفر، والزباين بيشوفوه على طول. الأصناف اللي كميتها صفر بتختفي من عرض الزباين.</div>
  <div style="margin-top:10px"><button class="btn ghost sm" onclick="loadAdmin()">تحديث البيانات من السيرفر</button></div>`;
}

function adminOrdersHTML(){
  if(!A.orders.length) return `<div class="card empty">
    <svg viewBox="0 0 64 64" fill="none" stroke="#B9A695" stroke-width="3"><path d="M16 12h32v40l-6-4-6 4-6-4-6 4-8-4z"/><path d="M24 24h16M24 32h16M24 40h9"/></svg>
    <div>لسه مفيش طلبات معاينة.</div>
  </div>`;
  return `<div class="notice-banner" style="text-align:start">طلبات (معاينة) — دي طلبات معاينة مش حقيقية، ومحفوظ فيها الأصناف والإجمالي والوقت بس. مفيش أي اسم أو تليفون أو عنوان.</div>
  ${A.orders.map(o=>{
    const items = o.items || [];
    const qty = items.reduce((a,b)=>a+(Number(b.qty)||0),0);
    return `<div class="order">
      <div class="orow">
        <b>طلب #${o.id}</b>
        <span class="status ${o.status==='done'?'done':'new'}">${o.status==='done'?'اتنفذ':'جديد'}</span>
        <span class="muted" style="margin-inline-start:auto">${new Date(o.created_at).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'})}</span>
      </div>
      <div style="margin:6px 0 4px">${items.map(i=>esc(i.name)+' × '+i.qty).join('، ')}</div>
      <div class="orow"><span>${qty} صنف · <b>${egp(o.total)}</b></span>
        <button class="btn ghost sm" style="width:auto;padding:7px 12px;margin-inline-start:auto" data-ostatus="${o.id}" data-st="${o.status==='done'?'new':'done'}">${o.status==='done'?'رجّعه جديد':'علّمه اتنفذ'}</button>
      </div>
    </div>`;}).join('')}`;
}

function adminSalesHTML(){
  const s = stats();
  const days = Object.keys(s.byDay);
  return `<div class="notice-banner" style="text-align:start">أرقام تجريبية للعرض — بتترجع لوحدها كل ٦ ساعات.</div>
  <div class="kpis two">
    ${kpi('مبيعات اليوم', money(s.todayTotal), s.todayCount + ' طلب')}
    ${kpi('مبيعات الشهر', money(s.monthTotal), s.monthCount + ' طلب')}
  </div>
  <div class="card">
    <div class="card-h">آخر ٧ أيام</div>
    <div class="chart">
      ${days.map(d=>{
        const v = s.byDay[d];
        const h = Math.round((v / s.maxDay) * 100);
        const label = d.split('-').slice(1).join('/');
        return `<div class="bar-wrap"><div class="bar-v">${v?Math.round(v):''}</div><div class="bar" style="height:${Math.max(4,h)}%"></div><div class="bar-l">${label}</div></div>`;
      }).join('')}
    </div>
    <div class="hint" style="text-align:center">المبيعات بتحسب من طلبات المعاينة — أرقام تجريبية للعرض.</div>
  </div>
  <div class="card" style="margin-top:12px">
    <div class="card-h">أكتر ٥ أصناف مبيعاً</div>
    ${Object.entries(s.sold).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,qty])=>{
      const p = A.list.find(x=>String(x.id)===String(id));
      return `<div class="minirow"><span>${esc(p?p.name:'صنف محذوف')}</span><b>${qty} قطعة</b></div>`;
    }).join('') || `<div class="hint">لسه مفيش مبيعات.</div>`}
  </div>`;
}

function adminProfitHTML(){
  const s = stats();
  const rows = Object.entries(s.sold).map(([id,qty])=>{
    const p = A.list.find(x=>String(x.id)===String(id));
    if(!p) return null;
    const cost = (p.cost === null || p.cost === undefined || p.cost === '') ? null : Number(p.cost);
    const price = Number(p.price);
    const profit = cost === null ? null : (price - cost) * qty;
    return { name: p.name, qty: qty, price: price, cost: cost, profit: profit };
  }).filter(Boolean).sort((a,b)=>(b.profit||0)-(a.profit||0));
  return `<div class="notice-banner" style="text-align:start">أرقام تجريبية للعرض — بتترجع لوحدها كل ٦ ساعات.</div>
  <div class="kpis two">
    ${kpi('ربح إجمالي تقديري قبل المصاريف', money(s.monthProfit), s.missingCost ? 'ناقص أصناف من غير تكلفة' : 'كل الأصناف ليها تكلفة')}
    ${kpi('مبيعات الشهر', money(s.monthTotal), s.monthCount + ' طلب')}
  </div>
  <div class="hint" style="text-align:start;margin:-2px 0 10px">ده مش صافي الربح — المصاريف (إيجار، كهربا، مواصلات، وقت) مش محسوبة.</div>
  ${s.missingCost ? `<div class="notice-banner" style="text-align:start">فيه أصناف من غير سعر تكلفة — الأصناف دي مش داخلة في حساب الربح. حدّد التكلفة من تبويب الأصناف عشان الربح يبقى دقيق.</div>` : ''}
  <div class="card">
    <div class="card-h">الربح التقديري لكل صنف (من طلبات المعاينة)</div>
    ${rows.length ? rows.map(r=>`<div class="prow2">
      <span>${esc(r.name)}<i>${r.qty} × ${egp(r.price)}${r.cost===null?' · من غير تكلفة':' · التكلفة '+egp(r.cost)}</i></span>
      <b class="${r.profit===null?'muted':(r.profit>=0?'ok':'danger')}">${r.profit===null?'—':egp(r.profit)}</b>
    </div>`).join('') : `<div class="hint">لسه مفيش مبيعات تتحسب.</div>`}
  </div>`;
}

function adminSettingsHTML(){
  const sh = Shop.shop || {};
  return `<div class="card">
    <div class="card-h">بيانات المحل</div>
    <form id="shopForm">
      <div class="field"><label>اسم المحل</label><input name="name" value="${esc(sh.name||'')}" required></div>
      <div class="field"><label>المدينة / المركز</label><input name="city" value="${esc(sh.city||'')}" required></div>
      <div class="field"><label>رقم التليفون (تجريبي)</label><input name="phone" value="${esc(sh.phone||'')}" inputmode="tel"></div>
      <div class="field"><label>تنبيه «قرب يخلص» عند كمية أقل من</label><input name="low" value="${esc(lowStockLimit())}" inputmode="numeric"></div>
      <div class="field"><label>نص رسالة الترحيب الصوتية</label><textarea name="welcome">${esc(sh.welcome_text||'')}</textarea></div>
      <button class="btn sm" type="submit">حفظ بيانات المحل</button>
    </form>
  </div>
  <div class="card" style="margin-top:12px">
    <div class="card-h">تغيير الرقم السري</div>
    <form id="passForm">
      <div class="field"><input name="nw" type="password" inputmode="numeric" placeholder="الرقم السري الجديد (٦ أرقام على الأقل)"></div>
      <button class="btn sm" type="submit">حفظ الرقم السري</button>
    </form>
  </div>
  <div class="card" style="margin-top:12px">
    <div class="card-h">النسخة التجريبية</div>
    <div class="hint" style="margin-bottom:10px">الأصناف والأسعار والمخزون محفوظين على سيرفر مشترك. الطلبات معاينة بس، وبتترجع للوضع الأصلي كل ٦ ساعات.</div>
    <button class="btn ghost sm" onclick="sessionStorage.removeItem(K.admin);go('#/')">خروج</button>
  </div>`;
}

function renderAdminPage(){
  const s = adminSession();
  if(!s) return adminLoginHTML();
  if(!A.loaded && !A.busy) loadAdmin();
  const tab = state.adminTab || 'home';
  const tabs = [['home','الرئيسية'],['products','الأصناف'],['orders','طلبات (معاينة)'],['sales','المبيعات'],['profit','الأرباح'],['settings','الإعدادات']];
  return `<div class="wrap">
    <div class="admin-head">
      ${backBtn('#/')}
      <h2 style="font-size:17px">لوحة صاحب المحل</h2>
      <span class="badge" style="margin-inline-start:auto">نسخة تجريبية</span>
    </div>
    <div class="tabs scroll">
      ${tabs.map(([id,label])=>`<button data-atab="${id}" class="${tab===id?'on':''}">${label}</button>`).join('')}
    </div>
    ${A.busy && !A.loaded ? `<div class="card empty">جاري تحميل بيانات المحل…</div>` :
      tab==='products' ? adminProductsHTML() :
      tab==='orders' ? adminOrdersHTML() :
      tab==='sales' ? adminSalesHTML() :
      tab==='profit' ? adminProfitHTML() :
      tab==='settings' ? adminSettingsHTML() : adminHomeHTML()}
  </div>`;
}

/* ---------- أحداث ---------- */
document.addEventListener('submit', e=>{
  const f = e.target;
  if(f.id === 'coForm'){ e.preventDefault(); submitOrder(); return; }
  if(f.id === 'addForm'){
    e.preventDefault();
    const s = adminSession(); if(!s) return;
    const name = f.name.value.trim();
    const price = Number(arDigits(f.price.value).replace(/[^\d.]/g,''));
    if(!name || !isFinite(price) || price <= 0){ toast('اكتب اسم وسعر صح'); return; }
    const shapeByCat = { veg:'fruit', dairy:'box', dry:'bag', oils:'bottle', canned:'can', frozen:'frozen', spices:'spice', bakery:'bread', drinks:'carton', clean:'bottle', care:'pump' };
    const colorByCat = { veg:'#D9432F', dairy:'#2F6F8F', dry:'#C39A3E', oils:'#E8C24A', canned:'#B24A3A', frozen:'#3B7FA6', spices:'#9C5B2A', bakery:'#D9A85F', drinks:'#E8811F', clean:'#4C7FBF', care:'#8E6BB5' };
    const cat = f.cat.value;
    const stock = Number(arDigits(f.stock.value).replace(/[^\d]/g,'')) || 0;
    const costRaw = arDigits(f.cost.value).replace(/[^\d.]/g,'');
    adminRpc('grocery_admin_add', {
      p_shop: SHOP_SLUG, p_pin: s.pin, p_cat: cat, p_name: name,
      p_brand: (f.brand.value||'').trim(), p_unit: (f.unit.value||'').trim() || 'قطعة',
      p_price: price, p_old_price: null, p_offer: null,
      p_shape: shapeByCat[cat] || 'box', p_c1: colorByCat[cat] || '#B07A2A', p_c2: '#6E9B52',
      p_stock: stock, p_cost: costRaw === '' ? null : Number(costRaw)
    }).then(row=>{
      A.list.unshift(row); A.addOpen = false; render(); toast('اتضاف الصنف على السيرفر ✓');
      Shop.refresh();
    }).catch(err=>toast('مش قادر يضيف: ' + err.message));
    return;
  }
  if(f.id === 'passForm'){
    e.preventDefault();
    const s = adminSession(); if(!s) return;
    const nw = (f.nw.value || '').trim();
    if(nw.length < 6){ toast('الرقم الجديد ٦ أرقام على الأقل'); return; }
    adminRpc('grocery_admin_shop', { p_shop: SHOP_SLUG, p_pin: s.pin, p_name: null, p_city: null, p_phone: null, p_welcome: null, p_new_pin: nw, p_low_stock: null })
      .then(()=>{ sessionStorage.setItem(K.admin, JSON.stringify({ pin: nw, name: s.name })); toast('اتغيّر الرقم السري ✓'); })
      .catch(err=>toast('مش قادر: ' + err.message));
    return;
  }
  if(f.id === 'shopForm'){
    e.preventDefault();
    const s = adminSession(); if(!s) return;
    const low = Number(arDigits(f.low.value).replace(/[^\d]/g,'')) || 5;
    adminRpc('grocery_admin_shop', {
      p_shop: SHOP_SLUG, p_pin: s.pin,
      p_name: f.name.value.trim(), p_city: f.city.value.trim(),
      p_phone: f.phone.value.trim(), p_welcome: f.welcome.value.trim(),
      p_new_pin: null, p_low_stock: low
    }).then(shop=>{
      Shop.shop = Object.assign({}, Shop.shop, shop);
      toast('اتحفظت بيانات المحل ✓');
      render();
    }).catch(err=>toast('مش قادر: ' + err.message));
    return;
  }
});

document.addEventListener('change', e=>{
  const t = e.target;
  if(t.id === 'adminCat'){ A.cat = t.value; render(); return; }
  if(!t.dataset || !t.dataset.pid || !t.dataset.f) return;
  const id = t.dataset.pid, f = t.dataset.f;
  const p = A.list.find(x => String(x.id) === String(id));
  if(!p) return;
  const patch = {};
  if(f === 'price'){
    const v = Number(arDigits(t.value).replace(/[^\d.]/g,''));
    if(!isFinite(v) || v <= 0){ t.value = p.price; toast('السعر لازم يكون رقم أكبر من صفر'); return; }
    patch.price = v;
  } else if(f === 'cost'){
    const raw = arDigits(t.value).replace(/[^\d.]/g,'');
    patch.cost = raw === '' ? null : Number(raw);
  } else if(f === 'stock'){
    const v = Number(arDigits(t.value).replace(/[^\d]/g,''));
    if(!isFinite(v) || v < 0){ t.value = p.stock; toast('الكمية لازم تكون رقم من صفر وطالع'); return; }
    patch.stock = v;
  } else if(f === 'old_price'){
    const raw = arDigits(t.value).replace(/[^\d.]/g,'');
    patch.old_price = raw === '' ? null : Number(raw);
  } else if(f === 'available'){
    patch.available = !!t.checked;
  } else if(f === 'cat'){
    patch.cat = t.value;
  } else if(f === 'name'){
    if(!t.value.trim()){ t.value = p.name; return; }
    patch.name = t.value.trim();
  } else if(f === 'unit'){
    patch.unit = t.value.trim();
  } else if(f === 'brand'){
    patch.brand = t.value.trim();
  } else if(f === 'offer'){
    patch.offer = t.value.trim();
  } else { return; }
  adminPatch(id, patch);
});

async function adminPatch(id, patch){
  const s = adminSession(); if(!s) return;
  try{
    const row = await adminRpc('grocery_admin_save', { p_shop: SHOP_SLUG, p_pin: s.pin, p_id: Number(id), p_patch: patch });
    const i = A.list.findIndex(p => String(p.id) === String(id));
    if(i >= 0) A.list[i] = row;
    toast('اتحفظ على السيرفر ✓');
    Shop.refresh();
    render();
  }catch(e){
    toast('مش قادر يحفظ: ' + e.message);
    loadAdmin();
  }
}

document.addEventListener('click', e=>{
  const tab = e.target.closest('[data-atab]');
  if(tab){ state.adminTab = tab.dataset.atab; render(); return; }
  const ost = e.target.closest('[data-ostatus]');
  if(ost){
    const s = adminSession(); if(!s) return;
    const id = Number(ost.dataset.ostatus), st = ost.dataset.st;
    adminRpc('grocery_admin_order_status', { p_shop: SHOP_SLUG, p_pin: s.pin, p_id: id, p_status: st })
      .then(()=>{ const o = A.orders.find(x=>Number(x.id)===id); if(o) o.status = st; render(); toast(st==='done'?'اتعلّم كمنفذ':'رجع جديد'); })
      .catch(err=>toast('مش قادر: ' + err.message));
    return;
  }
  const del = e.target.closest('[data-pdel]');
  if(del){
    if(!confirm('تحذف الصنف ده من السيرفر؟')) return;
    const s = adminSession(); if(!s) return;
    adminRpc('grocery_admin_delete', { p_shop: SHOP_SLUG, p_pin: s.pin, p_id: Number(del.dataset.pdel) })
      .then(()=>{ A.list = A.list.filter(p => String(p.id) !== String(del.dataset.pdel)); render(); toast('اتحذف ✓'); Shop.refresh(); })
      .catch(err=>toast('مش قادر يحذف: ' + err.message));
  }
});
