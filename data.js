/* بيانات المتجر التجريبية — كل الأسعار للعرض فقط */
const CATS = [
  { id:'veg',    name:'خضار وفاكهة', color:'#3E7C3A' },
  { id:'dairy',  name:'ألبان وأجبان', color:'#2F6F8F' },
  { id:'dry',    name:'بقالة جافة',   color:'#B07A2A' },
  { id:'clean',  name:'منظفات',       color:'#5A6BA8' },
  { id:'bakery', name:'مخبوزات',      color:'#A9642C' },
  { id:'drinks', name:'مشروبات',      color:'#B8443E' }
];

const ICONS = {
  fruit:(a,b)=>`<circle cx="32" cy="38" r="17" fill="${a}"/><path d="M32 21c1-5 5-8 10-8-1 5-5 9-10 8z" fill="${b}"/><path d="M32 21v6" stroke="${b}" stroke-width="3.4" stroke-linecap="round"/><ellipse cx="25" cy="32" rx="4.6" ry="3" fill="#fff" opacity=".3"/>`,
  tuber:(a)=>`<ellipse cx="32" cy="37" rx="19" ry="14.5" transform="rotate(-12 32 37)" fill="${a}"/><circle cx="26" cy="33" r="2" fill="#00000022"/><circle cx="39" cy="41" r="2.2" fill="#00000022"/><circle cx="36" cy="30" r="1.6" fill="#00000022"/>`,
  capsule:(a,b)=>`<g transform="rotate(-28 32 32)"><rect x="16" y="24" width="30" height="16" rx="8" fill="${a}"/><path d="M42 27l5-5" stroke="${b}" stroke-width="3.4" stroke-linecap="round"/></g><circle cx="24" cy="30" r="1.5" fill="#ffffff66"/>`,
  onion:(a)=>`<circle cx="32" cy="37" r="17" fill="${a}"/><path d="M32 21v10M25 27c-2 6-2 14 1 20M39 27c2 6 2 14-1 20" stroke="#00000018" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M32 20c-2-5 0-8 4-9 0 4-1 7-4 9z" fill="#6E9B52"/>`,
  root:(a,b)=>`<path d="M32 55c-6-8-9-17-9-24 0-6 4-10 9-10s9 4 9 10c0 7-3 16-9 24z" fill="${a}"/><path d="M32 20c0-5 3-8 8-9-1 5-3 8-8 9z" fill="${b}"/><path d="M28 32h8M29 39h6" stroke="#ffffff55" stroke-width="2" stroke-linecap="round"/>`,
  pepper:(a,b)=>`<path d="M24 24c-6 3-8 11-5 18 3 8 10 12 16 10 7-2 11-10 9-18-2-7-8-11-14-10z" fill="${a}"/><path d="M30 22c-1-5 1-8 5-10 1 5 0 8-5 10z" fill="${b}"/><ellipse cx="26" cy="34" rx="3" ry="5" fill="#ffffff30"/>`,
  lemon:(a,b)=>`<ellipse cx="32" cy="36" rx="18" ry="13" fill="${a}" transform="rotate(-18 32 36)"/><circle cx="15" cy="31" r="3" fill="${a}"/><circle cx="49" cy="42" r="3" fill="${a}"/><path d="M32 23c1-5 4-7 8-8-1 5-4 7-8 8z" fill="${b}"/><ellipse cx="26" cy="31" rx="4" ry="2.6" fill="#ffffff44"/>`,
  bottle:(a,b)=>`<path d="M27 12h10v7l4 5v25a5 5 0 0 1-5 5h-8a5 5 0 0 1-5-5V24l4-5z" fill="${a}"/><rect x="26" y="9" width="12" height="5" rx="2" fill="${b}"/><rect x="25" y="33" width="14" height="11" rx="3" fill="#ffffff" opacity=".55"/>`,
  cup:(a,b)=>`<path d="M21 22h22l-3 28a5 5 0 0 1-5 4h-6a5 5 0 0 1-5-4z" fill="${a}"/><rect x="19" y="16" width="26" height="7" rx="3" fill="${b}"/><rect x="25" y="31" width="14" height="9" rx="2" fill="#ffffff" opacity=".5"/>`,
  cheese:(a)=>`<path d="M14 44l20-22 16 8-20 22z" fill="${a}"/><circle cx="28" cy="38" r="3" fill="#ffffff66"/><circle cx="36" cy="31" r="2.2" fill="#ffffff66"/><path d="M34 22l16 8" stroke="#00000015" stroke-width="2"/>`,
  egg:(a)=>`<path d="M32 12c9 0 15 12 15 22 0 9-7 16-15 16s-15-7-15-16c0-10 6-22 15-22z" fill="${a}"/><ellipse cx="26" cy="30" rx="4" ry="5.5" fill="#ffffff66"/>`,
  bag:(a,b)=>`<path d="M22 20h20l4 30a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z" fill="${a}"/><path d="M22 20c2-4 5-6 10-6s8 2 10 6" stroke="${b}" stroke-width="3" fill="none"/><rect x="24" y="34" width="16" height="9" rx="2" fill="#ffffff66"/>`,
  box:(a,b)=>`<rect x="15" y="24" width="34" height="26" rx="4" fill="${a}"/><path d="M15 31h34" stroke="${b}" stroke-width="2.5"/><path d="M32 24v26" stroke="${b}" stroke-width="2.5"/><rect x="21" y="36" width="9" height="7" rx="2" fill="#ffffff55"/>`,
  jar:(a,b)=>`<path d="M21 26h22v24a5 5 0 0 1-5 5H26a5 5 0 0 1-5-5z" fill="${a}"/><rect x="19" y="18" width="26" height="8" rx="3" fill="${b}"/><rect x="24" y="34" width="16" height="10" rx="2" fill="#ffffff66"/>`,
  spray:(a,b)=>`<path d="M25 28h14v21a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z" fill="${a}"/><path d="M29 28V16h6v6h5" stroke="${b}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M22 22l-5-3M22 28l-5 2" stroke="${b}" stroke-width="2.6" stroke-linecap="round"/><rect x="27" y="36" width="10" height="9" rx="2" fill="#ffffff66"/>`,
  soap:(a,b)=>`<rect x="15" y="26" width="34" height="20" rx="8" fill="${a}"/><path d="M22 33c4-2 8 2 12 0s6 2 8 0" stroke="${b}" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="43" cy="20" r="4" fill="${b}" opacity=".55"/><circle cx="35" cy="16" r="2.6" fill="${b}" opacity=".4"/>`,
  bread:(a,b)=>`<ellipse cx="32" cy="36" rx="20" ry="14" fill="${a}"/><path d="M20 31c4-3 8 3 12 0s8 3 12 0" stroke="${b}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M20 39c4-3 8 3 12 0s8 3 12 0" stroke="${b}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  bun:(a,b)=>`<path d="M13 38c0-11 8-19 19-19s19 8 19 19c0 5-4 8-9 8H22c-5 0-9-3-9-8z" fill="${a}"/><path d="M24 30c3-2 5 2 8 0s5 2 8 0" stroke="${b}" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="13" y="44" width="38" height="6" rx="3" fill="${b}" opacity=".55"/>`,
  toast:(a,b)=>`<path d="M18 20c0-4 3-6 7-6h14c4 0 7 2 7 6 0 3-2 4-2 7v22a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V27c0-3-2-4-2-7z" fill="${a}"/><rect x="24" y="30" width="16" height="14" rx="3" fill="${b}" opacity=".5"/>`,
  croissant:(a,b)=>`<path d="M12 40c6-14 14-20 20-20s14 6 20 20c-6 4-13 6-20 6s-14-2-20-6z" fill="${a}"/><path d="M22 26c3 6 4 12 3 18M42 26c-3 6-4 12-3 18" stroke="${b}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  cake:(a,b)=>`<rect x="15" y="30" width="34" height="22" rx="5" fill="${a}"/><path d="M15 36c5 4 9-4 14 0s9 4 14 0 6 0 6 0" stroke="${b}" stroke-width="3" fill="none"/><circle cx="32" cy="22" r="4" fill="${b}"/>`,
  can:(a,b)=>`<rect x="20" y="18" width="24" height="32" rx="6" fill="${a}"/><rect x="20" y="26" width="24" height="16" fill="#ffffff" opacity=".45"/><ellipse cx="32" cy="18" rx="12" ry="4" fill="${b}"/>`,
  carton:(a,b)=>`<path d="M22 22l10-8 10 8v30a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4z" fill="${a}"/><path d="M22 22h20" stroke="${b}" stroke-width="2.6"/><path d="M32 14v8" stroke="${b}" stroke-width="2.6"/><rect x="26" y="34" width="12" height="10" rx="2" fill="#ffffff" opacity=".6"/>`
};

