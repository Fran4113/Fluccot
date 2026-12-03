/* Cotizador local: carrito, casa ilustrada, estimación y resumen descargable. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id), model=window.PhotonQuote;
  if(!$('productGrid')||!model)return;
  const money=value=>new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(value);
  const number=(value,digits=1)=>new Intl.NumberFormat('es-MX',{maximumFractionDigits:digits}).format(value);
  const colors={amber:'#ffba08',mint:'#4d9b28',lilac:'#0868b6'};
  let cart={},settings={consumption:300,tariff:3,sun:5,performance:80,use:80},lastRoof='',valid=true,announcement,investmentEdited=false;
  try{cart=model.normalizeCart(JSON.parse(localStorage.getItem('photon-pallet-cart-v1')||'{}')||{});}catch{}
  const inputs={monthlyConsumption:'consumption',electricityRate:'tariff',solarHours:'sun',systemPerformance:'performance',selfUse:'use'};
  function persist(){try{localStorage.setItem('photon-pallet-cart-v1',JSON.stringify(cart));}catch{}}
  function panelArt(product){
    const black=product.id==='leapton620',base=black?'#102329':'#164261',frame=black?'#102329':'#a8c2cc';
    let cells='';for(let row=0;row<6;row++)for(let col=0;col<4;col++)cells+=`<rect x="${104+col*26}" y="${28+row*24}" width="24" height="22" rx="2" fill="${base}"/><path d="M${112+col*26} ${30+row*24}v18m8-18v18" stroke="#6a91a1" stroke-width=".55"/>`;
    return `<svg viewBox="0 0 320 210" role="img" aria-label="Ilustración del panel ${product.brand} de ${product.watts} W"><ellipse cx="160" cy="185" rx="81" ry="11" fill="#071b3515"/><circle cx="237" cy="57" r="27" fill="${colors[product.tone]}" opacity=".5"/><g transform="rotate(-12 160 105)"><rect x="99" y="23" width="112" height="151" rx="3" fill="${frame}"/>${cells}<path d="m104 27 103 0-103 95Z" fill="#fff" opacity=".06"/></g></svg>`;
  }
  $('productGrid').innerHTML=model.catalog.map(product=>`<article class="product-card" data-product="${product.id}"><div class="product-art tone-${product.tone}"><span class="technology-tag">${product.technology}</span>${panelArt(product)}<span class="product-power">${product.watts} <small>Wp / panel</small></span></div><div class="product-body"><p class="product-brand">${product.brand}</p><h3>${product.name}</h3><p class="product-model">${product.model}</p><p class="pallet-size">Pallet con <strong>${product.units} paneles</strong></p><div class="product-price"><span>Precio por pallet · antes de IVA</span><strong>${money(product.price)} <small>MXN</small></strong></div><div class="product-actions"><button type="button" class="button button-gold add-panel" data-add="${product.id}" aria-label="Agregar pallet ${product.brand} ${product.name} de ${product.watts} W">Agregar pallet</button><span class="product-quantity" id="selected-${product.id}"></span></div><a class="product-source" href="${product.source}" target="_blank" rel="noopener noreferrer">Ver en SYSCOM</a></div></article>`).join('');
  function announce(text){clearTimeout(announcement);$('cartAnnouncement').textContent='';announcement=setTimeout(()=>$('cartAnnouncement').textContent=text,50);}
  function changeQuantity(id,quantity,focusAction){
    cart=model.normalizeCart({...cart,[id]:quantity});persist();render();
    if(focusAction){const control=document.querySelector(`[data-${focusAction}="${id}"]`);if(control)control.focus();else $('cartTitle').setAttribute('tabindex','-1'),$('cartTitle').focus();}
  }
  $('productGrid').addEventListener('click',event=>{const button=event.target.closest('[data-add]');if(!button)return;const id=button.dataset.add,p=model.catalog.find(x=>x.id===id);changeQuantity(id,(cart[id]||0)+1);announce(`Pallet ${p.brand} agregado: incluye ${p.units} paneles. Llevas ${cart[id]} pallets de este modelo.`);});
  function renderCart(summary){
    $('cartBadge').textContent=summary.packages;$('clearCart').disabled=summary.count===0;
    model.catalog.forEach(p=>{const n=cart[p.id]||0;$('selected-'+p.id).textContent=n?`${n} ${n===1?'pallet':'pallets'} agregado${n===1?'':'s'}`:'';const button=document.querySelector(`[data-add="${p.id}"]`);button.disabled=n>=99;button.textContent=n>=99?'Límite: 99 pallets':'Agregar pallet';});
    if(summary.count===0)$('cartLines').innerHTML='<div class="empty-cart"><div class="empty-panel" aria-hidden="true"></div><p>Un techo lleno de posibilidades.</p><span>Elige un modelo arriba para empezar.</span><a class="button button-line" href="#paneles">Explorar paneles</a></div>';
    else $('cartLines').innerHTML=summary.items.map(item=>`<article class="cart-line"><div class="cart-line-heading"><i class="cart-panel-mini tone-${item.tone}" aria-hidden="true"></i><div><h4>${item.brand} ${item.watts} W · ${item.name}</h4><p>${item.model}</p><span class="line-panels">${item.quantity} ${item.quantity===1?'pallet':'pallets'} × ${item.units} = ${item.panels} paneles</span></div><button class="remove-panel" type="button" data-remove="${item.id}" aria-label="Quitar ${item.model}">Quitar</button></div><div class="cart-line-bottom"><div class="quantity-stepper"><button type="button" data-minus="${item.id}" aria-label="Restar un pallet ${item.model}">−</button><label class="sr-only" for="qty-${item.id}">Cantidad de pallets ${item.model}</label><input id="qty-${item.id}" data-quantity="${item.id}" type="number" value="${item.quantity}" min="1" max="99" step="1" inputmode="numeric"><button type="button" data-plus="${item.id}" aria-label="Sumar un pallet ${item.model}" ${item.quantity>=99?'disabled':''}>+</button></div><div class="line-price"><strong>${money(item.subtotal)}</strong><small>${money(item.price)} por pallet + IVA</small></div></div></article>`).join('');
    $('cartSubtotal').textContent=money(summary.subtotal);
    $('cartTax').textContent=money(summary.tax);
    $('cartTotal').innerHTML=money(summary.total)+' <small>MXN</small>';
    $('cartItemCount').textContent=`${summary.packages} ${summary.packages===1?'pallet':'pallets'} · ${summary.count} paneles`;
  }
  $('cartLines').addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    for(const action of ['minus','plus','remove'])if(button.dataset[action]){const id=button.dataset[action];changeQuantity(id,action==='remove'?0:(cart[id]||0)+(action==='plus'?1:-1),action);announce('Selección actualizada.');break;}
  });
  $('cartLines').addEventListener('change',event=>{const id=event.target.dataset.quantity;if(!id)return;const n=Number(event.target.value);if(!Number.isInteger(n)||n<1||n>99){event.target.value=cart[id];announce('Usa una cantidad entera de 1 a 99 pallets.');return;}changeQuantity(id,n,'quantity');});
  $('clearCart').addEventListener('click',()=>{cart={};persist();render();announce('Se vació tu selección.');});
  // Se muestra un panel por unidad hasta doce; el conteo siempre incluye todos.
  function renderRoof(summary){
    const key=JSON.stringify(cart);if(key===lastRoof)return;lastRoof=key;
    const expanded=summary.count?Array.from({length:Math.min(summary.count,12)},(_,index)=>summary.items[index%summary.items.length]):[];
    const point=(u,v)=>{const a={x:265+(552-265)*u,y:145+(174-145)*u},b={x:330+(480-330)*u,y:276+(267-276)*u};return `${a.x+(b.x-a.x)*v},${a.y+(b.y-a.y)*v}`;};
    const roof=$('roofPanels');roof.removeAttribute('transform');
    roof.innerHTML=expanded.slice(0,12).map((item,index)=>{const col=index%4,row=Math.floor(index/4),u=col/4+.012,v=row/3+.025;return `<polygon class="roof-panel" style="--panel-delay:${index*25}ms" points="${point(u,v)} ${point(u+.218,v)} ${point(u+.218,v+.275)} ${point(u,v+.275)}" fill="url(#roofPanelCells)" stroke="${colors[item.tone]}" stroke-width="2"/>`;}).join('');
    $('roofScene').classList.toggle('has-panels',summary.count>0);
    $('roofCount').textContent=summary.count?`${summary.count} ${summary.count===1?'panel seleccionado':'paneles seleccionados'}`:'Tu techo está listo';
    $('roofPower').textContent=`${number(summary.watts/1000,2)} kWp`;
    const description=summary.count?`${summary.count} paneles seleccionados, ${number(summary.watts/1000,2)} kilovatios de potencia nominal. ${summary.count>12?'Se representan doce paneles para mantener legible la ilustración.':''}`:'Agrega un panel para verlo sobre el techo ilustrado.';
    $('roofDescription').textContent=description;
    $('roofNote').textContent=summary.count>12?`Se muestran 12 de ${summary.count} paneles. Todos cuentan en el cálculo. La casa no está a escala.`:'Vista ilustrativa, sin escala. La colocación y el espacio real se revisan al diseñar la instalación.';
  }
  function currentEstimate(){return model.estimate(model.summarize(cart).watts,settings);}
  function investmentAmount(summary){const input=$('initialInvestment');return investmentEdited?Math.min(1_000_000_000,Math.max(0,Number(input.value)||0)):summary.total;}
  function renderPayback(summary,result){
    const amount=investmentAmount(summary),annual=result.annualSavings,output=$('paybackResult');
    if(!valid){output.textContent='Corrige los datos de consumo para actualizar el cálculo.';return {amount,years:null};}
    if(!summary.count){output.textContent='Agrega paneles para estimarlo.';return {amount,years:null};}
    if(amount<=0){output.textContent='Captura una inversión inicial mayor a $0.';return {amount,years:null};}
    if(annual<=0){output.textContent='Con el ahorro anual actual no se puede estimar la recuperación.';return {amount,years:null};}
    const years=amount/annual,totalMonths=Math.max(1,Math.round(years*12)),wholeYears=Math.floor(totalMonths/12),months=totalMonths%12;
    output.textContent=wholeYears===0?`Aproximadamente ${totalMonths} ${totalMonths===1?'mes':'meses'}`:`Aproximadamente ${wholeYears} ${wholeYears===1?'año':'años'}${months?` y ${months} ${months===1?'mes':'meses'}`:''}`;
    return {amount,years};
  }
  function renderSavings(summary){
    $('settingsError').hidden=valid;$('buildQuote').disabled=!summary.count||!valid;
    const result=currentEstimate();
    if(!investmentEdited)$('initialInvestment').value=summary.total.toFixed(2);
    const values={monthlySaving:money(result.monthlySavings),annualSaving:money(result.annualSavings),monthlyAvoided:number(result.avoidedKwh),coverageValue:number(result.coverage)+' %',generationMonth:number(result.monthlyKwh)+' kWh/mes',generationYear:number(result.annualKwh)+' kWh/año'};
    for(const [id,value] of Object.entries(values))$(id).textContent=valid?value:'—';
    $('coverageBar').setAttribute('aria-valuenow',String(valid?Math.round(result.coverage):0));$('coverageBar').firstElementChild.style.width=`${valid?result.coverage:0}%`;
    $('excessNote').hidden=!valid||!summary.count||result.monthlyKwh<=settings.consumption;
    $('excessNote').textContent=`La producción estimada supera tu consumo mensual. El ahorro está limitado a lo que consumes; agregar más pallets no aumenta automáticamente el ahorro. Esta selección incluye ${summary.count} paneles.`;
    $('solarHoursValue').textContent=number(settings.sun)+' h';$('selfUseValue').textContent=settings.use+' %';$('systemPerformanceValue').textContent=settings.performance+' %';
    renderPayback(summary,result);
  }
  $('initialInvestment').addEventListener('input',()=>{investmentEdited=true;const summary=model.summarize(cart);renderPayback(summary,currentEstimate());renderFinal(summary);});
  function classroomDemand(){
    const safe=(id,max)=>{const value=Number($(id).value);return Number.isFinite(value)?Math.min(max,Math.max(0,value)):0;};
    const days=safe('classSchoolDays',31);
    const equipment=[['classLamp', 'classLampEnergy'],['classFan','classFanEnergy'],['classProjector','classProjectorEnergy']];
    const limits={classLamp:[100,1000,24],classFan:[100,3000,24],classProjector:[100,5000,24]};
    return equipment.reduce((sum,[prefix,outputId])=>{const [maxQty,maxWatts,maxHours]=limits[prefix],qty=safe(`${prefix}Qty`,maxQty),watts=safe(`${prefix}Watts`,maxWatts),hours=safe(`${prefix}Hours`,maxHours),kwh=qty*watts*hours*days/1000;$(outputId).textContent=`${number(kwh)} kWh`;return sum+kwh;},0);
  }
  function renderBatterySizing(){
    const countInput=$('classBatteryCount'),daysInput=$('classBatteryTargetDays'),count=Number(countInput.value),targetDays=Number(daysInput.value);
    const valid=Number.isInteger(count)&&count>=1&&count<=8&&Number.isInteger(targetDays)&&targetDays>=1&&targetDays<=30;
    const fields=[countInput,daysInput];fields.forEach(field=>field.setAttribute('aria-invalid',String(!valid)));
    if(!valid){$('classBatteryBank').textContent='—';$('classBatteryTopology').textContent='Ingresa de 1 a 8 módulos y de 1 a 30 días';$('classBatteryCapacity').textContent='—';$('classBatteryAutonomy').textContent='—';$('classBatteryDailyUse').textContent='—';$('classBatteryRecommendation').textContent='—';$('classBatteryRecommendationDetail').textContent='Revisa los valores ingresados.';$('classBatteryCheckTitle').textContent='Falta corregir los datos';$('classBatteryCheckText').textContent='La configuración del banco admite de 1 a 8 módulos y un objetivo de 1 a 30 días.';$('classBatteryCheck').classList.remove('is-compatible','is-incompatible');return;}
    const demand=classroomDemand(),schoolDays=Math.min(31,Math.max(0,Number($('classSchoolDays').value)||0)),dailyUse=schoolDays>0?demand/schoolDays:0,nominal=count*5,usable=nominal*.92,autonomy=dailyUse>0?usable/dailyUse:0,needed=dailyUse>0?Math.max(1,Math.ceil(dailyUse*targetDays/(5*.92))):0;
    const applianceCaps={Lamp:[100,1000],Fan:[100,3000],Projector:[100,5000]},applianceIds=['Lamp','Fan','Projector'],peakWatts=applianceIds.reduce((sum,name)=>{const [maxQty,maxWatts]=applianceCaps[name],qty=Math.min(maxQty,Math.max(0,Number($(`class${name}Qty`).value)||0)),watts=Math.min(maxWatts,Math.max(0,Number($(`class${name}Watts`).value)||0));return sum+qty*watts;},0),maxOutput=count===1?3800:5000,powerOk=peakWatts<=maxOutput,energyOk=dailyUse===0||autonomy>=targetDays;
    $('classBatteryBank').textContent=`${count} ${count===1?'módulo':'módulos'}`;$('classBatteryTopology').textContent=`51.2 V · ${count===1?'módulo único':'conexión en paralelo'}`;
    $('classBatteryCapacity').textContent=`${number(nominal,1)} / ${number(usable,1)} kWh`;$('classBatteryAutonomy').textContent=dailyUse?`${number(autonomy,1)} ${autonomy===1?'día':'días'} de clase`:'Agrega días de clase';$('classBatteryDailyUse').textContent=dailyUse?`Con ${number(dailyUse,2)} kWh por día de clase`:'El consumo diario no se puede estimar con 0 días de clase.';
    $('classBatteryRecommendation').textContent=needed>8?'> 8 módulos':`${needed} ${needed===1?'módulo':'módulos'} recomendados`;$('classBatteryRecommendationDetail').textContent=needed>8?'El objetivo supera el máximo de 8 módulos de este inversor.':needed?`Para ${targetDays} ${targetDays===1?'día':'días'} de consumo del aula.`:'Sin consumo registrado; no se requieren módulos para este escenario.';
    const check=$('classBatteryCheck');check.classList.remove('is-compatible','is-incompatible');
    if(!powerOk){$('classBatteryCheckTitle').textContent='La carga simultánea supera el límite';$('classBatteryCheckText').textContent=`El aula demanda ${number(peakWatts/1000,2)} kW al operar todo a la vez. El banco seleccionado permite hasta ${number(maxOutput/1000,1)} kW con este inversor.`;check.classList.add('is-incompatible');}
    else{$('classBatteryCheckTitle').textContent=dailyUse===0?'Potencia compatible · sin consumo diario registrado':energyOk?'Potencia compatible · autonomía suficiente':'Potencia compatible · autonomía menor al objetivo';$('classBatteryCheckText').textContent=`La carga simultánea estimada es ${number(peakWatts/1000,2)} kW; el límite del inversor es ${number(maxOutput/1000,1)} kW con ${count} ${count===1?'batería':'baterías'}. ${dailyUse===0?'Agrega días de clase para estimar la autonomía.':energyOk?'':`Para llegar a ${targetDays} ${targetDays===1?'día':'días'}, el cálculo recomienda ${needed>8?'más de 8':`${needed} ${needed===1?'módulo':'módulos'}`}.`}`;check.classList.add(energyOk?'is-compatible':'is-incompatible');}
  }
  function renderClassroomCase(){
    const sun=Number($('classSunHours').value),performance=Number($('classPerformance').value),use=Number($('classSelfUse').value);
    const product=model.catalog.find(item=>item.id===$('classPanelModel').value)||model.catalog[0];
    const monthlyDemand=classroomDemand();
    const result=model.estimate(product.watts,{consumption:monthlyDemand,tariff:3,sun,performance,use});
    const usablePerPanel=result.monthlyKwh*use/100,requiredPanels=monthlyDemand===0?0:usablePerPanel>0?Math.ceil(monthlyDemand/usablePerPanel):null;
    const pallets=requiredPanels?Math.ceil(requiredPanels/product.units):0;
    $('classSunValue').textContent=number(sun)+' h';$('classPerformanceValue').textContent=performance+' %';$('classUseValue').textContent=use+' %';
    $('classMonthlyUse').textContent=`${number(monthlyDemand)} kWh/mes`;
    $('classProduction').textContent=number(result.monthlyKwh)+' kWh/mes';$('classCoverage').textContent=number(result.coverage)+' %';
    $('classMonthlySaving').textContent=money(result.monthlySavings);$('classAnnualSaving').textContent=money(result.annualSavings);
    $('classModelDetails').textContent=`${product.brand} ${product.watts} Wp · ${product.units} módulos por pallet · ${money(product.price)} por pallet antes de IVA.`;
    $('classPanelCount').textContent=requiredPanels===null?'No disponible con estas condiciones':`${requiredPanels} ${requiredPanels===1?'módulo':'módulos'}`;
    $('classArrayPower').textContent=requiredPanels===null?'—':`${number(product.watts*requiredPanels/1000,2)} kWp`;
    $('classPalletEquivalent').textContent=requiredPanels===null?'—':`${pallets} ${pallets===1?'pallet':'pallets'} · ${pallets*product.units} módulos`;
    $('classPalletQuote').textContent=requiredPanels===null?'Aumenta las horas de sol o el aprovechamiento para calcular.':`${money(pallets*product.price*1.16)} MXN con IVA estimado`;
  }
  function selectedClassPanel(){return model.catalog.find(item=>item.id===$('classPanelModel').value)||model.catalog[0];}
  function syncElectricalSpecs(){
    const product=selectedClassPanel(),specs=product.electrical;
    for(const [id,key] of [['classVmp','vmp'],['classImp','imp'],['classVoc','voc'],['classIsc','isc']])$(id).value=specs?String(specs[key]):'';
    const source=$('classDatasheet');source.hidden=!product.datasheet;if(product.datasheet)source.href=product.datasheet;
    $('classArrayWarning').textContent=!specs?`No hay datos eléctricos verificados aquí para ${product.model}. Captura Vmp, Imp, Voc e Isc de su ficha técnica para calcular el arreglo.`:product.id==='leapton660'?'Leapton publica para LP182*210-M-66Q-NB-660W: Vmp 42.86 V, Imp 15.40 A, Voc 50.64 V e Isc 16.10 A; esos son los valores cargados. La ficha comercial de SYSCOM para el pallet con el mismo código difiere en Voc e Isc (51.12 V y 16.30 A). El cálculo toma Leapton como referencia técnica; antes de comprar, confirma con SYSCOM la ficha exacta del pallet/lote.':'Ejemplo didáctico con valores STC de ficha técnica: verifica límites del inversor, temperatura mínima, protecciones y normativa antes de diseñar una instalación real.';
  }
  function renderClassroomArray(){
    const product=selectedClassPanel(),series=Number($('classSeries').value),strings=Number($('classStrings').value);
    const values=['classVmp','classImp','classVoc','classIsc'].map(id=>Number($(id).value));
    const valid=values.every(value=>Number.isFinite(value)&&value>0)&&Number.isInteger(series)&&series>=1&&series<=30&&Number.isInteger(strings)&&strings>=1&&strings<=20;
    if(!valid){for(const id of ['classArrayModules','classArrayVmp','classArrayImp','classArrayLimits','classArrayElectricPower'])$(id).textContent='—';return;}
    const [vmp,imp,voc,isc]=values,modules=series*strings;
    $('classArrayModules').textContent=String(modules);$('classArrayVmp').textContent=`${number(vmp*series,2)} V`;
    $('classArrayImp').textContent=`${number(imp*strings,2)} A`;$('classArrayLimits').textContent=`${number(voc*series,2)} V / ${number(isc*strings,2)} A`;
    $('classArrayElectricPower').textContent=`${number(product.watts*modules,0)} W`;
  }
  function renderInverterCheck(){
    const product=selectedClassPanel(),series=Number($('classSeries').value),strings=Number($('classStrings').value),[vmp,imp,voc,isc]=['classVmp','classImp','classVoc','classIsc'].map(id=>Number($(id).value));
    const box=$('inverterCheck'),title=$('inverterCheckTitle'),message=$('inverterCheckText');
    const valid=[vmp,imp,voc,isc].every(value=>Number.isFinite(value)&&value>0)&&Number.isInteger(series)&&series>0&&Number.isInteger(strings)&&strings>0;
    box.classList.remove('is-compatible','is-incompatible');
    if(!valid){title.textContent='Compatibilidad pendiente';message.textContent='Completa Vmp, Imp, Voc e Isc de la ficha del módulo para comparar.';return;}
    const stringVmp=vmp*series,stringVoc=voc*series,currentPerTracker=imp,shortCircuitPerTracker=isc,power=product.watts*series*strings;
    const issues=[];
    if(stringVmp<100||stringVmp>560)issues.push(`Vmp de string ${number(stringVmp,1)} V fuera del MPPT 100–560 V`);
    if(stringVoc>600)issues.push(`Voc de string ${number(stringVoc,1)} V supera 600 V`);
    if(currentPerTracker>16)issues.push(`Imp ${number(currentPerTracker,2)} A supera 16 A por MPPT`);
    if(shortCircuitPerTracker>24)issues.push(`Isc ${number(shortCircuitPerTracker,2)} A supera 24 A por MPPT`);
    if(strings>2)issues.push('más de 2 ramas: excede sus 2 entradas MPPT (1 string por MPPT)');
    if(power>10000)issues.push(`potencia ${number(power,0)} Wp supera 10,000 Wp recomendados`);
    if(issues.length){title.textContent='No compatible con esta configuración';message.textContent=issues.join('; ')+'.';box.classList.add('is-incompatible');return;}
    title.textContent='Compatible en esta revisión STC';message.textContent=`${series} en serie × ${strings} ${strings===1?'rama':'ramas'}: ${number(power/1000,2)} kWp, Vmp ${number(stringVmp,1)} V, Voc ${number(stringVoc,1)} V, Imp ${number(currentPerTracker,2)} A y Isc ${number(shortCircuitPerTracker,2)} A por MPPT.`;box.classList.add('is-compatible');
  }
  ['classSunHours','classPerformance','classSelfUse','classSchoolDays','classLampQty','classLampWatts','classLampHours','classFanQty','classFanWatts','classFanHours','classProjectorQty','classProjectorWatts','classProjectorHours'].forEach(id=>$(id).addEventListener('input',()=>{renderClassroomCase();renderBatterySizing();}));
  ['classBatteryCount','classBatteryTargetDays'].forEach(id=>$(id).addEventListener('input',renderBatterySizing));
  $('classPanelModel').innerHTML=model.catalog.map(product=>`<option value="${product.id}">${product.brand} · ${product.watts} Wp · ${product.name}</option>`).join('');
  $('classPanelModel').addEventListener('change',()=>{syncElectricalSpecs();renderClassroomCase();renderClassroomArray();renderInverterCheck();});
  ['classVmp','classImp','classVoc','classIsc','classSeries','classStrings'].forEach(id=>$(id).addEventListener('input',()=>{renderClassroomArray();renderInverterCheck();}));
  $('applyInverterExample').addEventListener('click',()=>{$('classSeries').value='9';$('classStrings').value='1';renderClassroomArray();renderInverterCheck();});
  $('loadClassroomCase').addEventListener('click',()=>{
    $('monthlyConsumption').value=classroomDemand().toFixed(1);$('electricityRate').value='3';
    $('solarHours').value=$('classSunHours').value;$('systemPerformance').value=$('classPerformance').value;$('selfUse').value=$('classSelfUse').value;
    Object.keys(inputs).forEach(id=>$(id).dispatchEvent(new Event('input',{bubbles:true})));
    $('classroomStatus').textContent='Listo: consumo y supuestos del aula cargados. Tu selección de pallets se conservó.';
    $('classroomStatus').classList.add('classroom-status-active');
    $('classroomStatus').setAttribute('aria-live','polite');
    $('cotizacion').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});
  });
  function quoteText(){
    const summary=model.summarize(cart),result=currentEstimate(),payback=renderPayback(summary,result);
    return [
      'FLUCCOT · PROPUESTA TÉCNICO COMERCIAL','Responsable: Franklin Iribe · Teléfono: contacto por confirmar','',
      ...summary.items.map(item=>`${item.quantity} × pallet ${item.brand} ${item.name}\n  Modelo: ${item.model}\n  ${item.units} paneles por pallet · ${item.panels} paneles de ${item.watts} Wp\n  Precio por pallet: ${money(item.price)} MXN + IVA · Importe antes de IVA: ${money(item.subtotal)} MXN`),
      '',`${summary.packages} pallets · ${summary.count} paneles · ${number(summary.watts/1000,2)} kWp`,
      `Subtotal: ${money(summary.subtotal)} MXN`,`IVA calculado (16 %): ${money(summary.tax)} MXN`,`TOTAL CON IVA: ${money(summary.total)} MXN`,
      '','AHORRO ESTIMADO',`Mensual: ${money(result.monthlySavings)} MXN · Anual: ${money(result.annualSavings)} MXN`,
      `Inversión inicial usada para recuperación: ${money(payback.amount)} MXN`,`Recuperación simple estimada: ${payback.years===null?'No calculable con este escenario':`${number(payback.years,2)} años`}`,
      `Consumo evitado: ${number(result.avoidedKwh)} kWh/mes. Cobertura: ${number(result.coverage)} %.`,
      `Producción: ${number(result.monthlyKwh)} kWh/mes · ${number(result.annualKwh)} kWh/año.`,
      '','DATOS DEL ESCENARIO',`Consumo: ${settings.consumption} kWh/mes. Costo de energía: ${money(settings.tariff)} MXN/kWh.`,
      `Sol pico: ${settings.sun} h/día. Rendimiento: ${settings.performance} %. Aprovechamiento: ${settings.use} %.`,
      '','ALCANCE',
      'Precios por pallet transcritos de las capturas de SYSCOM proporcionadas el 1 de diciembre de 2026. No son una consulta en tiempo real. Disponibilidad y condiciones del proveedor por confirmar. IVA calculado al 16 %.',
      'La inversión inicial empieza con el total de los pallets seleccionados con IVA. Puedes editarla para agregar inversor, baterías, estructura, protecciones, instalación o envío. El periodo es una recuperación simple: inversión inicial dividida entre ahorro anual estimado; no considera financiamiento, mantenimiento, degradación, tarifas futuras ni cargos fijos.',
      'Estimación simplificada con condiciones constantes: 365 días por año y 365/12 días por mes. El ahorro se limita al consumo y no incluye cargos fijos ni créditos por excedentes. No garantiza ahorro real, espacio suficiente en el techo ni compatibilidad eléctrica de modelos. No se realizó una compra ni un cobro.',
      'Modelos: https://www.syscom.mx/categories/66416','',
      'FLUCCOT · Cotizador de celdas solares · Proyecto académico TE1020 · A01744478'
    ].join('\n');
  }
  function renderFinal(summary){
    if($('quoteFinal').hidden)return;
    const result=currentEstimate(),payback=renderPayback(summary,result);
    $('quoteFinalContent').innerHTML=`
      <div class="proposal-brand"><div class="proposal-logo" aria-label="FLUCCOT"><svg class="proposal-logo-mark" aria-hidden="true"><use href="#sun-symbol"/></svg><span>FLU<strong>CCOT</strong></span></div><p>Franklin Iribe<br>Teléfono: contacto por confirmar</p><span>Propuesta técnico comercial · ${new Intl.DateTimeFormat('es-MX',{dateStyle:'long'}).format(new Date())}</span></div>
      <ul class="final-products">${summary.items.map(item=>`<li><div><strong>${item.quantity} × pallet ${item.brand} ${item.name}</strong><span>${item.model}</span><span>${item.panels} paneles (${item.units} por pallet) · ${item.watts} Wp por panel · ${money(item.price)} por pallet + IVA</span></div><b>${money(item.subtotal)} MXN<br><small>antes de IVA</small></b></li>`).join('')}</ul>
      <div class="final-price-breakdown"><p>${summary.packages} pallets · ${summary.count} paneles · ${number(summary.watts/1000,2)} kWp</p><div><span>Subtotal</span><b>${money(summary.subtotal)} MXN</b></div><div><span>IVA calculado (16 %)</span><b>${money(summary.tax)} MXN</b></div><div class="final-grand-total"><span>Total con IVA</span><strong>${money(summary.total)} MXN</strong></div></div>
      <div class="final-totals"><p><span>Ahorro estimado al mes</span><strong>${valid?money(result.monthlySavings)+' MXN':'Datos por corregir'}</strong></p><p><span>Ahorro estimado al año</span><strong>${valid?money(result.annualSavings)+' MXN':'Datos por corregir'}</strong></p><p><span>Recuperación simple estimada</span><strong>${payback.years===null?'No calculable':`${number(payback.years,2)} años`}</strong></p></div>
      <p class="final-assumptions">Inversión inicial usada: ${money(payback.amount)} MXN. Empieza con los paneles seleccionados; puedes editarla para incluir el costo de un sistema completo.</p>
      <p class="final-assumptions">Escenario: ${settings.consumption} kWh/mes · ${money(settings.tariff)}/kWh · ${settings.sun} h de sol pico/día · rendimiento ${settings.performance} % · aprovechamiento ${settings.use} %. Datos editables; resultados aproximados.</p>
      <p class="final-assumptions">La inversión de referencia inicia con los pallets y el IVA calculado al 16 %; no incluye inversor, batería, estructura, instalación, protecciones ni envío, salvo que ajustes el campo de inversión. La recuperación simple divide esa inversión entre el ahorro anual estimado y supone condiciones constantes; no considera financiamiento, mantenimiento, degradación, cargos fijos ni cambios tarifarios. No es una garantía financiera.</p>
      <div class="proposal-brand proposal-signoff"><strong>FLUCCOT · Franklin Iribe</strong><span>Cotizador de celdas solares · Proyecto académico TE1020 · A01744478</span><span>Teléfono: contacto por confirmar</span></div>`;
    $('downloadQuote').disabled=!valid||!summary.count;$('copyQuote').disabled=!valid||!summary.count;
    if(!$('quoteCopyFallback').hidden)$('quoteCopyFallback').value=quoteText();
  }

  function render(){const summary=model.summarize(cart);renderCart(summary);renderRoof(summary);renderSavings(summary);renderFinal(summary);}
  Object.entries(inputs).forEach(([id,key])=>$(id).addEventListener('input',()=>{
    valid=$('monthlyConsumption').value!==''&&$('electricityRate').value!==''&&$('monthlyConsumption').checkValidity()&&$('electricityRate').checkValidity();
    if(valid)Object.entries(inputs).forEach(([input,name])=>settings[name]=Number($(input).value));
    else if($(id).type==='range')settings[key]=Number($(id).value);
    const summary=model.summarize(cart);renderSavings(summary);renderFinal(summary);
  }));
  $('buildQuote').addEventListener('click',()=>{$('quoteFinal').hidden=false;renderFinal(model.summarize(cart));$('quoteFinalTitle').focus({preventScroll:true});$('quoteFinal').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});});
  $('closeQuote').addEventListener('click',()=>{$('quoteFinal').hidden=true;$('buildQuote').focus();});
  $('downloadQuote').addEventListener('click',()=>window.print());
  $('copyQuote').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(quoteText());$('quoteExportStatus').textContent='Cotización copiada.';}catch{$('quoteCopyFallback').hidden=false;$('quoteCopyFallback').value=quoteText();$('quoteCopyFallback').focus();$('quoteCopyFallback').select();$('quoteExportStatus').textContent='Selecciona y copia el resumen de abajo.';}});
  render();syncElectricalSpecs();renderClassroomCase();renderClassroomArray();renderInverterCheck();renderBatterySizing();
})();
