
    /* 08. Interfaz. Funciona incluso si no hay WebGL o no carga Three.js. */
    (() => {
      'use strict';
      const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
      const state = { reduced: motionQuery.matches, paused: false, exploded: false, light: .8 };
      const byId = id => document.getElementById(id);
      const motionButton = byId('motionButton');
      const layersButton = byId('layersButton');
      let sceneController = null;
      document.documentElement.classList.toggle('reduced', state.reduced);

      // El lector de pantalla recibe la frase completa, no las letras separadas.
      const title = byId('hero-title');
      title.setAttribute('aria-label', 'La luz se transforma en electricidad.');
      let letterIndex = 0;
      title.querySelectorAll('.title-line').forEach(line => {
        const text = line.textContent;
        line.setAttribute('aria-hidden', 'true');
        line.textContent = '';
        for (const character of text) {
          const span = document.createElement('span');
          span.className = 'letter';
          span.style.setProperty('--letter', letterIndex++);
          span.textContent = character === ' ' ? '\u00a0' : character;
          line.appendChild(span);
        }
      });
      title.classList.add('title-animate');

      if ('IntersectionObserver' in window) {
        document.documentElement.classList.add('reveal-ready');
        const revealObserver = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              revealObserver.unobserve(entry.target);
            }
          });
        }, { threshold: .08 });
        document.querySelectorAll('.reveal').forEach(item => revealObserver.observe(item));
      }

      const menu = document.querySelector('.mobile-menu');
      const navigation = byId('navigation');
      const closeMenu = () => { menu.setAttribute('aria-expanded', 'false'); navigation.classList.remove('is-open'); };
      menu.addEventListener('click', () => {
        const open = menu.getAttribute('aria-expanded') !== 'true';
        menu.setAttribute('aria-expanded', String(open));
        navigation.classList.toggle('is-open', open);
      });
      navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
      document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });

      byId('sunlight').addEventListener('input', event => {
        state.light = Number(event.target.value) / 100;
        byId('lightValue').textContent = `${event.target.value} %`;
        byId('powerValue').textContent = Math.round(400 * state.light);
        document.getElementById('homeLoad').classList.toggle('is-off', state.light === 0);
        document.getElementById('homeLoadText').textContent = state.light === 0 ? 'Sin luz, sin producción' : 'Hay electricidad';
        sceneController?.update();
      });
      layersButton.addEventListener('click', () => {
        state.exploded = !state.exploded;
        layersButton.setAttribute('aria-pressed', String(state.exploded));
        layersButton.textContent = state.exploded ? 'Unir capas' : 'Ver dentro';
        byId('sceneHint').lastChild.textContent = state.exploded ? ' Vidrio · celdas · soporte posterior' : ' Mueve el cursor y explora el panel';
        sceneController?.update();
      });
      const setMotionLabel = () => {
        motionButton.textContent = state.reduced ? 'Movimiento reducido' : state.paused ? 'Reanudar' : 'Pausar';
        motionButton.disabled = state.reduced;
        motionButton.setAttribute('aria-pressed', String(state.paused || state.reduced));
      };
      motionButton.addEventListener('click', () => { state.paused = !state.paused; setMotionLabel(); sceneController?.update(); });
      const onMotionChange = event => {
        state.reduced = event.matches;
        document.documentElement.classList.toggle('reduced', state.reduced);
        setMotionLabel();
        sceneController?.update();
      };
      if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
      else motionQuery.addListener(onMotionChange);
      setMotionLabel();

      // Copia explícita; si el navegador no permite portapapeles, muestra el texto.
      byId('contactForm').addEventListener('submit', async event => {
        event.preventDefault();
        const name = byId('contactName').value.trim();
        const email = byId('contactEmail').value.trim();
        const message = byId('contactMessage').value.trim();
        if (!name || !message) { byId('formStatus').textContent = 'Escribe tu nombre y tu idea para preparar la consulta.'; return; }
        const text = `Consulta para Photon Labs\nNombre: ${name}${email ? '\nCorreo: ' + email : ''}\n\n${message}`;
        try {
          if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
          await navigator.clipboard.writeText(text);
          byId('copyOutput').hidden = true;
          byId('formStatus').textContent = 'Consulta copiada. Ya puedes pegarla en tu mensaje.';
        } catch {
          const output = byId('copyOutput'); output.value = text; output.hidden = false; output.focus(); output.select();
          byId('formStatus').textContent = 'Tu consulta está lista abajo. Selecciona y copia el texto para compartirlo.';
        }
      });

      // Alternativa visual sin WebGL: evita un espacio vacío durante la carga.
      const host = byId('scene');
      const fallback = host.querySelector('.scene-fallback');
      for (let i = 0; i < 60; i++) fallback.appendChild(document.createElement('span'));
      if (matchMedia('(pointer: coarse)').matches) byId('sceneHint').lastChild.textContent = ' Toca y desliza sobre el panel para explorar';

      /* 09. Carga fija desde cdnjs, sin módulos ni otras dependencias.
         Carga asíncrona: el HTML sigue disponible si no hay conexión. */
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
      script.async = true;
      script.onload = () => {
        try { sceneController = createSolarScene(window.THREE, host, state); }
        catch { showFallback(); }
      };
      script.onerror = showFallback;
      document.head.appendChild(script);
      function showFallback() {
        host.classList.remove('has-webgl');
        const canvas = host.querySelector('canvas'); if (canvas) canvas.hidden = true;
        layersButton.disabled = true; motionButton.disabled = true;
        byId('sceneHint').lastChild.textContent = ' Vista ilustrada · el control de luz sigue disponible';
      }

      /* 10. Three.js: un panel con textura propia, capas separables y fotones.
         Rendimiento: un solo contexto, geometrías compartidas, sin efectos de
         postprocesado, píxeles limitados y render suspendido fuera de pantalla. */
      function createSolarScene(THREE, container, model) {
        if (!THREE) throw new Error('Three.js unavailable');
        const canvas = document.createElement('canvas');
        const attributes = { alpha: true, antialias: true, powerPreference: 'high-performance' };
        const context = canvas.getContext('webgl2', attributes) || canvas.getContext('webgl', attributes);
        if (!context) throw new Error('WebGL unavailable');
        const renderer = new THREE.WebGLRenderer({ canvas, context, ...attributes });
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.1;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.setClearColor(0x071b35, 0);
        container.appendChild(canvas);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(33, 1, .1, 35);
        camera.position.set(0, .6, 8.4);
        camera.lookAt(0, 0, 0);
        scene.add(new THREE.HemisphereLight(0xd5eeff, 0x0a192c, .85));
        const key = new THREE.DirectionalLight(0xffedc3, 1.5);
        key.position.set(3, 5, 6); key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.camera.left = -4; key.shadow.camera.right = 4;
        key.shadow.camera.top = 4; key.shadow.camera.bottom = -4;
        key.shadow.camera.near = .1; key.shadow.camera.far = 18;
        key.shadow.bias = -.001; key.shadow.normalBias = .02;
        scene.add(key);
        const rim = new THREE.DirectionalLight(0x7fb9ff, 1.1); rim.position.set(-4, 1, 2); scene.add(rim);
        const warm = new THREE.PointLight(0xffbd42, .5, 12); warm.position.set(2, 2, 3); scene.add(warm);

        const pivot = new THREE.Group(); scene.add(pivot);
        pivot.scale.setScalar(.79);
        pivot.position.y = .48;
        pivot.rotation.set(-.25, -.46, -.18);
        const body = new THREE.Group(); const cells = new THREE.Group(); const glass = new THREE.Group();
        pivot.add(body, cells, glass);
        const silver = new THREE.MeshStandardMaterial({ color: 0xb5c5cc, metalness: .78, roughness: .32 });
        const backMaterial = new THREE.MeshStandardMaterial({ color: 0x849fae, metalness: .35, roughness: .65 });
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.34, 3.42, .1), backMaterial); base.castShadow = true; body.add(base);
        const rails = [[2.42,.055,.15,0,1.72,0],[2.42,.055,.15,0,-1.72,0],[.055,3.42,.15,-1.19,0,0],[.055,3.42,.15,1.19,0,0]];
        rails.forEach(([w,h,d,x,y,z]) => { const rail = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), silver); rail.position.set(x,y,z); rail.castShadow = true; body.add(rail); });
        const junction = new THREE.Mesh(new THREE.BoxGeometry(.55,.28,.13),new THREE.MeshStandardMaterial({color:0x132536,roughness:.7})); junction.position.set(0,-.7,-.13); body.add(junction);

        // Texture procédurale: 60 cellules et leurs fines pistes métalliques.
        const surface = document.createElement('canvas'); surface.width = 768; surface.height = 1152;
        const paint = surface.getContext('2d');
        paint.fillStyle = '#728b9c'; paint.fillRect(0,0,768,1152);
        for(let row=0;row<10;row++) for(let col=0;col<6;col++) {
          const x=col*128+4, y=row*115.2+4, w=120, h=107.2;
          const gradient=paint.createLinearGradient(x,y,x+w,y+h);
          gradient.addColorStop(0,(row+col)%3===0?'#18375c':'#12304e'); gradient.addColorStop(1,'#061b33');
          paint.fillStyle=gradient; paint.beginPath();
          paint.moveTo(x+10,y);paint.lineTo(x+w-10,y);paint.lineTo(x+w,y+10);paint.lineTo(x+w,y+h-10);paint.lineTo(x+w-10,y+h);paint.lineTo(x+10,y+h);paint.lineTo(x,y+h-10);paint.lineTo(x,y+10);paint.closePath();paint.fill();
          paint.strokeStyle='#42617c';paint.lineWidth=.65;
          for(let line=5;line<h;line+=6){paint.beginPath();paint.moveTo(x+3,y+line);paint.lineTo(x+w-3,y+line);paint.stroke();}
          paint.fillStyle='#8fa9bd'; for(let bus=1;bus<4;bus++)paint.fillRect(x+bus*w/4,y+1,1.7,h-2);
        }
        const texture = new THREE.CanvasTexture(surface); texture.encoding = THREE.sRGBEncoding;
        texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
        const cellMaterial = new THREE.MeshStandardMaterial({ map:texture, metalness:.15, roughness:.56, emissive:0x0b2341, emissiveIntensity:.12 });
        const plate = new THREE.Mesh(new THREE.BoxGeometry(2.27,3.35,.025),cellMaterial); plate.position.z=.07; plate.castShadow=true; cells.add(plate);
        const glassMaterial = new THREE.MeshPhysicalMaterial({color:0x97c5dd,metalness:0,roughness:.3,transparent:true,opacity:.045,depthWrite:false,clearcoat:.25,side:THREE.DoubleSide});
        const pane = new THREE.Mesh(new THREE.BoxGeometry(2.28,3.36,.015),glassMaterial); pane.position.z=.1; glass.add(pane);
        const glassEdge = new THREE.LineSegments(new THREE.EdgesGeometry(pane.geometry), new THREE.LineBasicMaterial({color:0x93c7da,transparent:true,opacity:.35}));glassEdge.position.z=.1;glass.add(glassEdge);
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(20,20), new THREE.ShadowMaterial({opacity:.19}));ground.rotation.x=-Math.PI/2;ground.position.y=-2.15;ground.receiveShadow=true;scene.add(ground);

        const count=45, positions=new Float32Array(count*3), seeds=[];
        for(let i=0;i<count;i++) {
          seeds.push({x:((i*1.73)%1)*4-2,y:((i*.61)%1)*4-2,phase:(i*.137)%1});
          positions[i*3]=seeds[i].x;
          positions[i*3+1]=seeds[i].y;
          positions[i*3+2]=.3+seeds[i].phase*2.8;
        }
        const pointsGeometry=new THREE.BufferGeometry();pointsGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
        const dotCanvas=document.createElement('canvas');dotCanvas.width=32;dotCanvas.height=32;
        const ctx=dotCanvas.getContext('2d'),gradient=ctx.createRadialGradient(16,16,0,16,16,16);
        gradient.addColorStop(0,'rgba(255,219,126,1)');gradient.addColorStop(.3,'rgba(255,190,55,.8)');gradient.addColorStop(1,'rgba(255,190,55,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
        const pointMaterial=new THREE.PointsMaterial({size:.065,map:new THREE.CanvasTexture(dotCanvas),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8});
        const photons=new THREE.Points(pointsGeometry,pointMaterial);scene.add(photons);

        let frame=0, previous=0, elapsed=0, visible=true, lost=false;
        const pointer={x:0,y:0}; let scrollAmount=0;
        function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=w/h<.85?9.7:8.4;camera.updateProjectionMatrix();update();}
        function staticRender(){
          cells.position.z=model.exploded ? .32 : 0;glass.position.z=model.exploded ? .8 : 0;
          key.intensity=.65+model.light*1.1;pointMaterial.opacity=model.light*.85;
          pointsGeometry.setDrawRange(0,Math.floor(count*model.light));
          renderer.render(scene,camera);
        }
        function tick(now){
          frame=0;if(lost||!visible||document.hidden)return;
          const delta=previous?Math.min((now-previous)/1000,.05):1/60;previous=now;elapsed+=delta;
          const blend=1-Math.exp(-5*delta);
          pivot.rotation.y+=(-.46+pointer.x*.32+scrollAmount*.18-pivot.rotation.y)*blend;
          pivot.rotation.x+=(-.25+pointer.y*.14+scrollAmount*.12-pivot.rotation.x)*blend;
          pivot.rotation.z+=(-.18+pointer.x*.05-pivot.rotation.z)*blend;
          pivot.position.y=.48+Math.sin(elapsed*.65)*.065;
          cells.position.z+=((model.exploded ? .32 : 0)-cells.position.z)*blend;
          glass.position.z+=((model.exploded ? .8 : 0)-glass.position.z)*blend;
          key.intensity=.65+model.light*1.1;
          pointMaterial.opacity=model.light*.85;
          pointsGeometry.setDrawRange(0,Math.floor(count*model.light));
          for(let i=0;i<count;i++){const seed=seeds[i],progress=(seed.phase+elapsed*.18)%1;positions[i*3]=seed.x+(1-progress)*1.7;positions[i*3+1]=seed.y+(1-progress)*1.5;positions[i*3+2]=.3+(1-progress)*2.8;}
          pointsGeometry.attributes.position.needsUpdate=true;
          renderer.render(scene,camera);
          if(!model.reduced&&!model.paused)frame=requestAnimationFrame(tick);
        }
        function update(){
          if(frame){cancelAnimationFrame(frame);frame=0;}
          previous=0;if(lost||!visible||document.hidden)return;
          if(model.reduced||model.paused){staticRender();return;}
          frame=requestAnimationFrame(tick);
        }
        container.addEventListener('pointermove',event=>{if(model.reduced||model.paused)return;const box=container.getBoundingClientRect();pointer.x=(event.clientX-box.left)/box.width*2-1;pointer.y=(event.clientY-box.top)/box.height*2-1;},{passive:true});
        container.addEventListener('pointerleave',()=>{pointer.x=0;pointer.y=0;});
        window.addEventListener('scroll',()=>{if(!model.reduced)scrollAmount=Math.min(scrollY/innerHeight,1);},{passive:true});
        document.addEventListener('visibilitychange',update);
        if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;update();},{threshold:0}).observe(container);
        if('ResizeObserver'in window)new ResizeObserver(resize).observe(container);else window.addEventListener('resize',resize);
        canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;cancelAnimationFrame(frame);showFallback();});
        canvas.addEventListener('webglcontextrestored',()=>{lost=false;canvas.hidden=false;container.classList.add('has-webgl');layersButton.disabled=false;setMotionLabel();resize();});
        // Reduce resolution on persistently slow devices instead of adding work.
        let slowFrames=0,measureStart=0,measureCount=0;
        const measure=setInterval(()=>{if(!visible||model.paused||model.reduced||document.hidden)return;const now=performance.now();if(measureStart&&measureCount<30)slowFrames++;if(slowFrames>=2){renderer.setPixelRatio(1);resize();clearInterval(measure);}measureStart=now;measureCount=0;},1000);
        const originalRender=renderer.render.bind(renderer);renderer.render=(...args)=>{measureCount++;originalRender(...args);};
        resize();container.classList.add('has-webgl');update();
        return { update };
      }
    })();

