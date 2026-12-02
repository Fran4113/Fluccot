const test=require('node:test');
const assert=require('node:assert/strict');
const quote=require('../quote-model.js');
const solar=require('../solar-model.js');
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,`${actual} != ${expected}`);

test('Los seis precios y cantidades corresponden a los pallets de las capturas',()=>{
  assert.deepEqual(quote.catalog.map(p=>[p.units,p.price]),[[36,89929.33],[37,88186.89],[36,82489.05],[34,80148.23],[35,80119.18],[37,75834.75]]);
});
test('Un pallet de 37 no se confunde con un solo panel',()=>{
  const result=quote.summarize({leapton620:1});
  assert.equal(result.packages,1);assert.equal(result.count,37);assert.equal(result.watts,22940);
  assert.equal(result.subtotal,75834.75);assert.equal(result.tax,12133.56);assert.equal(result.total,87968.31);
});
test('Carrito mixto suma cantidades, potencia y precios en centavos',()=>{
  const result=quote.summarize({longi540:2,leapton730:1});
  assert.equal(result.packages,3);assert.equal(result.count,106);assert.equal(result.watts,63700);
  assert.equal(result.subtotal,260006.89);assert.equal(result.tax,41601.10);assert.equal(result.total,301607.99);
});
test('Carrito vacío y cantidades corruptas no producen cobros ni NaN',()=>{
  assert.deepEqual(quote.normalizeCart({longi540:-1,leapton620:Infinity,other:5,longi645:2.8,leapton730:1000}),{longi645:2,leapton730:99});
  const empty=quote.summarize();assert.equal(empty.count,0);assert.equal(empty.total,0);assert.equal(empty.tax,0);
});
test('El ahorro queda limitado al consumo y el anual equivale a doce meses',()=>{
  const result=quote.estimate(22940,{consumption:300,tariff:3,sun:5,performance:80,use:80});
  near(result.monthlyKwh,22940/1000*5*365/12*.8);
  assert.equal(result.monthlySavings,900);assert.equal(result.annualSavings,10800);assert.equal(result.coverage,100);
  near(result.annualKwh,result.monthlyKwh*12);
});
test('No hay ahorro sin sol, consumo, tarifa o aprovechamiento',()=>{
  for(const settings of [{sun:0},{consumption:0},{tariff:0},{use:0},{performance:0}])assert.equal(quote.estimate(22940,settings).monthlySavings,0);
  assert.equal(quote.estimate(0).monthlySavings,0);
});
test('El aprovechamiento parcial y las pérdidas se aplican una sola vez',()=>{
  const result=quote.estimate(1000,{consumption:10000,tariff:2,sun:4,performance:75,use:50});
  near(result.monthlyKwh,91.25);near(result.avoidedKwh,45.625);near(result.monthlySavings,91.25);
});
test('Una celda a oscuras no genera y el circuito abierto conserva voltaje',()=>{
  const dark=solar.cell({light:0});assert.equal(dark.powerMilliWatts,0);assert.equal(dark.voltage,0);
  const open=solar.cell({closed:false});assert.ok(open.voltage>0);assert.equal(open.currentMilliAmps,0);assert.equal(open.powerMilliWatts,0);
});
test('El umbral y las unidades de potencia de la celda son coherentes',()=>{
  assert.equal(solar.cell({wavelength:1250}).activated,false);
  const result=solar.cell();near(result.powerMilliWatts,result.voltage*result.currentMilliAmps);
  assert.ok(solar.cell({light:100}).currentMilliAmps>solar.cell({light:10}).currentMilliAmps);
});
test('El panel idealizado responde a la sombra, el ángulo y el tiempo',()=>{
  assert.equal(solar.panel({shade:100}).dc,0);assert.equal(solar.panel({angle:90}).dc,0);
  const result=solar.panel({light:100,hours:2});assert.equal(result.dc,400);assert.equal(result.ac,360);assert.equal(result.energyWh,720);
});
