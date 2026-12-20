/* إعدادات الاتصال بقاعدة البيانات المشتركة (Supabase)
   المفتاح ده عام (publishable) — كل الصلاحيات بتتفرض بـ RLS والدوال على السيرفر */
const SB_URL = 'https://gacwjzlopqlvszlpuxdc.supabase.co';
const SB_KEY = 'sb_publishable_SWZRNQDXW8BxqKdtMqY3JA_x8TMXGjv';
const SHOP_SLUG = 'tamiya';

async function sbGet(path){
  const r = await fetch(SB_URL + '/rest/v1/' + path, {
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }
  });
  if(!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function sbRpc(fn, args){
  const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args || {})
  });
  const txt = await r.text();
  let data = null;
  try { data = txt ? JSON.parse(txt) : null; } catch(e) { data = txt; }
  if(!r.ok) throw new Error((data && (data.message || data.hint || data.details)) || ('HTTP ' + r.status));
  return data;
}
