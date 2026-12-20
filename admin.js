/* لوحة صاحب المحل — كل تعديل بيروح لقاعدة البيانات المشتركة فوراً */
const A = { list: [], cat: 'all', addOpen: false, loaded: false, busy: false };

async function adminRpc(fn, args){
  const r = await sbRpc(fn, args);
  if(r && r.ok === false) throw new Error(r.error || 'مش قادر أكمّل');
  return r ? r.data : null;
}

function adminSession(){
  try{ return JSON.parse(sessionStorage.getItem(K.admin) || 'null'); }catch(e){ return null; }
}
function adminLogin(){
  const f = document.getElementById('loginForm');
  const pin = (document.getElementById('pw').value || '').trim();
  if(!pin){ document.getElementById('pw').closest('.field').classList.add('bad'); return; }
  const btn = f.querySelector('button');
  btn.disabled = true; btn.textContent = 'بيدخل…';
  adminRpc('grocery_admin_check', { p_shop: SHOP_SLUG, p_pin: pin }).then(shop=>{
    sessionStorage.setItem(K.admin, JSON.stringify({ pin: pin, name: shop.name }));
    A.loaded = false; A.list = [];
    render(); toast('أهلاً بيك — أنت في لوحة المحل');
    loadAdminProducts();
  }).catch(err=>{
    btn.disabled = false; btn.textContent = 'دخول';
    document.getElementById('pw').closest('.field').classList.add('bad');
    document.getElementById('pw').closest('.field').querySelector('.err').textContent = err.message || 'الرقم السري غلط';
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
        <div style="font-size:14px;color:var(--muted)">ادخل الرقم السري عشان تعدّل المنتجات والأسعار</div>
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

async function loadAdminProducts(){
  const s = adminSession(); if(!s) return;
  A.busy = true; render();
  try{
    const rows = await adminRpc('grocery_admin_products', { p_shop: SHOP_SLUG, p_pin: s.pin });
    A.list = Array.isArray(rows) ? rows : [];
    A.loaded = true;
  }catch(e){
    toast('مش قادر أجيب الأصناف: ' + e.message);
    if((e.message||'').indexOf('الرقم') === 0){ sessionStorage.removeItem(K.admin); }
  }
  A.busy = false;
  render();
}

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
    loadAdminProducts();
  }
}

function adminProductsHTML(){
  const all = A.list;
  const list = (A.cat && A.cat !== 'all') ? all.filter(p => p.cat === A.cat) : all;
  const cats = Shop.cats.length ? Shop.cats : [];
  return `<div class="card">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
      <div style="font-size:14px;font-weight:700">الأصناف (${all.length})</div>
      <button class="btn sm" style="width:auto;margin-inline-start:auto;padding:8px 14px;box-shadow:none" onclick="A.addOpen=!A.addOpen;render()">+ منتج جديد</button>
    </div>
    <select id="adminCat" style="width:100%;border:1px solid var(--line);border-radius:11px;padding:10px;background:#FFFDFA;font-size:13px;margin-bottom:10px">
      <option value="all" ${(A.cat==='all')?'selected':''}>كل الأقسام (${all.length})</option>
      ${cats.map(c=>`<option value="${c.id}" ${A.cat===c.id?'selected':''}>${esc(c.name)} (${all.filter(p=>p.cat===c.id).length})</option>`).join('')}
    </select>
    ${A.addOpen ? `
    <form id="addForm" style="background:#FBF7F0;border:1px dashed var(--line);border-radius:14px;padding:11px;margin:8px 0 12px">
      <div class="field" style="margin-bottom:8px"><input name="name" placeholder="اسم المنتج" required></div>
      <div style="margin-bottom:8px"><input name="brand" placeholder="الماركة (اختياري)" style="width:100%;border:1px solid var(--line);border-radius:10px;padding:11px;background:#fff"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
        <input name="price" placeholder="السعر" inputmode="decimal" required style="border:1px solid var(--line);border-radius:10px;padding:11px;background:#fff">
        <input name="unit" placeholder="الوحدة (كيلو، علبة…)" style="border:1px solid var(--line);border-radius:10px;padding:11px;background:#fff">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <select name="cat" style="border:1px solid var(--line);border-radius:10px;padding:11px;background:#fff">
          ${cats.map(c=>`<option value="${c.id}" ${A.cat===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}
        </select>
        <button class="btn sm" type="submit" style="padding:11px">أضف المنتج</button>
      </div>
    </form>` : ''}
    ${A.busy && !all.length ? `<div class="empty">جاري تحميل الأصناف…</div>` : ''}
    ${list.map(p=>`<div class="prow">
      <div class="thumb" style="background:${catOf(p.cat).color}14">${iconHTML(p,26)}</div>
      <div class="fields">
        <input class="w" value="${esc(p.name)}" data-pid="${p.id}" data-f="name" aria-label="اسم المنتج">
        <input value="${esc(p.brand||'')}" data-pid="${p.id}" data-f="brand" aria-label="الماركة" placeholder="الماركة (اختياري)">
        <div class="sub">
          <input value="${p.price}" data-pid="${p.id}" data-f="price" inputmode="decimal" aria-label="السعر">
          <input value="${esc(p.unit||'')}" data-pid="${p.id}" data-f="unit" aria-label="الوحدة" placeholder="الوحدة">
          <select data-pid="${p.id}" data-f="cat" aria-label="القسم">
            ${cats.map(c=>`<option value="${c.id}" ${c.id===p.cat?'selected':''}>${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="sub" style="grid-template-columns:1fr 1fr">
          <input value="${p.old_price==null?'':p.old_price}" data-pid="${p.id}" data-f="old_price" inputmode="decimal" placeholder="السعر قبل العرض">
          <input value="${esc(p.offer||'')}" data-pid="${p.id}" data-f="offer" placeholder="نص العرض (اختياري)">
        </div>
        <div class="meta">
          <label class="avail"><input type="checkbox" data-pid="${p.id}" data-f="available" ${p.available?'checked':''} style="width:auto;margin:0"> متوفر</label>
          <span style="color:var(--muted)">${egp(p.price)}</span>
          <button data-pdel="${p.id}">حذف</button>
        </div>
      </div>
    </div>`).join('')}
  </div>
  <div class="hint" style="text-align:center;margin-top:10px">أي تعديل هنا بيتحفظ على السيرفر، وأي حد فاتح المتجر بيشوفه على طول.</div>
  <div style="margin-top:10px"><button class="btn ghost sm" onclick="loadAdminProducts()">تحديث الأصناف من السيرفر</button></div>`;
}

function adminOrdersHTML(){
  const list = orders();
  if(!list.length) return `<div class="card empty">
    <svg viewBox="0 0 64 64" fill="none" stroke="#B9A695" stroke-width="3"><path d="M16 12h32v40l-6-4-6 4-6-4-6 4-8-4z"/><path d="M24 24h16M24 32h16M24 40h9"/></svg>
    <div>لسه مفيش معاينات طلبات على الجهاز ده.</div>
  </div>`;
  return `<div class="notice-banner" style="text-align:start">دي معاينات محفوظة على المتصفح ده بس — في النسخة التجريبية مفيش أي طلب بيوصل للسيرفر.</div>` + list.map(o=>`<div class="order">
    <div style="display:flex;align-items:center;gap:8px">
      <b>طلب #${o.id}</b>
      <span class="muted" style="margin-inline-start:auto">${new Date(o.ts).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'})}</span>
    </div>
    <div style="margin:6px 0 4px">${o.items.map(i=>esc(i.name)+' × '+i.qty).join('، ')}</div>
    <div><b>${egp(o.total)}</b> — ${esc(o.customer.name)} · ${esc(o.customer.phone)}</div>
    <div class="muted">${esc(o.customer.address)}</div>
    ${o.customer.notes?`<div class="muted">ملاحظات: ${esc(o.customer.notes)}</div>`:''}
  </div>`).join('');
}

function adminSettingsHTML(){
  const sh = Shop.shop || {};
  return `<div class="card">
    <div style="font-size:14px;font-weight:700;margin-bottom:10px">بيانات المحل</div>
    <form id="shopForm">
      <div class="field"><label>اسم المحل</label><input name="name" value="${esc(sh.name||'')}" required></div>
      <div class="field"><label>المدينة / المركز</label><input name="city" value="${esc(sh.city||'')}" required></div>
      <div class="field"><label>رقم التليفون (تجريبي)</label><input name="phone" value="${esc(sh.phone||'')}" inputmode="tel"></div>
      <div class="field"><label>نص رسالة الترحيب الصوتية</label><textarea name="welcome">${esc(sh.welcome_text||'')}</textarea></div>
      <button class="btn sm" type="submit">حفظ بيانات المحل</button>
    </form>
  </div>
  <div class="card" style="margin-top:12px">
    <div style="font-size:14px;font-weight:700;margin-bottom:10px">تغيير الرقم السري</div>
    <form id="passForm">
      <div class="field"><input name="nw" type="password" inputmode="numeric" placeholder="الرقم السري الجديد (٤ أرقام على الأقل)"></div>
      <button class="btn sm" type="submit">حفظ الرقم السري</button>
    </form>
  </div>
  <div class="card" style="margin-top:12px">
    <div style="font-size:14px;font-weight:700;margin-bottom:6px">النسخة التجريبية</div>
    <div class="hint" style="margin-bottom:10px">الأصناف والأسعار محفوظة على سيرفر مشترك، فكل الزوار بيشوفوا نفس الحاجات. الطلبات في النسخة دي معاينة بس.</div>
    <div class="stack">
      <button class="btn ghost sm" onclick="sessionStorage.removeItem(K.admin);go('#/')">خروج</button>
    </div>
  </div>`;
}

function renderAdminPage(){
  const s = adminSession();
  if(!s) return adminLoginHTML();
  if(!A.loaded && !A.busy){ loadAdminProducts(); }
  const tab = state.adminTab || 'products';
  return `<div class="wrap">
    <div class="admin-head">
      ${backBtn('#/')}
      <h2 style="font-size:17px">لوحة صاحب المحل</h2>
      <span class="badge" style="margin-inline-start:auto">نسخة تجريبية</span>
    </div>
    <div class="tabs">
      <button data-atab="products" class="${tab==='products'?'on':''}">الأصناف</button>
      <button data-atab="orders" class="${tab==='orders'?'on':''}">المعاينات</button>
      <button data-atab="settings" class="${tab==='settings'?'on':''}">الإعدادات</button>
    </div>
    ${tab==='products' ? adminProductsHTML() : tab==='orders' ? adminOrdersHTML() : adminSettingsHTML()}
  </div>`;
}

/* ---------- أحداث لوحة التحكم ---------- */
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
    adminRpc('grocery_admin_add', {
      p_shop: SHOP_SLUG, p_pin: s.pin, p_cat: cat, p_name: name,
      p_brand: (f.brand.value||'').trim(), p_unit: (f.unit.value||'').trim() || 'قطعة',
      p_price: price, p_old_price: null, p_offer: null,
      p_shape: shapeByCat[cat] || 'box', p_c1: colorByCat[cat] || '#B07A2A', p_c2: '#6E9B52'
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
    if(nw.length < 4){ toast('الرقم الجديد ٤ أرقام على الأقل'); return; }
    adminRpc('grocery_admin_shop', { p_shop: SHOP_SLUG, p_pin: s.pin, p_name: null, p_city: null, p_phone: null, p_welcome: null, p_new_pin: nw })
      .then(()=>{ sessionStorage.setItem(K.admin, JSON.stringify({ pin: nw, name: s.name })); toast('اتغيّر الرقم السري ✓'); })
      .catch(err=>toast('مش قادر: ' + err.message));
    return;
  }
  if(f.id === 'shopForm'){
    e.preventDefault();
    const s = adminSession(); if(!s) return;
    adminRpc('grocery_admin_shop', {
      p_shop: SHOP_SLUG, p_pin: s.pin,
      p_name: f.name.value.trim(), p_city: f.city.value.trim(),
      p_phone: f.phone.value.trim(), p_welcome: f.welcome.value.trim(), p_new_pin: null
    }).then(shop=>{
      Shop.shop = shop; toast('اتحفظت بيانات المحل ✓');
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

document.addEventListener('click', e=>{
  const tab = e.target.closest('[data-atab]');
  if(tab){ state.adminTab = tab.dataset.atab; render(); return; }
  const del = e.target.closest('[data-pdel]');
  if(del){
    if(!confirm('تحذف الصنف ده من السيرفر؟')) return;
    const s = adminSession(); if(!s) return;
    adminRpc('grocery_admin_delete', { p_shop: SHOP_SLUG, p_pin: s.pin, p_id: Number(del.dataset.pdel) })
      .then(()=>{ A.list = A.list.filter(p => String(p.id) !== String(del.dataset.pdel)); render(); toast('اتحذف ✓'); Shop.refresh(); })
      .catch(err=>toast('مش قادر يحذف: ' + err.message));
  }
});