function iconHTML(p, size){
  const f = ICONS[p.shape] || ICONS.box;
  return `<svg viewBox="0 0 64 64" width="${size||58}" height="${size||58}" aria-hidden="true">${f(p.c1, p.c2 || '#6E9B52')}</svg>`;
}

const DEFAULT_PRODUCTS = [
  // خضار وفاكهة
  { id:'v1', cat:'veg', name:'طماطم', unit:'كيلو', price:18, shape:'fruit', c1:'#D9432F' },
  { id:'v2', cat:'veg', name:'بطاطس', unit:'كيلو', price:15, shape:'tuber', c1:'#C79A5B' },
  { id:'v3', cat:'veg', name:'خيار', unit:'كيلو', price:20, shape:'capsule', c1:'#4E8C46', c2:'#3B6E36' },
  { id:'v4', cat:'veg', name:'بصل', unit:'كيلو', price:12, shape:'onion', c1:'#B47C4B' },
  { id:'v5', cat:'veg', name:'جزر', unit:'كيلو', price:14, shape:'root', c1:'#E07B2A', c2:'#6E9B52' },
  { id:'v6', cat:'veg', name:'فلفل رومي', unit:'كيلو', price:35, shape:'pepper', c1:'#C7402F', c2:'#4E8C46' },
  { id:'v7', cat:'veg', name:'ليمون', unit:'كيلو', price:30, shape:'lemon', c1:'#E6C13C', c2:'#5E9448' },
  { id:'v8', cat:'veg', name:'تفاح', unit:'كيلو', price:65, shape:'fruit', c1:'#C0392B', c2:'#5E9448' },
  // ألبان وأجبان
  { id:'d1', cat:'dairy', name:'لبن طبيعي', unit:'١ لتر', price:45, shape:'bottle', c1:'#F4F1E8', c2:'#2F6F8F' },
  { id:'d2', cat:'dairy', name:'زبادي', unit:'٢٥٠ جم', price:18, shape:'cup', c1:'#F7F4EC', c2:'#2F6F8F' },
  { id:'d3', cat:'dairy', name:'جبنة بيضاء', unit:'٢٥٠ جم', price:55, shape:'cheese', c1:'#F3EBD3' },
  { id:'d4', cat:'dairy', name:'جبنة رومي', unit:'٤٠٠ جم', price:190, shape:'cheese', c1:'#E9C86A' },
  { id:'d5', cat:'dairy', name:'جبنة مثلثات', unit:'٨ قطع', price:45, shape:'cheese', c1:'#F2E0AE' },
  { id:'d6', cat:'dairy', name:'زبدة', unit:'٢٥٠ جم', price:95, shape:'box', c1:'#F0D27A', c2:'#D9B455' },
  { id:'d7', cat:'dairy', name:'بيض بلدي', unit:'طبق ٣٠', price:210, shape:'egg', c1:'#EFE3C8' },
  // بقالة جافة
  { id:'g1', cat:'dry', name:'أرز مصري', unit:'١ كجم', price:55, shape:'bag', c1:'#E7D9C0', c2:'#C6B08C' },
  { id:'g2', cat:'dry', name:'مكرونة', unit:'٤٠٠ جم', price:22, shape:'bag', c1:'#E3B75B', c2:'#C39A3E' },
  { id:'g3', cat:'dry', name:'سكر', unit:'١ كجم', price:45, shape:'bag', c1:'#F2F0EA', c2:'#D8D2C6' },
  { id:'g4', cat:'dry', name:'زيت ذرة', unit:'١ لتر', price:95, shape:'bottle', c1:'#E8C24A', c2:'#B99327' },
  { id:'g5', cat:'dry', name:'شاي', unit:'٢٥٠ جم', price:75, shape:'box', c1:'#7A4B2A', c2:'#5A3620' },
  { id:'g6', cat:'dry', name:'عدس أصفر', unit:'٥٠٠ جم', price:45, shape:'bag', c1:'#D9A24A', c2:'#B98632' },
  { id:'g7', cat:'dry', name:'فول بلدي', unit:'٥٠٠ جم', price:30, shape:'bag', c1:'#A9743F', c2:'#8A5C2F' },
  { id:'g8', cat:'dry', name:'صلصة طماطم', unit:'٣٢٠ جم', price:25, shape:'jar', c1:'#C0392B', c2:'#8E2A20' },
  { id:'g9', cat:'dry', name:'ملح', unit:'١ كجم', price:12, shape:'bag', c1:'#EDEDF0', c2:'#CFD2D8' },
  // منظفات
  { id:'c1', cat:'clean', name:'صابون غسيل', unit:'٢ كجم', price:130, shape:'bag', c1:'#4C7FBF', c2:'#356099' },
  { id:'c2', cat:'clean', name:'سائل أطباق', unit:'١ لتر', price:45, shape:'bottle', c1:'#3FA7A0', c2:'#2C837D' },
  { id:'c3', cat:'clean', name:'كلور', unit:'١ لتر', price:30, shape:'bottle', c1:'#E4EBF0', c2:'#B9C7D2' },
  { id:'c4', cat:'clean', name:'معطر أرضيات', unit:'١ لتر', price:55, shape:'spray', c1:'#8E6BB5', c2:'#6D4E92' },
  { id:'c5', cat:'clean', name:'صابون تواليت', unit:'٣ قطع', price:35, shape:'soap', c1:'#E7B7C8', c2:'#C98DA3' },
  // مخبوزات
  { id:'b1', cat:'bakery', name:'عيش بلدي', unit:'٥ أرغفة', price:8, shape:'bread', c1:'#D9A85F', c2:'#B98A43' },
  { id:'b2', cat:'bakery', name:'عيش فينو', unit:'٦ أرغفة', price:12, shape:'bun', c1:'#E0B26A', c2:'#C2924C' },
  { id:'b3', cat:'bakery', name:'توست', unit:'سن', price:40, shape:'toast', c1:'#E8C489', c2:'#C9A05F' },
  { id:'b4', cat:'bakery', name:'كرواسون', unit:'قطعة', price:15, shape:'croissant', c1:'#D99B4E', c2:'#B87C33' },
  { id:'b5', cat:'bakery', name:'كيك إسفنجي', unit:'قطعة', price:35, shape:'cake', c1:'#D9A05B', c2:'#F2E0C0' },
  // مشروبات
  { id:'k1', cat:'drinks', name:'مياه معدنية', unit:'١.٥ لتر', price:10, shape:'bottle', c1:'#CFE6F5', c2:'#3E7FA8' },
  { id:'k2', cat:'drinks', name:'مياه معدنية', unit:'٦٠٠ مل', price:5, shape:'bottle', c1:'#DDEBF6', c2:'#3E7FA8' },
  { id:'k3', cat:'drinks', name:'عصير مانجا', unit:'١ لتر', price:35, shape:'carton', c1:'#F0A33B', c2:'#C67C1B' },
  { id:'k4', cat:'drinks', name:'عصير برتقال', unit:'١ لتر', price:40, shape:'carton', c1:'#E8811F', c2:'#B96214' },
  { id:'k5', cat:'drinks', name:'مشروب غازي', unit:'١ لتر', price:30, shape:'can', c1:'#C0392B', c2:'#9E2C20' },
  { id:'k6', cat:'drinks', name:'حليب بالشوكولاتة', unit:'١٨٠ مل', price:15, shape:'carton', c1:'#8A5A3B', c2:'#6B4329' }
];
