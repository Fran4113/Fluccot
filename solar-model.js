/* Modelos didácticos puros: no representan un producto ni las mediciones reales. */
(function(root, factory) {
  const model = factory();
  if (typeof module === 'object' && module.exports) module.exports = model;
  else root.SolarModel = model;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const clamp = (value,min,max) => Math.min(max,Math.max(min,Number(value) || 0));
  function cell({light=80,wavelength=550,load=20,closed=true}={}) {
    const intensity = clamp(light,0,100)/100;
    const energy = 1240/clamp(wavelength,380,1250);
    const activated = energy >= 1.12 && intensity > 0;
    // Una celda ficticia: Voc máximo 0.60 V; Isc máximo 40 mA.
    // Equivalente lineal para enseñar el circuito, no curva I–V de un fabricante.
    const voc = activated ? .6 * Math.log1p(intensity * 99) / Math.log(100) : 0;
    const isc = activated ? .04 * intensity : 0;
    const resistance = clamp(load,5,100);
    const voltage = !closed ? voc : isc > 0 ? voc * resistance/(resistance + voc/isc) : 0;
    const current = closed ? voltage/resistance : 0;
    return {energy,activated,voc,voltage,currentMilliAmps:current*1000,powerMilliWatts:voltage*current*1000};
  }
  function panel({light=80,angle=0,shade=0,hours=4,watts=60}={}) {
    const incident = Math.max(0, Math.cos(clamp(angle,0,90) * Math.PI/180));
    const dcRaw = 400*clamp(light,0,100)/100*incident*(1-clamp(shade,0,100)/100);
    const dc = dcRaw < 1e-8 ? 0 : dcRaw;
    const ac = dc*.9; // Eficiencia fija ilustrativa del inversor: 90 %.
    const demand = clamp(watts,1,10000);
    return {dc,ac,energyWh:ac*clamp(hours,0,8),sufficient:ac+1e-8>=demand,demand};
  }
  return {cell,panel,clamp};
});
