/* لوحة صاحب المحل */
function isAdmin(){ try{ return sessionStorage.getItem(K.auth) === '1'; }catch(e){ return false; } }

function adminLoginHTML(){
  return `<div class="wrap">
    <div class="page-head"><button class="back" onclick="go('#/')" aria-label="رجوع">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg></button>
      <h2>لوحة صاحب المحل</h2></div>
    <div class="card">
      <div style="text-align:center;margin-bottom:14px">
        <div style="width:64px;height:64px;border-radius:18px;background:#F3F7F4;display:grid;place-items:center;margin:0 auto 10px">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#2F6B4F" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4" fill="#2F6B4F"/></svg>
        </div>
        <div style="font-size:14px;color:var(--muted)">ادخل الرقم السري عشان تعدّل المنتجات والأسعار</div>
      </div>
      <form id="loginForm">
        <div class="field"><label for="pw">الرقم السري</label>
          <input id="pw" type="password" inputmode="numeric" placeholder="••••" autocomplete="off">
          <div class="err">الرقم السري غلط</div>
        </div>
        <button class="btn" type="submit">دخول</button>
      </form>
      <div class="hint" style="text-align:center;margin-top:10px">الرقم السري التجريبي: <b>1234</b> — تقدر تغيّره من الإعدادات.</div>
    </div>
  </div>`;
}

function adminProductsHTML(){
  const all = products();
  const list = (state.adminCat && state.adminCat !== 'all') ? all.filter(p => p.cat === state.adminCat) : all;
  return `<div class="card">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
      <div style="font-size:14px;font-weight:700">الأصناف (${all.length})</div>
      <button class="btn sm" style="width:auto;margin-inline-start:auto;padding:8px 14px;box-shadow:none" onclick="state.addOpen=!state.addOpen;render()">+ منتج جديد</button>
    </div>
    <select id="adminCat" style="width:100%;border:1px solid var(--line);border-radius:11px;padding:10px;background:#FFFDFA;font-size:13px;margin-bottom:10px">
      <option value="all" ${(!state.adminCat||state.adminCat==='all')?'selected':''}>كل الأقسام (${all.length})</option>
      ${CATS.map(c=>`<option value="${c.id}" ${state.adminCat===c.id?'selected':''}>${c.name} (${all.filter(p=>p.cat===c.id).length})</option>`).join('')}
    </select>
    ${state.addOpen ? `
    <form id="addForm" style="background:#FBF7F0;border:1px dashed var(--line);border-radius:14px;padding:11px;margin:8px 0 12px">
      <div class="field" style="margin-bottom:8px"><input name="name" placeholder="اسم المنتج" required></div>
      <div style="margin-bottom:8px"><input name="brand" placeholder="الماركة (اختياري)" style="width:100%;border:1px solid var(--line);border-radius:10px;padding:11px;background:#fff"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
        <input name="price" placeholder="السعر" inputmode="decimal" required style="border:1px solid var(--line);border-radius:10px;padding:11px;background:#fff">
        <input name="unit" placeholder="الوحدة (كيلو، علبة…)" style="border:1px solid var(--line);border-radius:10px;padding:11px;background:#fff">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <select name="cat" style="border:1px solid var(--line);border-radius:10px;padding:11px;background:#fff">
          ${CATS.map(c=>`<option value="${c.id}">${c.name}</option>`).join('')}
        </select>
        <button class="btn sm" type="submit" style="padding:11px">أضف المنتج</button>
      </div>
    </form>` : ''}
    ${list.map(p=>`<div class="prow">
      <div class="thumb" style="background:${catOf(p.cat).color}14">${iconHTML(p,26)}</div>
      <div class="fields">
        <input class="w" value="${esc(p.name)}" data-pid="${p.id}" data-f="name" aria-label="اسم المنتج">
        <input value="${esc(p.brand||'')}" data-pid="${p.id}" data-f="brand" aria-label="الماركة" placeholder="الماركة (اختياري)">
        <div class="sub">
          <input value="${p.price}" data-pid="${p.id}" data-f="price" inputmode="decimal" aria-label="السعر">
          <input value="${esc(p.unit||'')}" data-pid="${p.id}" data-f="unit" aria-label="الوحدة" placeholder="الوحدة">
          <select data-pid="${p.id}" data-f="cat" aria-label="القسم">
            ${CATS.map(c=>`<option value="${c.id}" ${c.id===p.cat?'selected':''}>${c.name}</option>`).join('')}
          </select>
        </div>
        <div class="meta">
          <label class="avail"><input type="checkbox" data-pid="${p.id}" data-f="oos" ${p.oos?'':'checked'} style="width:auto;margin:0"> متوفر</label>
          <span style="color:var(--muted)">${egp(p.price)}</span>
          <button data-pdel="${p.id}">حذف</button>
        </div>
      </div>
    </div>`).join('')}
  </div>
  <div class="hint" style="text-align:center;margin-top:10px">أي تعديل بيتحفظ على المتصفح ده تلقائياً.</div>`;
}

