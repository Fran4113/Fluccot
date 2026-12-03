/* Catálogo: precios POR PALLET, antes de IVA, transcritos de las seis capturas
   proporcionadas por el usuario el 1 de diciembre de 2026. No son una consulta
   de precios en tiempo real. Cada unidad del carrito es un pallet completo. */
(function(root, factory) {
  const model = factory();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.PhotonQuote = model;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const catalog = [
    {id:'longi540',brand:'LONGi',name:'Hi-MO X10 Light',model:'LR760HVHL540M/36PALLET',units:36,watts:540,price:89929.33,technology:'HPBC 2.0',tone:'amber',source:'https://betaweb.syscom.mx/categories/30?ls=30&lv=2&m=energia-y-climatizacion_energia-solar&sortBy=mas_vendidos',electrical:{voc:44.88,isc:15.25,vmp:37.11,imp:14.55},datasheet:'https://www.longi.com/au/products/modules/hi-mo-x10-guardian-light-design/'},
    {id:'leapton660',brand:'Leapton',name:'L-TOPCon bifacial',model:'LP182*210M66QNB660W/37PALLET',units:37,watts:660,price:88186.89,technology:'L-TOPCon',tone:'mint',source:'https://betaweb.syscom.mx/products/261272',electrical:{voc:50.64,isc:16.10,vmp:42.86,imp:15.40},datasheet:'https://www.leaptonenergy.jp/cms_xF2uQCfP/wp-content/uploads/2026/07/ProductSpec_LP182_210_M66Q_NB_660W_Ver.1-.pdf'},
    {id:'longi645',brand:'LONGi',name:'Hi-MO X10 Explorer',model:'LR772HVH645M/36PALLET',units:36,watts:645,price:82489.05,technology:'HPBC 2.0',tone:'lilac',source:'https://betaweb.syscom.mx/products/237575',electrical:{voc:53.8,isc:15.21,vmp:44.46,imp:14.51},datasheet:'https://wf-eu.longi.com/longi-solar-panels-datasheets/lr7-72hvh-635-650'},
    {id:'leapton730',brand:'Leapton',name:'TOPCon bifacial',model:'LP210210M66NB730W/34PALLET',units:34,watts:730,price:80148.23,technology:'TOPCon',tone:'mint',source:'https://betaweb.syscom.mx/products/261478',electrical:{voc:49.40,isc:18.74,vmp:41.41,imp:17.63},datasheet:'https://geravolt.com/en/shop/lp210210m66nb730w-730w-solar-panel-bifacial-monocrystalline-n-type-double-glass-leapton-3704/document/402#page=2'},
    {id:'longi645dust',brand:'LONGi',name:'Hi-MO X10 Anti-Dust',model:'LR772HVHF645M/35PALLET',units:35,watts:645,price:80119.18,technology:'HPBC',tone:'amber',source:'https://www.syscom.mx/products/241998',electrical:{voc:53.8,isc:15.21,vmp:44.46,imp:14.51},datasheet:'https://eu.longi.com/longi-solar-panels-datasheets/lr7-72hvhf-640-670-anti-dust'},
    {id:'leapton620',brand:'Leapton',name:'TOPCon Full Black',model:'LP182*210M66NB620WBLK/37PALLET',units:37,watts:620,price:75834.75,technology:'TOPCon',tone:'lilac',source:'https://betaweb.syscom.mx/products/261271',electrical:{voc:49.55,isc:15.93,vmp:41.06,imp:15.1},datasheet:'https://www.leaptonenergy.jp/cms_xF2uQCfP/wp-content/uploads/2024/09/ProductSpec_LP182_210_M66_NB_620W_Ver.4.pdf'}
  ];
  const bounded = (value,min,max,fallback=0) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max,Math.max(min,number)) : fallback;
  };
  function normalizeCart(cart={}) {
    return Object.fromEntries(catalog.map(product=>[product.id,Math.floor(bounded(cart[product.id]??0,0,99))]).filter(([,quantity])=>quantity>0));
  }
  function summarize(cart={}) {
    const normalized=normalizeCart(cart);
    const items=catalog.filter(p=>normalized[p.id]).map(p=>({...p,quantity:normalized[p.id],panels:p.units*normalized[p.id],subtotalCents:Math.round(p.price*100)*normalized[p.id],subtotal:Math.round(p.price*100)*normalized[p.id]/100}));
    const subtotalCents=items.reduce((sum,item)=>sum+item.subtotalCents,0),taxCents=Math.round(subtotalCents*.16);
    return {items,packages:items.reduce((sum,item)=>sum+item.quantity,0),count:items.reduce((sum,item)=>sum+item.panels,0),watts:items.reduce((sum,item)=>sum+item.watts*item.panels,0),subtotal:subtotalCents/100,tax:taxCents/100,total:(subtotalCents+taxCents)/100};
  }
  // Promedio mensual: 365/12 días. No usa ni pretende reproducir tarifas CFE.
  // La energía aprovechada se limita al consumo y no se paga por excedentes.
  function estimate(watts,{consumption=300,tariff=3,sun=5,performance=80,use=80}={}) {
    const settings={consumption:bounded(consumption,0,100000),tariff:bounded(tariff,0,100),sun:bounded(sun,0,8),performance:bounded(performance,0,100),use:bounded(use,0,100)};
    const monthlyKwh=bounded(watts,0,100000000)/1000*settings.sun*(365/12)*settings.performance/100;
    const avoidedKwh=Math.min(settings.consumption,monthlyKwh*settings.use/100);
    const monthlySavings=avoidedKwh*settings.tariff;
    return {settings,monthlyKwh,annualKwh:monthlyKwh*12,avoidedKwh,monthlySavings,annualSavings:monthlySavings*12,coverage:settings.consumption>0?avoidedKwh/settings.consumption*100:0,remainingCost:(settings.consumption-avoidedKwh)*settings.tariff};
  }
  return {catalog,bounded,normalizeCart,summarize,estimate};
});
