/* Interacciones del laboratorio. Cada experiencia usa su propio modelo y estado. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const defaults = { mode:'celda', cell:{light:80,wavelength:550,load:20,closed:true}, panel:{light:80,angle:0,shade:0,hours:4,watts:60}, paused:false };
  let state = structuredClone(defaults);
  try {
    const saved = JSON.parse(sessionStorage.getItem('photon-lab-v3') || 'null');
    if (saved) {
      const clamp=SolarModel.clamp;
      state.cell={light:clamp(saved.cell?.light??80,0,100),wavelength:clamp(saved.cell?.wavelength??550,380,1250),load:clamp(saved.cell?.load??20,5,100),closed:saved.cell?.closed!==false};
      state.panel={light:clamp(saved.panel?.light??80,0,100),angle:clamp(saved.panel?.angle??0,0,90),shade:clamp(saved.panel?.shade??0,0,100),hours:clamp(saved.panel?.hours??4,0,8),watts:[10,50,60].includes(saved.panel?.watts)?saved.panel.watts:60};
      state.mode=saved.mode==='panel'?'panel':'celda'; state.paused=!!saved.paused;
    }
  } catch {}
  const save = () => { try { sessionStorage.setItem('photon-lab-v3',JSON.stringify(state)); } catch {} };
  const number = value => new Intl.NumberFormat('es-MX',{maximumFractionDigits:1}).format(value);
  let cellAnnouncement,panelAnnouncement;
  function announce(id,text) {
    const update=()=>{if($(id).textContent!==text)$(id).textContent=text;};
    if(id==='cellObservation'){clearTimeout(cellAnnouncement);cellAnnouncement=setTimeout(update,160);}
    else{clearTimeout(panelAnnouncement);panelAnnouncement=setTimeout(update,160);}
  }
  const photons=[...document.querySelectorAll('.photon-stream i')]; photons.forEach((item,i)=>item.style.setProperty('--i',i));
  function lightColor(wavelength) {
    if(wavelength>=780)return '#c9bfdd';
    const stops=[[380,275],[450,235],[495,185],[550,105],[590,45],[650,0],[779,0]];
    for(let i=1;i<stops.length;i++)if(wavelength<=stops[i][0]){const [a,h1]=stops[i-1],[b,h2]=stops[i];return `hsl(${h1+(h2-h1)*(wavelength-a)/(b-a)} 80% 65%)`;}
    return '#f2b544';
  }
  function updateCell() {
    const result=SolarModel.cell(state.cell),scene=$('cellScene');
    $('cellLightValue').textContent=`${state.cell.light} %`;
    $('wavelengthValue').textContent=`${state.cell.wavelength} nm`;
    $('loadValue').textContent=`${state.cell.load} Ω`;
    $('photonEnergy').textContent=`${result.energy.toFixed(2)} eV`;
    $('voltageValue').textContent=result.voltage.toFixed(2);
    $('currentValue').textContent=result.currentMilliAmps.toFixed(2);
    $('cellPowerValue').textContent=result.powerMilliWatts.toFixed(2);
    scene.dataset.active=String(result.activated);scene.dataset.closed=String(state.cell.closed);
    scene.style.setProperty('--light-opacity',String(.12+state.cell.light/100*.88));
    scene.style.setProperty('--photon-color',lightColor(state.cell.wavelength));
    photons.forEach((photon,i)=>{photon.hidden=i>=Math.ceil(state.cell.light/100*photons.length);});
    $('circuitToggle').setAttribute('aria-pressed',String(state.cell.closed));
    $('circuitButtonText').textContent=state.cell.closed?'Abrir circuito':'Cerrar circuito';
    $('circuitState').textContent=state.cell.closed?'Circuito cerrado':'Circuito abierto: la corriente se detiene';
    $('photonLabel').textContent=state.cell.light===0?'No llega luz':state.cell.wavelength>=780?'Luz infrarroja · representada para verla':'Luz llegando a la celda';
    let explanation;
    if(state.cell.light===0)explanation='Sin luz, este modelo no produce voltaje ni corriente. Aumenta la luz para volver a activarlo.';
    else if(!result.activated)explanation='Llegan fotones, pero cada uno tiene menos energía que el umbral del silicio. En este modelo no se generan cargas móviles.';
    else if(!state.cell.closed)explanation='El circuito está abierto: no circula corriente. La celda iluminada conserva voltaje entre sus contactos.';
    else explanation=`La luz activa las cargas y el circuito permite que circulen. Esta celda entrega ${result.powerMilliWatts.toFixed(2)} mW al dispositivo del modelo.`;
    announce('cellObservation',explanation);save();
  }
  function updatePanel() {
    const result=SolarModel.panel(state.panel),scene=$('systemScene');
    $('panelLightValue').textContent=`${state.panel.light} %`;
    $('panelAngleValue').textContent=`${state.panel.angle}°`;
    $('panelShadowValue').textContent=`${state.panel.shade} %`;
    $('panelHoursValue').textContent=`${number(state.panel.hours)} h`;
    $('dcPower').textContent=number(result.dc);$('acPower').textContent=number(result.ac);$('energyValue').textContent=number(result.energyWh);
    scene.dataset.producing=String(result.dc>0);scene.dataset.enough=String(result.sufficient);
    scene.style.setProperty('--sun-opacity',String(.08+state.panel.light/100*.92));
    scene.style.setProperty('--panel-tilt',`${state.panel.angle*.13}deg`);
    $('panelShade').setAttribute('width',String(225*state.panel.shade/100));
    document.querySelectorAll('[data-watts]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.watts)===state.panel.watts)));
    const names={10:'la lámpara',60:'la laptop',50:'el ventilador'};
    $('applianceResult').textContent=result.sufficient?`La potencia estimada alcanza para ${names[state.panel.watts]} de ${state.panel.watts} W en estas condiciones.`:`La potencia estimada no alcanza para ${names[state.panel.watts]} de ${state.panel.watts} W en estas condiciones.`;
    $('applianceResult').dataset.enough=String(result.sufficient);
    let text=result.dc===0?'En estas condiciones el panel no entrega potencia. Prueba más luz, menos sombra o que la luz llegue de frente.':`El panel entrega ${number(result.dc)} W. Después del inversor quedan ${number(result.ac)} W para comparar con el equipo.`;
    announce('panelObservation',text);save();
  }
  const cellInputs={cellLight:'light',wavelengthRange:'wavelength',loadRange:'load'};
  const panelInputs={panelLight:'light',panelAngle:'angle',panelShadow:'shade',panelHours:'hours'};
  function syncInputs(){Object.entries(cellInputs).forEach(([id,key])=>$(id).value=state.cell[key]);Object.entries(panelInputs).forEach(([id,key])=>$(id).value=state.panel[key]);}
  Object.entries(cellInputs).forEach(([id,key])=>$(id).addEventListener('input',event=>{state.cell[key]=Number(event.target.value);updateCell();}));
  Object.entries(panelInputs).forEach(([id,key])=>$(id).addEventListener('input',event=>{state.panel[key]=Number(event.target.value);updatePanel();}));
  $('circuitToggle').addEventListener('click',()=>{state.cell.closed=!state.cell.closed;updateCell();});
  $('darkChallenge').addEventListener('click',()=>{state.cell.light=0;syncInputs();updateCell();});
  $('openChallenge').addEventListener('click',()=>{state.cell.closed=false;syncInputs();updateCell();});
  $('resetCell').addEventListener('click',()=>{state.cell={...defaults.cell};syncInputs();updateCell();});
  $('resetPanel').addEventListener('click',()=>{state.panel={...defaults.panel};syncInputs();updatePanel();});
  document.querySelectorAll('[data-watts]').forEach(button=>button.addEventListener('click',()=>{state.panel.watts=Number(button.dataset.watts);updatePanel();}));
  function motionState(){document.body.classList.toggle('motion-paused',state.paused||reduced.matches||document.hidden);$('animationToggle').textContent=reduced.matches?'Movimiento reducido':state.paused?'Reanudar animación':'Pausar animación';$('animationToggle').setAttribute('aria-pressed',String(state.paused||reduced.matches));$('animationToggle').disabled=reduced.matches;}
  $('animationToggle').addEventListener('click',()=>{state.paused=!state.paused;motionState();save();});reduced.addEventListener('change',motionState);document.addEventListener('visibilitychange',motionState);
  const tabs=[...document.querySelectorAll('[data-mode]')];
  function selectMode(mode,changeHash=false){
    state.mode=mode==='panel'?'panel':'celda';
    tabs.forEach(tab=>{const selected=tab.dataset.mode===state.mode;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;});
    $('cellExperience').hidden=state.mode!=='celda';$('panelExperience').hidden=state.mode!=='panel';
    const active=state.mode==='celda'?$('cellExperience'):$('panelExperience');active.classList.remove('mode-enter');void active.offsetWidth;if(!reduced.matches)active.classList.add('mode-enter');
    if(changeHash)history.replaceState(null,'',`#${state.mode}`);save();
  }
  tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>selectMode(tab.dataset.mode,true));tab.addEventListener('keydown',event=>{let target;if(event.key==='ArrowRight'||event.key==='ArrowLeft')target=tabs[1-index];else if(event.key==='Home')target=tabs[0];else if(event.key==='End')target=tabs[1];if(target){event.preventDefault();selectMode(target.dataset.mode,true);target.focus();}});});
  window.addEventListener('hashchange',()=>selectMode(location.hash==='#panel'?'panel':'celda'));
  const menu=document.querySelector('.mobile-menu'),nav=$('navigation');
  const closeMenu=()=>{menu.setAttribute('aria-expanded','false');nav.classList.remove('is-open');};
  menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open);});
  nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
  syncInputs();updateCell();updatePanel();motionState();selectMode(['#panel','#celda'].includes(location.hash)?location.hash.slice(1):state.mode);
})();