function adminOrdersHTML(){
  const list = orders();
  if(!list.length) return `<div class="card empty">
    <svg viewBox="0 0 64 64" fill="none" stroke="#B9A695" stroke-width="3"><path d="M16 12h32v40l-6-4-6 4-6-4-6 4-8-4z"/><path d="M24 24h16M24 32h16M24 40h9"/></svg>
    <div>لسه مفيش طلبات محفوظة على الجهاز ده.</div>
  </div>`;
  return `<div class="notice-banner" style="text-align:start">دي طلبات تجريبية محفوظة على المتصفح ده بس — مفيش أي طلب بيوصل من الصفحة دي.</div>` + list.map(o=>`<div class="order">
    <div style="display:flex;align-items:center;gap:8px">
      <b>طلب #${o.id}</b>
      <span class="muted" style="margin-inline-start:auto">${new Date(o.ts).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'})}</span>
    </div>
    <div style="margin:6px 0 4px">${o.items.map(i=>`${esc(i.name)} × ${i.qty}`).join('، ')}</div>
    <div><b>${egp(o.total)}</b> — ${esc(o.customer.name)} · ${esc(o.customer.phone)}</div>
    <div class="muted">${esc(o.customer.address)}</div>
    ${o.customer.notes?`<div class="muted">ملاحظات: ${esc(o.customer.notes)}</div>`:''}
  </div>`).join('');
}

function adminSettingsHTML(){
  return `<div class="card">
    <div style="font-size:14px;font-weight:700;margin-bottom:10px">تغيير الرقم السري</div>
    <form id="passForm">
      <div class="field"><input name="cur" type="password" inputmode="numeric" placeholder="الرقم السري الحالي"></div>
      <div class="field"><input name="nw" type="password" inputmode="numeric" placeholder="الرقم السري الجديد"></div>
      <button class="btn sm" type="submit">حفظ الرقم السري</button>
    </form>
  </div>
  <div class="card" style="margin-top:12px">
    <div style="font-size:14px;font-weight:700;margin-bottom:6px">إعدادات النسخة التجريبية</div>
    <div class="hint" style="margin-bottom:10px">البيانات (المنتجات، الطلبات، الرقم السري) محفوظة على المتصفح ده بس، ومش بتتبعت لأي سيرفر.</div>
    <div class="stack">
      <button class="btn ghost sm" onclick="if(confirm('ترجع المنتجات والأسعار الأصلية؟')){localStorage.removeItem(K.products);products();render();toast('رجعت الأصناف الأصلية')}">استرجاع المنتجات الأصلية</button>
      <button class="btn ghost sm" onclick="if(confirm('تمسح الطلبات المحفوظة؟')){localStorage.removeItem(K.orders);render();toast('اتمسحت الطلبات')}">مسح الطلبات المحفوظة</button>
      <button class="btn ghost sm" onclick="sessionStorage.removeItem(K.auth);go('#/')">خروج</button>
    </div>
  </div>`;
}

function renderAdminPage(){
  if(!isAdmin()) return adminLoginHTML();
  const tab = state.adminTab || 'products';
  return `<div class="wrap">
    <div class="admin-head">
      <button class="back" onclick="go('#/')" aria-label="رجوع">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg></button>
      <h2 style="font-size:17px">لوحة صاحب المحل</h2>
      <span class="badge" style="margin-inline-start:auto">نسخة تجريبية</span>
    </div>
    <div class="tabs">
      <button data-atab="products" class="${tab==='products'?'on':''}">المنتجات</button>
      <button data-atab="orders" class="${tab==='orders'?'on':''}">الطلبات</button>
      <button data-atab="settings" class="${tab==='settings'?'on':''}">الإعدادات</button>
    </div>
    ${tab==='products' ? adminProductsHTML() : tab==='orders' ? adminOrdersHTML() : adminSettingsHTML()}
  </div>`;
}

