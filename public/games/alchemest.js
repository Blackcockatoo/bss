      const $ = id => document.getElementById(id);
      const scene = $('scene');
      const ringLayer = $('ring');
      const chordLayer = $('chords');
      const measureLayer = $('measure');

      const state = {
        count: 324,
        rotation: 0,
        nodes: [],
        chords: [],
        mode: 'rotate',
        measureStart: null,
      };

      function log(msg, cls='info') {
        const line = document.createElement('div');
        line.className = `line ${cls}`;
        line.textContent = msg;
        $('console').appendChild(line);
        $('console').scrollTop = $('console').scrollHeight;
      }

      function polar(r, deg){
        const rad = deg * Math.PI / 180;
        return [r*Math.cos(rad), r*Math.sin(rad)];
      }

      function updateStatus() {
        $('modeChip').textContent = `Mode: ${state.mode}`;
        $('nodesChip').textContent = `Nodes: ${state.count}`;
        $('rotChip').textContent = `Rotation: ${state.rotation.toFixed(1)}°`;
      }

      function drawRing() {
        ringLayer.innerHTML = '';
        const r = 360;
        const base = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        base.setAttribute('r', r);
        base.setAttribute('fill', 'none');
        base.setAttribute('stroke', '#e7c76a');
        base.setAttribute('stroke-width', '1.2');
        ringLayer.appendChild(base);

        state.nodes = [];
        for (let i=0;i<state.count;i++) {
          const angle = i / state.count * 360 - 90;
          const [x,y] = polar(r, angle);
          const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', '2');
          dot.setAttribute('fill', '#e7c76a');
          ringLayer.appendChild(dot);
          state.nodes.push({x,y,angle,index:i});
        }
      }

      function addChord(i,j,color='#f39bbf') {
        const a = state.nodes[i], b = state.nodes[j];
        if (!a || !b) return;
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', a.x); line.setAttribute('y1', a.y);
        line.setAttribute('x2', b.x); line.setAttribute('y2', b.y);
        line.setAttribute('stroke', color);
        line.setAttribute('stroke-opacity', '.9');
        line.setAttribute('stroke-width', '1.8');
        chordLayer.appendChild(line);
        state.chords.push([i,j]);
      }

      function weaveHexagon() {
        chordLayer.innerHTML='';
        state.chords=[];
        const n = state.count;
        const step = Math.round(n/6);
        for (let s=0;s<6;s++) {
          for (let k=0;k<6;k++) {
            addChord((s+k*step)%n, (s+((k+1)%6)*step)%n);
          }
        }
        log('Hexagon weave created.', 'ok');
      }

      function exportSvg() {
        const text = new XMLSerializer().serializeToString(scene.cloneNode(true));
        const blob = new Blob([text], { type:'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'alchemest-practical.svg'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 500);
        log('SVG exported.', 'ok');
      }

      function saveProjectJson() {
        const project = JSON.stringify({
          count: state.count,
          rotation: state.rotation,
          chords: state.chords,
        }, null, 2);
        const blob = new Blob([project], {type:'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'alchemest-project.json'; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 500);
        log('Project JSON saved.', 'ok');
      }

      async function loadProjectJson(file) {
        try {
          const text = await file.text();
          const p = JSON.parse(text);
          state.count = Number(p.count) || 324;
          state.rotation = Number(p.rotation) || 0;
          $('count').value = String(state.count);
          drawRing();
          chordLayer.innerHTML='';
          state.chords=[];
          (p.chords || []).forEach(([i,j]) => addChord(i,j));
          applyRotation();
          log('Project JSON loaded.', 'ok');
          updateStatus();
        } catch {
          log('Invalid JSON project file.', 'err');
        }
      }

      function resetWorkspace() {
        state.rotation = 0;
        state.mode = 'rotate';
        state.measureStart = null;
        state.count = 324;
        $('count').value = '324';
        chordLayer.innerHTML='';
        measureLayer.innerHTML='';
        state.chords=[];
        drawRing();
        applyRotation();
        updateStatus();
        log('Workspace reset.', 'ok');
      }

      function nearestNode(x,y,max=44) {
        let idx = null, dist=max;
        state.nodes.forEach((n,i)=>{
          const d = Math.hypot(n.x-x,n.y-y);
          if (d < dist) { dist=d; idx=i; }
        });
        return idx;
      }

      function svgPoint(e) {
        const rect = scene.getBoundingClientRect();
        return [
          (e.clientX - rect.left) * 1040 / rect.width - 520,
          (e.clientY - rect.top) * 1040 / rect.height - 520,
        ];
      }

      function measure(a,b) {
        measureLayer.innerHTML='';
        const n1=state.nodes[a], n2=state.nodes[b];
        if (!n1 || !n2) return;
        const line = document.createElementNS('http://www.w3.org/2000/svg','line');
        line.setAttribute('x1',n1.x); line.setAttribute('y1',n1.y);
        line.setAttribute('x2',n2.x); line.setAttribute('y2',n2.y);
        line.setAttribute('stroke','#00e8d1'); line.setAttribute('stroke-dasharray','5,5'); line.setAttribute('stroke-width','2');
        measureLayer.appendChild(line);
        const steps = Math.abs(b-a);
        const deg = steps/state.count*360;
        log(`Measure ${a}→${b}: ${deg.toFixed(1)}° (${steps} steps).`, 'info');
      }

      function applyRotation() {
        ringLayer.style.transform = `rotate(${state.rotation}deg)`;
        chordLayer.style.transform = `rotate(${state.rotation}deg)`;
        measureLayer.style.transform = `rotate(${state.rotation}deg)`;
      }

      let dragging = false, lastA = 0;
      scene.addEventListener('pointerdown', (e)=> {
        const [x,y]=svgPoint(e);
        if (state.mode === 'measure') {
          const idx = nearestNode(x,y);
          if (idx === null) return;
          if (state.measureStart == null) { state.measureStart = idx; log(`Measure start ${idx}`, 'info'); }
          else { measure(state.measureStart, idx); state.measureStart = null; }
          return;
        }
        dragging = true;
        scene.setPointerCapture(e.pointerId);
        const r = scene.getBoundingClientRect();
        lastA = Math.atan2(e.clientY-(r.top+r.height/2), e.clientX-(r.left+r.width/2));
      });

      scene.addEventListener('pointermove', (e)=> {
        if (!dragging || state.mode !== 'rotate') return;
        const r = scene.getBoundingClientRect();
        const a = Math.atan2(e.clientY-(r.top+r.height/2), e.clientX-(r.left+r.width/2));
        state.rotation += (a - lastA) * 180 / Math.PI;
        lastA = a;
        applyRotation();
        updateStatus();
      });

      scene.addEventListener('pointerup', (e)=> {
        dragging = false;
        try { scene.releasePointerCapture(e.pointerId); } catch {}
      });

      function cast(cmd) {
        const t = cmd.trim().toUpperCase();
        if (!t) return;
        if (t === 'HELP') $('onboard').classList.add('show');
        else if (t === 'WEAVE HEXAGON') weaveHexagon();
        else if (t.startsWith('ROTATE ')) {
          state.rotation += Number(t.split(' ')[1]) || 0;
          applyRotation();
          updateStatus();
        }
        else if (t === 'RESET') resetWorkspace();
        else log(`Unknown command: ${cmd}`, 'err');
      }

      $('count').addEventListener('change', (e)=> { state.count = Number(e.target.value); drawRing(); updateStatus(); });
      $('weaveHex').addEventListener('click', weaveHexagon);
      $('clearChords').addEventListener('click', ()=> { chordLayer.innerHTML=''; state.chords=[]; log('Chords cleared.'); });
      $('measureMode').addEventListener('click', ()=> { state.mode = state.mode === 'measure' ? 'rotate' : 'measure'; updateStatus(); });
      $('reset').addEventListener('click', resetWorkspace);
      $('saveSvg').addEventListener('click', exportSvg);
      $('saveJson').addEventListener('click', saveProjectJson);
      $('loadJson').addEventListener('change', (e)=> {
        const file = e.target.files?.[0];
        if (file) loadProjectJson(file);
      });
      $('run').addEventListener('click', ()=> cast($('cmd').value));
      $('cmd').addEventListener('keydown', (e)=> { if (e.key === 'Enter') { cast($('cmd').value); $('cmd').value=''; } });
      $('help').addEventListener('click', ()=> $('onboard').classList.add('show'));
      $('start').addEventListener('click', ()=> $('onboard').classList.remove('show'));

      window.addEventListener('keydown', (e)=> {
        if (e.key.toLowerCase() === 'h') $('onboard').classList.add('show');
        if (e.key.toLowerCase() === 'm') { state.mode = state.mode === 'measure' ? 'rotate' : 'measure'; updateStatus(); }
      });

      drawRing();
      updateStatus();
      log('ALCHEMEST practical studio ready.', 'ok');
    