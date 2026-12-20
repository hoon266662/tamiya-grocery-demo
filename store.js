/* طبقة البيانات: الأصناف بتيجي من قاعدة البيانات المشتركة، وآخر نسخة بتتحفظ على الجهاز للأوفلاين */
const CACHE_KEY = 'bqala_cache_v2';

/* أرقام الوحدات بتتعرض لاتينية زي الأسعار */
function toLatinDigits(v){
  return String(v == null ? '' : v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}

const Shop = {
  ready: false, offline: false, failed: false,
  shop: null, cats: [], products: [], ts: 0,
  _listeners: [],

  on(fn){ this._listeners.push(fn); },
  emit(){ this._listeners.forEach(f => { try { f(); } catch(e){} }); },

  cacheGet(){
    try{
      const raw = localStorage.getItem(CACHE_KEY);
      if(!raw) return null;
      const d = JSON.parse(raw);
      if(!d || !Array.isArray(d.products) || !d.products.length) return null;
      return d;
    }catch(e){ return null; }
  },
  cacheSet(d){ try{ localStorage.setItem(CACHE_KEY, JSON.stringify(d)); }catch(e){} },

  apply(d){
    if(d.shop) this.shop = d.shop;
    this.cats = (d.cats || []).map(c => ({ id: c.id, name: c.name, color: c.icon || '#B07A2A', sort: c.sort || 0 }));
    this.products = (d.products || []).map(p => ({
      id: p.id,
      cat: p.cat,
      name: p.name,
      brand: p.brand || '',
      unit: toLatinDigits(p.unit || ''),
      price: Number(p.price) || 0,
      old_price: (p.old_price === null || p.old_price === undefined || p.old_price === '') ? null : Number(p.old_price),
      offer: p.offer || '',
      shape: p.shape || 'pack',
      c1: p.c1 || '',
      c2: p.c2 || '',
      available: p.available !== false,
      sort: p.sort || 0
    }));
    this.ts = d.ts || Date.now();
  },

  async refresh(){
    try{
      const [shop, cats, prods] = await Promise.all([
        sbRpc('grocery_shop_public', { p_shop: SHOP_SLUG }),
        sbGet('grocery_categories?select=id,name,icon,sort&order=sort.asc'),
        sbGet('grocery_products?select=id,cat,name,brand,unit,price,old_price,offer,shape,c1,c2,available,sort&shop=eq.' + SHOP_SLUG + '&order=sort.asc,id.asc')
      ]);
      if(!shop || !Array.isArray(prods)) throw new Error('بيانات ناقصة');
      const d = { shop: shop, cats: cats, products: prods, ts: Date.now() };
      this.apply(d);
      this.cacheSet(d);
      this.offline = false;
      this.failed = false;
    }catch(e){
      this.failed = true;
      this.offline = this.products.length > 0;
    }
    this.ready = true;
    this.emit();
  },

  async load(){
    const cached = this.cacheGet();
    if(cached) this.apply(cached);
    await this.refresh();
    /* إرجاع بيانات الديمو لو عدّى ٦ ساعات على آخر مرة (السيرفر بيتحقق من الوقت) */
    try{ sbRpc('grocery_autoreset', {}).then(() => this.refresh()).catch(()=>{}); }catch(e){}
  }
};