/* ---------- أحداث لوحة التحكم ---------- */
document.addEventListener('submit', e=>{
  const f = e.target;
  if(f.id === 'loginForm'){
    e.preventDefault();
    const v = (document.getElementById('pw').value || '').trim();
    if(v === adminPass()){
      sessionStorage.setItem(K.auth, '1'); render(); toast('أهلاً بيك');
    } else {
      document.getElementById('pw').closest('.field').classList.add('bad');
    }
    return;
  }
  if(f.id === 'coForm'){ e.preventDefault(); submitOrder(); return; }
  if(f.id === 'addForm'){
    e.preventDefault();
    const name = f.name.value.trim();
    const price = Number(arDigits(f.price.value).replace(/[^\d.]/g,''));
    if(!name || !isFinite(price) || price <= 0){ toast('اكتب اسم وسعر صح'); return; }
    const list = products();
    const shapeByCat = { veg:'fruit', dairy:'box', dry:'bag', oils:'bottle', canned:'can', frozen:'frozen', spices:'spice', bakery:'bread', drinks:'carton', clean:'bottle', care:'pump' };
    const colorByCat = { veg:'#D9432F', dairy:'#2F6F8F', dry:'#C39A3E', oils:'#E8C24A', canned:'#B24A3A', frozen:'#3B7FA6', spices:'#9C5B2A', bakery:'#D9A85F', drinks:'#E8811F', clean:'#4C7FBF', care:'#8E6BB5' };
    list.unshift({ id:'x'+Date.now().toString(36), cat:f.cat.value, name, brand:(f.brand.value||'').trim(), unit:f.unit.value.trim()||'قطعة', price,
      shape: shapeByCat[f.cat.value]||'box', c1: colorByCat[f.cat.value]||'#B07A2A', c2:'#6E9B52', oos:false });
    saveProducts(list);
    state.addOpen = false; render(); toast('اتضاف المنتج');
    return;
  }
  if(f.id === 'passForm'){
    e.preventDefault();
    if(f.cur.value.trim() !== adminPass()){ toast('الرقم الحالي غلط'); return; }
    const nw = f.nw.value.trim();
    if(nw.length < 4){ toast('الرقم الجديد ٤ أرقام على الأقل'); return; }
    localStorage.setItem(K.pass, nw); render(); toast('اتغيّر الرقم السري');
  }
});

document.addEventListener('change', e=>{
  const t = e.target;
  if(t.id === 'adminCat'){ state.adminCat = t.value; render(); return; }
  if(!t.dataset || !t.dataset.pid || !t.dataset.f) return;
  const list = products();
  const p = list.find(x=>x.id === t.dataset.pid);
  if(!p) return;
  const f = t.dataset.f;
  if(f === 'price'){ const v = Number(arDigits(t.value).replace(/[^\d.]/g,'')); if(isFinite(v) && v>0) p.price = v; else { t.value = p.price; return; } }
  else if(f === 'oos'){ p.oos = !t.checked; }
  else if(f === 'cat'){ p.cat = t.value; }
  else if(f === 'name'){ if(t.value.trim()) p.name = t.value.trim(); else { t.value = p.name; return; } }
  else if(f === 'unit'){ p.unit = t.value.trim(); }
  else if(f === 'brand'){ p.brand = t.value.trim(); }
  saveProducts(list);
  toast('اتحفظ');
  if(f === 'price' || f === 'oos' || f === 'cat') render();
});

document.addEventListener('click', e=>{
  const tab = e.target.closest('[data-atab]');
  if(tab){ state.adminTab = tab.dataset.atab; render(); return; }
  const del = e.target.closest('[data-pdel]');
  if(del){
    if(!confirm('تحذف المنتج ده؟')) return;
    const list = products().filter(p=>p.id !== del.dataset.pdel);
    saveProducts(list); render(); toast('اتحذف');
  }
});