/* Carrusel: pausa persistente y respeto del movimiento reducido. */
(() => {
  const root = document.getElementById('photoCarousel');
  if (!root) return;
  const slides = [...root.querySelectorAll('.photo-slide')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = document.getElementById('photoPause');
  const labels = ['Energía sobre nuestros techos','Cada celda forma parte del cambio','La energía solar también se vive en casa'];
  let index = 0, manualPause = motion.matches, hover = false, focused = false, visible = true, timer;
  function schedule() {
    clearTimeout(timer);
    if (!manualPause && !motion.matches && !hover && !focused && visible && !document.hidden) timer = setTimeout(() => { show(index + 1); schedule(); }, 8500);
    pause.textContent = manualPause || motion.matches ? 'Reanudar imágenes' : 'Pausar imágenes';
    pause.setAttribute('aria-pressed', String(manualPause || motion.matches));
    pause.disabled = motion.matches;
    if (motion.matches) pause.textContent = 'Imágenes en pausa';
  }
  function show(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide,i) => { slide.classList.toggle('is-active', i === index); slide.setAttribute('aria-hidden',String(i !== index)); });
    document.getElementById('photoCaption').textContent = labels[index];
    document.getElementById('photoCount').textContent = `Imagen ${index + 1} de ${slides.length}`;
  }
  document.getElementById('photoPrevious').addEventListener('click', () => { show(index - 1); schedule(); });
  document.getElementById('photoNext').addEventListener('click', () => { show(index + 1); schedule(); });
  pause.addEventListener('click', () => { manualPause = !manualPause; schedule(); });
  const area = root.parentElement;
  area.addEventListener('pointerenter', () => { hover = true; schedule(); });
  area.addEventListener('pointerleave', () => { hover = false; schedule(); });
  area.addEventListener('focusin', () => { focused = true; schedule(); });
  area.addEventListener('focusout', event => { if (!area.contains(event.relatedTarget)) { focused = false; schedule(); } });
  document.addEventListener('visibilitychange', schedule); motion.addEventListener('change', schedule);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { visible = entries[0].isIntersecting; schedule(); }).observe(root);
  schedule();
})();
