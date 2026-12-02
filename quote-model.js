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
    {id:'longi540',brand:'LONGi',name:'Hi-MO X10 Light',model:'LR760HVHL540M/36PALLET',units:36,watts:540,price:89929.33,technology:'HPBC 2.0',tone:'amber',source:'https://www.syscom.mx/categories/66416'},
    {id:'leapton660',brand:'Leapton',name:'L-TOPCon bifacial',model:'LP182*210M66QNB660W/37PALLET',units:37,watts:660,price:88186.89,technology:'L-TOPCon',tone:'mint',source:'https://www.syscom.mx/categories/66416'},
    {id:'longi645',brand:'LONGi',name:'Hi-MO X10 Explorer',model:'LR772HVH645M/36PALLET',units:36,watts:645,price:82489.05,technology:'HPBC 2.0',tone:'lilac',source:'https://www.syscom.mx/categories/66416'},
    {id:'leapton730',brand:'Leapton',name:'TOPCon bifacial',model:'LP210210M66NB730W/34PALLET',units:34,watts:730,price:80148.23,technology:'TOPCon',tone:'mint',source:'https://www.syscom.mx/products/261478'},
    {id:'longi645dust',brand:'LONGi',name:'Hi-MO X10 Anti-Dust',model:'LR772HVHF645M/35PALLET',units:35,watts:645,price:80119.18,technology:'HPBC',tone:'amber',source:'https://www.syscom.mx/categories/66416'},
    {id:'leapton620',brand:'Leapton',name:'TOPCon Full Black',model:'LP182*210M66NB620WBLK/37PALLET',units:37,watts:620,price:75834.75,technology:'TOPCon',tone:'lilac',source:'https://www.syscom.mx/products/261271'}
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
