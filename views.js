/* صفحات السلة، إتمام الطلب، التأكيد، ولوحة صاحب المحل */

function arDigits(s){
  return String(s||'').replace(/[٠-٩]/g, d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}
function cleanPhone(s){
  return arDigits(s).replace(/[^\d]/g,'').replace(/^0020/,'0').replace(/^20/,'0');
}
function orderMessage(o){
  const lines = [];
  lines.push('طلب جديد من «' + STORE_NAME + ' — طاميّة»');
  lines.push('رقم الطلب: #' + o.id);
  lines.push('');
  o.items.forEach(it=>{
    lines.push('• ' + it.qty + ' × ' + it.name + ' (' + it.unit + ') = ' + egp(it.price * it.qty));
  });
  lines.push('');
  lines.push('عدد الأصناف: ' + o.items.reduce((a,b)=>a+b.qty,0));
  lines.push('الإجمالي: ' + egp(o.total));
  lines.push('');
  lines.push('الاسم: ' + o.customer.name);
  lines.push('التليفون: ' + o.customer.phone);
  lines.push('العنوان: ' + o.customer.address);
  if(o.customer.notes) lines.push('ملاحظات: ' + o.customer.notes);
  lines.push('');
  lines.push('الدفع عند الاستلام');
  return lines.join('\n');
}

/* ---------- السلة ---------- */
function renderCartPage(){
  const c = cart();
  const list = products().filter(p => c[p.id]);
  if(!list.length){
    return `<div class="wrap">
      <div class="page-head"><button class="back" onclick="go('#/')" aria-label="رجوع">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg></button>
        <h2>السلة</h2></div>
      <div class="card empty">
        <svg viewBox="0 0 64 64" fill="none" stroke="#B9A695" stroke-width="3"><path d="M12 20h40l-4 30a6 6 0 0 1-6 5H22a6 6 0 0 1-6-5z"/><path d="M22 20c0-8 4-12 10-12s10 4 10 12"/></svg>
        <div>السلة فاضية. اختار من الأصناف اللي تحت.</div>
      </div>
      <div style="margin-top:12px"><button class="btn" onclick="go('#/')">اتفرج على الأصناف</button></div>
    </div>`;
  }
  const total = cartTotal(c);
  return `<div class="wrap">
    <div class="page-head"><button class="back" onclick="go('#/')" aria-label="رجوع">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg></button>
      <h2>السلة</h2><span style="font-size:12.5px;color:var(--muted);margin-inline-start:auto">${cartCount(c)} صنف</span>
    </div>
    <div class="card">
      ${list.map(p=>{
        const q = Number(c[p.id]);
        return `<div class="crow">
          <div class="thumb">${iconHTML(p,34)}</div>
          <div class="info"><b>${esc(p.name)}</b><span>${p.brand ? '«' + esc(p.brand) + '» · ' : ''}${egp(p.price)} / ${esc(p.unit||'')}</span></div>
          <div class="right">
            <div class="p">${egp(p.price*q)}</div>
            <div class="stepper"><button data-dec="${p.id}" aria-label="تقليل">−</button><b>${q}</b><button data-inc="${p.id}" aria-label="زيادة">+</button></div>
          </div>
          <button class="delbtn" data-del="${p.id}" aria-label="حذف ${esc(p.name)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>
          </button>
        </div>`;
      }).join('')}
    </div>
    <div class="card" style="margin-top:12px">
      <div class="sumrow"><span>عدد الأصناف</span><span>${cartCount(c)}</span></div>
      <div class="sumrow"><span>طريقة الدفع</span><span>عند الاستلام</span></div>
      <div class="sumrow big"><span>الإجمالي</span><span>${egp(total)}</span></div>
    </div>
    <div style="margin-top:14px" class="stack">
      <button class="btn" onclick="go('#/checkout')">متابعة الطلب
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l-6 6 6 6"/></svg>
      </button>
      <button class="btn ghost sm" onclick="if(confirm('تمسح السلة؟')){localStorage.removeItem('${K.cart}');render();}">امسح السلة</button>
    </div>
    <div class="wa-note">في النسخة الحقيقية الطلب بيتبعت لصاحب المحل على واتساب. دي نسخة تجريبية — مفيش أي إرسال.</div>
  </div>`;
}

/* ---------- إتمام الطلب ---------- */
function renderCheckoutPage(){
  const c = cart();
  const list = products().filter(p => c[p.id]);
  if(!list.length){ setTimeout(()=>go('#/cart'), 0); return '<div class="wrap"><div class="card empty">السلة فاضية</div></div>'; }
  const total = cartTotal(c);
  return `<div class="wrap">
    <div class="page-head"><button class="back" onclick="go('#/cart')" aria-label="رجوع">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg></button>
      <h2>إتمام الطلب</h2>
    </div>
    <form id="coForm" novalidate>
      <div class="notice-banner">متكتبش بياناتك الحقيقية، ده عرض تجريبي</div>
      <div class="card">
        <div class="field"><label for="nm">الاسم <i>*</i></label>
          <input id="nm" name="nm" autocomplete="name" placeholder="اسمك زي ما تحب المحل ينادي عليك">
          <div class="err">اكتب الاسم</div>
        </div>
        <div class="field"><label for="ph">رقم التليفون <i>*</i></label>
          <input id="ph" name="ph" type="tel" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx">
          <div class="err">اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)</div>
        </div>
        <div class="field"><label for="ad">العنوان <i>*</i></label>
          <input id="ad" name="ad" autocomplete="street-address" placeholder="الشارع، علامة مميزة، أقرب مسجد أو محل">
          <div class="err">اكتب العنوان بالتفصيل</div>
        </div>
        <div class="field" style="margin-bottom:0"><label for="nt">ملاحظات (اختياري)</label>
          <textarea id="nt" name="nt" placeholder="مثال: كلمني قبل ما توصل، أو عايز الطماطم ناضجة"></textarea>
        </div>
      </div>
      <div class="card" style="margin-top:12px">
        ${list.map(p=>`<div class="sumrow"><span>${esc(p.name)}${p.brand?' «'+esc(p.brand)+'»':''} × ${Number(c[p.id])}</span><span>${egp(p.price*Number(c[p.id]))}</span></div>`).join('')}
        <div class="sumrow big"><span>الإجمالي</span><span>${egp(total)}</span></div>
      </div>
      <div class="paybox" style="margin-top:12px">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2F6B4F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 11h20"/></svg>
        <div>الدفع عند الاستلام — مفيش دفع أونلاين ومفيش تسجيل حساب.</div>
      </div>
      <div style="margin-top:14px"><button class="btn" type="submit">معاينة الطلب (بدون إرسال)
        <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.6-.1-.4-.1-.9-.3-1.5-.6-2.7-1.2-4.4-3.9-4.5-4.1-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.4.6c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.2.1.4.1.6-.1l.9-1c.2-.2.3-.2.6-.1l1.8.9c.3.1.4.2.5.3.1.2.1.7-.1 1.2z"/></svg>
      </button></div>
      <div class="wa-note">الطلب مش هيتبعت لأي حد. هتشوف شكل الرسالة الجاهزة على الشاشة بس.</div>
    </form>
  </div>`;
}

function nextOrderId(){
  const n = Number(localStorage.getItem(K.seq) || '1023') + 1;
  localStorage.setItem(K.seq, String(n));
  return n;
}

function submitOrder(){
  const f = document.getElementById('coForm');
  if(!f) return;
  const name = f.nm.value.trim();
  const phone = cleanPhone(f.ph.value);
  const address = f.ad.value.trim();
  const notes = f.nt.value.trim();
  let ok = true;
  const mark = (id, bad)=>{ const el = document.getElementById(id); el.closest('.field').classList.toggle('bad', bad); if(bad) ok = false; };
  mark('nm', !name);
  mark('ph', !/^01\d{9}$/.test(phone));
  mark('ad', !address);
  if(!ok){ const bad = document.querySelector('.field.bad input'); if(bad) bad.focus(); return; }

  const c = cart();
  const items = products().filter(p=>c[p.id]).map(p=>({ id:p.id, name:p.name, unit:p.unit||'', price:p.price, qty:Number(c[p.id]) }));
  const order = {
    id: nextOrderId(),
    ts: new Date().toISOString(),
    items, total: cartTotal(c),
    customer: { name, phone, address, notes }
  };
  const all = orders(); all.unshift(order); writeJSON(K.orders, all.slice(0,50));
  const msg = orderMessage(order);
  sessionStorage.setItem('bqala_last_order', JSON.stringify(order));
  localStorage.removeItem(K.cart);
  location.hash = '#/done';
}

/* ---------- التأكيد ---------- */
function renderDonePage(){
  const raw = sessionStorage.getItem('bqala_last_order');
  const o = raw ? JSON.parse(raw) : (orders()[0] || null);
  if(!o) return '<div class="wrap"><div class="card empty">مفيش طلب</div><div style="margin-top:12px"><button class="btn" onclick="go(\'#/\')">رجوع للمتجر</button></div></div>';
  const msg = orderMessage(o);
  return `<div class="wrap">
    <div class="notice-banner" style="margin-top:14px">دي نسخة تجريبية — الطلب مش هيتبعت لأي حد ومش هيوصل لأي رقم.</div>
    <div class="done-wrap">
      <div class="tick"><svg viewBox="0 0 64 64" fill="none" stroke="#2F6B4F" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 34l11 11 21-24"/></svg></div>
      <h2 style="font-size:19px">دي معاينة الطلب</h2>
      <p style="color:var(--muted);font-size:13.5px;margin:6px 0 0">رقم الطلب #${o.id} — إجمالي ${egp(o.total)}</p>
    </div>
    <div class="card">
      <div style="font-size:13px;font-weight:700;margin-bottom:8px">شكل الرسالة الجاهزة لصاحب المحل (للعرض فقط)</div>
      <div class="msgbox" id="msg">${esc(msg)}</div>
      <div class="stack" style="margin-top:12px">
        <button class="btn" type="button" disabled>ده شكل الإرسال في النسخة الحقيقية</button>
        <button class="btn ghost sm" onclick="copyOrder()">انسخ الطلب</button>
        <button class="btn ghost sm" onclick="go('#/')">رجوع للمتجر</button>
      </div>
    </div>
    <div class="wa-note">مفيش أي رسالة بتخرج من الصفحة دي. الطلب اتحفظ على المتصفح ده بس، وبيظهر في لوحة صاحب المحل.</div>
  </div>`;
}
function copyOrder(){
  const el = document.getElementById('msg');
  if(!el) return;
  const txt = el.innerText;
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(()=>toast('اتنسخ'), ()=>toast('مش قادر ينسخ'));
  } else {
    const r = document.createRange(); r.selectNode(el);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    try{ document.execCommand('copy'); toast('اتنسخ'); }catch(e){ toast('مش قادر ينسخ'); }
  }
}
