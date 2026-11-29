    // ========================================
    // MOSS60 UNIFIED CRYPTOGRAPHIC SUITE
    // ========================================

    // ===== CONSTANTS =====
    const PHI = (1 + Math.sqrt(5)) / 2;
    const R = "113031491493585389543778774590997079619617525721567332336510".split('').map(Number);
    const K = "011235831459437077415617853819099875279651673033695493257291".split('').map(Number);
    const B = "012776329785893036118967145479098334781325217074992143965631".split('').map(Number);
    const primes = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
    const lucas = [2, 1, 3, 4, 7, 11, 18, 29, 47, 76, 123, 199];

    // ===== STATE =====
    let currentMode = 'glyph';
    let currentHash = '';
    let animationFrame = null;
    let animationTime = 0;
    let isAnimating = true;

    // Glyph state
    let lineWeight = 2;
    let primeGlow = 15;
    let colorScheme = 'spectral';

    // Consciousness state
    let consciousnessMode = 'neutral';
    let sacredGeometry = 'none';
    let activeChakras = new Set();
    let coherenceLevel = 0.5;

    // 3D state
    let projection3D = 'flat';
    let rotationX = 0;
    let rotationY = 0;
    let phase4D = 0;
    let realityMode = 'normal';

    // Serpent state
    let aliceHandshake = null;
    let bobHandshake = null;
    let serpentConnected = false;

    // Ratchet state
    let aliceRatchet = null;
    let bobRatchet = null;

    // ===== CRYPTOGRAPHIC PRIMITIVES =====
    function moss60Hash(input) {
      let x = 0;
      for (let i = 0; i < input.length; i++) {
        const c = input.charCodeAt(i);
        const j = i % 60;
        x ^= c;
        x = ((x << 5) | (x >>> 27)) + R[j];
        x ^= K[j] << 3;
        x = ((x << 7) | (x >>> 25)) + B[j];
        x = (x * 31) & 0x7FFFFFFF;
      }
      return x.toString(16).padStart(8, '0');
    }

    function extendedHash(input, iterations = 8) {
      let result = '';
      for (let i = 0; i < iterations; i++) {
        result += moss60Hash(input + i);
      }
      return result;
    }

    function generateKeyPair(seed) {
      const privateSpiral = [];
      const hash = extendedHash(seed, 8);
      
      for (let i = 0; i < 60; i++) {
        const hexPair = hash.substr((i * 2) % hash.length, 2);
        privateSpiral.push(parseInt(hexPair, 16) % 60);
      }
      
      const publicHash = extendedHash(privateSpiral.join(','), 8);
      
      return {
        private: privateSpiral,
        public: publicHash
      };
    }

    function computeSharedSecret(myPrivate, theirPublic) {
      const combined = myPrivate.map((val, i) => {
        const theirVal = parseInt(theirPublic.substr((i * 2) % theirPublic.length, 2), 16);
        if (primes.has(i)) {
          return Math.floor((val * PHI + theirVal) % 60);
        }
        return (val + theirVal) % 60;
      });
      return combined;
    }

    // ===== HANDSHAKE CLASS =====
    class Moss60Handshake {
      constructor(identity) {
        this.identity = identity;
        const keys = generateKeyPair(identity + Date.now());
        this.privateSpiral = keys.private;
        this.publicHash = keys.public;
        this.sharedSecret = null;
        this.encryptionKey = null;
        this.decryptionKey = null;
        this.messageCount = 0;
      }

      computeSharedSecret(theirPublic) {
        this.sharedSecret = computeSharedSecret(this.privateSpiral, theirPublic);
        this.deriveKeys();
      }

      deriveKeys() {
        const keyMaterial = extendedHash(this.sharedSecret.join(','), 16);
        this.encryptionKey = keyMaterial.substring(0, 32).split('').map(c => c.charCodeAt(0));
        this.decryptionKey = keyMaterial.substring(32, 64).split('').map(c => c.charCodeAt(0));
      }

      encrypt(plaintext) {
        const bytes = new TextEncoder().encode(plaintext);
        const evolved = this.evolveKey(Array.from(bytes), this.messageCount);
        const encrypted = evolved.map((byte, i) => byte ^ this.encryptionKey[i % this.encryptionKey.length]);
        this.messageCount++;
        return btoa(String.fromCharCode(...encrypted));
      }

      decrypt(ciphertext) {
        const encrypted = atob(ciphertext).split('').map(c => c.charCodeAt(0));
        const decrypted = encrypted.map((byte, i) => byte ^ this.decryptionKey[i % this.decryptionKey.length]);
        const devolved = this.devolveKey(decrypted, this.messageCount);
        this.messageCount++;
        return new TextDecoder().decode(new Uint8Array(devolved));
      }

      evolveKey(data, count) {
        const lucasValue = lucas[count % lucas.length];
        return data.map((byte, i) => (byte + lucasValue + i) % 256);
      }

      devolveKey(data, count) {
        const lucasValue = lucas[count % lucas.length];
        return data.map((byte, i) => (byte - lucasValue - i + 256) % 256);
      }
    }

    // ===== DOUBLE RATCHET CLASS =====
    class Moss60DoubleRatchet {
      constructor(identity) {
        this.identity = identity;
        this.rootKey = null;
        this.chainKeySend = null;
        this.chainKeyReceive = null;
        this.dhPrivate = null;
        this.dhPublic = null;
        this.dhRemotePublic = null;
        this.messagesSent = 0;
        this.messagesReceived = 0;
        this.ratchetCount = 0;
        this.otherParty = null;
      }

      async initialize() {
        const keys = generateKeyPair(this.identity + Date.now() + Math.random());
        this.dhPrivate = keys.private;
        this.dhPublic = keys.public;
      }

      async performHandshake(other) {
        this.otherParty = other;
        other.otherParty = this;
        
        this.dhRemotePublic = other.dhPublic;
        other.dhRemotePublic = this.dhPublic;
        
        const sharedSecret = computeSharedSecret(this.dhPrivate, this.dhRemotePublic);
        const secretHash = extendedHash(sharedSecret.join(','), 16);
        
        this.rootKey = secretHash.substring(0, 16);
        this.chainKeySend = secretHash.substring(16, 32);
        this.chainKeyReceive = secretHash.substring(32, 48);
        
        other.rootKey = secretHash.substring(0, 16);
        other.chainKeyReceive = secretHash.substring(16, 32);
        other.chainKeySend = secretHash.substring(32, 48);
      }

      async performRootRatchet() {
        const keys = generateKeyPair(this.identity + Date.now() + Math.random());
        this.dhPrivate = keys.private;
        this.dhPublic = keys.public;
        
        const sharedSecret = computeSharedSecret(this.dhPrivate, this.dhRemotePublic);
        const newKeys = extendedHash(this.rootKey + sharedSecret.join(','), 8);
        
        this.rootKey = newKeys.substring(0, 16);
        this.chainKeySend = newKeys.substring(16, 32);
        this.messagesSent = 0;
        this.ratchetCount++;
        
        return this.dhPublic;
      }

      symmetricRatchet(chainKey) {
        const messageKey = moss60Hash(chainKey + 'message');
        const newChainKey = moss60Hash(chainKey + 'chain');
        return { messageKey, newChainKey };
      }

      async sendMessage(message) {
        let newDHPublic = null;
        if (this.messagesSent % 3 === 0) {
          newDHPublic = await this.performRootRatchet();
        }
        
        const { messageKey, newChainKey } = this.symmetricRatchet(this.chainKeySend);
        this.chainKeySend = newChainKey;
        
        // Simple XOR encryption
        const encrypted = this.xorEncrypt(message, messageKey);
        
        const packet = {
          from: this.identity,
          dhPublic: newDHPublic,
          messageNumber: this.messagesSent,
          ciphertext: encrypted
        };
        
        this.messagesSent++;
        
        if (this.otherParty) {
          this.otherParty.receiveMessage(packet);
        }
        
        return packet;
      }

      receiveMessage(packet) {
        if (packet.dhPublic) {
          this.dhRemotePublic = packet.dhPublic;
          const sharedSecret = computeSharedSecret(this.dhPrivate, this.dhRemotePublic);
          const newKeys = extendedHash(this.rootKey + sharedSecret.join(','), 8);
          this.rootKey = newKeys.substring(0, 16);
          this.chainKeyReceive = newKeys.substring(16, 32);
          this.messagesReceived = 0;
        }
        
        const { messageKey, newChainKey } = this.symmetricRatchet(this.chainKeyReceive);
        this.chainKeyReceive = newChainKey;
        
        const decrypted = this.xorDecrypt(packet.ciphertext, messageKey);
        this.messagesReceived++;
        
        return decrypted;
      }

      xorEncrypt(text, key) {
        const keyHash = extendedHash(key, 16);
        let result = '';
        for (let i = 0; i < text.length; i++) {
          const keyByte = parseInt(keyHash.substr((i * 2) % keyHash.length, 2), 16);
          result += String.fromCharCode(text.charCodeAt(i) ^ keyByte);
        }
        return btoa(result);
      }

      xorDecrypt(ciphertext, key) {
        const keyHash = extendedHash(key, 16);
        const decoded = atob(ciphertext);
        let result = '';
        for (let i = 0; i < decoded.length; i++) {
          const keyByte = parseInt(keyHash.substr((i * 2) % keyHash.length, 2), 16);
          result += String.fromCharCode(decoded.charCodeAt(i) ^ keyByte);
        }
        return result;
      }
    }

    // ===== RENDERING =====
    function render() {
      const canvas = document.getElementById('main-canvas');
      const ctx = canvas.getContext('2d');
      const overlay = document.getElementById('overlay-canvas');
      const overlayCtx = overlay.getContext('2d');
      
      const cx = 350, cy = 350;
      const baseR = 280;
      
      // Clear with trail effect based on mode
      if (currentMode === 'consciousness') {
        ctx.fillStyle = 'rgba(10, 10, 26, 0.15)';
      } else {
        ctx.fillStyle = 'rgba(10, 10, 26, 0.3)';
      }
      ctx.fillRect(0, 0, 700, 700);
      
      overlayCtx.clearRect(0, 0, 700, 700);
      
      // Generate points
      let points = generatePoints(cx, cy, baseR);
      
      // Apply 3D projection if needed
      if (projection3D !== 'flat') {
        points = applyProjection(points, cx, cy);
      }
      
      // Apply reality mode effects
      if (realityMode === 'quantum') {
        drawQuantumSuperposition(ctx, points, cx, cy);
      } else if (realityMode === 'fractal') {
        drawFractal(ctx, points, cx, cy);
      } else if (realityMode === 'holographic') {
        drawHolographic(ctx, points, cx, cy);
      }
      
      // Draw main spiral
      drawSpiral(ctx, points);
      
      // Draw sacred geometry overlay
      if (sacredGeometry !== 'none') {
        drawSacredGeometry(overlayCtx, cx, cy, sacredGeometry);
      }
      
      // Draw chakra points
      if (activeChakras.size > 0) {
        drawChakras(ctx, points);
      }
      
      // Draw holographic watermark
      if (document.getElementById('holographicWatermark')?.checked) {
        drawHolographicWatermark(ctx, cx, cy);
      }
      
      // Draw center hash
      ctx.save();
      ctx.shadowBlur = 20;
      ctx.shadowColor = 'rgba(255, 215, 0, 0.8)';
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 18px Orbitron';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(currentHash.toUpperCase().substring(0, 8), cx, cy);
      ctx.restore();
      
      // Update consciousness level
      if (currentMode === 'consciousness') {
        coherenceLevel = Math.sin(animationTime * 0.001) * 0.3 + 0.5;
        document.getElementById('coherenceMeter').style.width = (coherenceLevel * 100) + '%';
      }
      
      animationTime += 16;
      
      if (isAnimating) {
        animationFrame = requestAnimationFrame(render);
      }
    }

    function generatePoints(cx, cy, baseR) {
      const points = [];
      
      for (let i = 0; i < 60; i++) {
        const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const digitVal = R[i] + K[i] + B[i];
        let rMod = 0.95 + 0.1 * (digitVal / 27);
        
        // Consciousness mode distortion
        if (currentMode === 'consciousness') {
          const consciousnessDistortion = Math.sin(animationTime * 0.001 + i * 0.2) * 15 * coherenceLevel;
          rMod += consciousnessDistortion / baseR;
        }
        
        const r = baseR * rMod;
        
        points.push({
          x: cx + r * Math.cos(angle),
          y: cy + r * Math.sin(angle),
          radius: r,
          angle: angle,
          isPrime: primes.has(i),
          index: i
        });
      }
      
      return points;
    }

    function applyProjection(points, cx, cy) {
      const radX = rotationX * Math.PI / 180;
      const radY = rotationY * Math.PI / 180;
      
      return points.map(p => {
        let x = p.x - cx;
        let y = p.y - cy;
        let z = 0;
        
        switch (projection3D) {
          case 'sphere':
            const phi = p.angle;
            const theta = (p.radius / 280) * Math.PI / 2;
            x = 200 * Math.sin(theta) * Math.cos(phi + animationTime * 0.001);
            y = 200 * Math.sin(theta) * Math.sin(phi + animationTime * 0.001);
            z = 200 * Math.cos(theta);
            break;
            
          case 'torus':
            const R_torus = 150;
            const r_torus = 80;
            const u = p.angle + animationTime * 0.001;
            const v = (p.index / 60) * Math.PI * 2;
            x = (R_torus + r_torus * Math.cos(v)) * Math.cos(u);
            y = (R_torus + r_torus * Math.cos(v)) * Math.sin(u);
            z = r_torus * Math.sin(v);
            break;
            
          case 'hyperbolic':
            const hr = p.radius * 0.8;
            const scale = 1 / (1 + (hr / 300) * (hr / 300));
            x = x * scale;
            y = y * scale;
            break;
            
          case 'klein':
            const ku = p.angle + animationTime * 0.001;
            const kv = (p.index / 60) * Math.PI * 2;
            if (kv < Math.PI) {
              x = 120 * (1 + Math.cos(kv)) * Math.cos(ku);
              y = 120 * (1 + Math.cos(kv)) * Math.sin(ku);
            } else {
              x = 120 * Math.cos(ku) - 40 * Math.cos(kv - Math.PI);
              y = 120 * Math.sin(ku);
            }
            z = 60 * Math.sin(kv);
            break;
            
          case 'mobius':
            const mu = p.angle + animationTime * 0.001;
            const mv = ((p.index / 60) - 0.5) * 100;
            x = (150 + mv * Math.cos(mu / 2)) * Math.cos(mu);
            y = (150 + mv * Math.cos(mu / 2)) * Math.sin(mu);
            z = mv * Math.sin(mu / 2);
            break;
        }
        
        // Apply 3D rotation
        const cosX = Math.cos(radX), sinX = Math.sin(radX);
        const cosY = Math.cos(radY), sinY = Math.sin(radY);
        
        const y1 = y * cosX - z * sinX;
        const z1 = y * sinX + z * cosX;
        const x1 = x * cosY + z1 * sinY;
        const z2 = -x * sinY + z1 * cosY;
        
        // Perspective projection
        const perspective = 500 / (500 + z2);
        
        return {
          ...p,
          x: cx + x1 * perspective,
          y: cy + y1 * perspective,
          z: z2,
          scale: perspective
        };
      });
    }

    function drawSpiral(ctx, points) {
      // Generate triangular spiral path
      const path = [];
      let pos = 1;
      path.push(pos);
      for (let i = 1; i <= 60; i++) {
        pos = (pos + i) % 60;
        path.push(pos);
      }
      
      // Draw connections
      for (let i = 0; i < path.length - 1; i++) {
        const p1 = points[path[i]];
        const p2 = points[path[i + 1]];
        
        if (!p1 || !p2) continue;
        
        const color = getColor(i, p1.isPrime || p2.isPrime);
        const weight = lineWeight + (p1.isPrime || p2.isPrime ? 1.5 : 0);
        const scale = (p1.scale || 1) * (p2.scale || 1);
        
        ctx.strokeStyle = color;
        ctx.lineWidth = weight * Math.sqrt(scale);
        ctx.globalAlpha = 0.7 * scale;
        
        if (p1.isPrime || p2.isPrime) {
          ctx.shadowBlur = primeGlow;
          ctx.shadowColor = color;
        } else {
          ctx.shadowBlur = 3;
          ctx.shadowColor = color;
        }
        
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      
      // Draw vertices
      points.forEach(p => {
        const scale = p.scale || 1;
        ctx.fillStyle = p.isPrime ? '#ffd700' : '#88d8ff';
        ctx.globalAlpha = scale;
        ctx.shadowBlur = p.isPrime ? primeGlow : 5;
        ctx.shadowColor = ctx.fillStyle;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (p.isPrime ? 5 : 3) * scale, 0, Math.PI * 2);
        ctx.fill();
      });
      
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }

    function getColor(index, isPrime) {
      switch (colorScheme) {
        case 'golden':
          return isPrime ? '#ffd700' : 'rgba(255, 215, 0, 0.6)';
          
        case 'cyberpunk':
          return isPrime ? '#ff00ff' : `hsl(${280 + index * 2}, 100%, 50%)`;
          
        case 'consciousness':
          switch (consciousnessMode) {
            case 'meditation':
              return `hsl(${240 + index * 2}, 70%, 60%)`;
            case 'healing':
              return `hsl(${120 + index * 3}, 80%, 55%)`;
            case 'creativity':
              return `hsl(${(index * 15) % 360}, 90%, 60%)`;
            case 'focus':
              return `hsl(${45 + index}, 90%, 55%)`;
            default:
              return `hsl(${(index * 6) % 360}, 70%, 50%)`;
          }
          
        case 'fire':
          return `hsl(${15 + index * 0.8}, 100%, ${50 + (isPrime ? 15 : 0)}%)`;
          
        case 'ocean':
          return `hsl(${200 + index * 1.5}, 80%, ${45 + (isPrime ? 20 : 0)}%)`;
          
        default: // spectral
          return `hsl(${(index * 6) % 360}, 80%, ${55 + (isPrime ? 10 : 0)}%)`;
      }
    }

    function drawQuantumSuperposition(ctx, points, cx, cy) {
      ctx.globalAlpha = 0.25;
      for (let q = 0; q < 3; q++) {
        const offset = q * Math.PI * 2 / 3;
        const shiftedPoints = points.map(p => ({
          ...p,
          x: p.x + Math.sin(animationTime * 0.001 + offset) * 25,
          y: p.y + Math.cos(animationTime * 0.001 + offset) * 25
        }));
        drawSpiral(ctx, shiftedPoints);
      }
      ctx.globalAlpha = 1;
    }

    function drawFractal(ctx, points, cx, cy) {
      const depth = parseInt(document.getElementById('fractalDepth')?.value || 3);
      drawFractalLayer(ctx, points, depth, 1, cx, cy);
    }

    function drawFractalLayer(ctx, points, depth, scale, cx, cy) {
      if (depth <= 0 || scale < 0.1) return;
      
      ctx.save();
      ctx.globalAlpha = scale * 0.7;
      drawSpiral(ctx, points);
      ctx.restore();
      
      // Recurse at prime positions
      points.filter(p => p.isPrime).slice(0, 5).forEach(p => {
        const newScale = scale * 0.4;
        const offset = { x: (p.x - cx) * 0.3, y: (p.y - cy) * 0.3 };
        const newPoints = points.map(pt => ({
          ...pt,
          x: cx + offset.x + (pt.x - cx) * newScale,
          y: cy + offset.y + (pt.y - cy) * newScale,
          scale: (pt.scale || 1) * newScale
        }));
        drawFractalLayer(ctx, newPoints, depth - 1, newScale, cx + offset.x, cy + offset.y);
      });
    }

    function drawHolographic(ctx, points, cx, cy) {
      // Multiple phase-shifted copies
      for (let i = 0; i < 5; i++) {
        ctx.globalAlpha = 0.15;
        const phase = i * Math.PI / 5 + animationTime * 0.0005;
        const shiftedPoints = points.map(p => ({
          ...p,
          x: cx + (p.x - cx) * (1 + Math.sin(phase) * 0.1),
          y: cy + (p.y - cy) * (1 + Math.cos(phase) * 0.1)
        }));
        drawSpiral(ctx, shiftedPoints);
      }
      ctx.globalAlpha = 1;
    }

    function drawSacredGeometry(ctx, cx, cy, type) {
      ctx.strokeStyle = 'rgba(136, 216, 255, 0.3)';
      ctx.lineWidth = 1;
      
      const rotation = animationTime * 0.0002;
      
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.translate(-cx, -cy);
      
      switch (type) {
        case 'flower':
          drawFlowerOfLife(ctx, cx, cy);
          break;
        case 'metatron':
          drawMetatronsCube(ctx, cx, cy);
          break;
        case 'sri-yantra':
          drawSriYantra(ctx, cx, cy);
          break;
        case 'torus':
          drawTorusField(ctx, cx, cy);
          break;
        case 'vesica':
          drawVesicaPiscis(ctx, cx, cy);
          break;
      }
      
      ctx.restore();
    }

    function drawFlowerOfLife(ctx, cx, cy) {
      const radius = 60;
      
      // Central circle
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      
      // 6 surrounding circles
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        ctx.beginPath();
        ctx.arc(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      
      // Outer ring
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3 + Math.PI / 6;
        ctx.beginPath();
        ctx.arc(cx + radius * 1.73 * Math.cos(angle), cy + radius * 1.73 * Math.sin(angle), radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function drawMetatronsCube(ctx, cx, cy) {
      const radius = 150;
      const points = [];
      
      // 13 points
      points.push({ x: cx, y: cy });
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3 - Math.PI / 2;
        points.push({ x: cx + radius * 0.5 * Math.cos(angle), y: cy + radius * 0.5 * Math.sin(angle) });
        points.push({ x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) });
      }
      
      // Connect all points
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          ctx.beginPath();
          ctx.moveTo(points[i].x, points[i].y);
          ctx.lineTo(points[j].x, points[j].y);
          ctx.stroke();
        }
      }
    }

    function drawSriYantra(ctx, cx, cy) {
      const triangles = [
        { size: 180, up: true },
        { size: 150, up: false },
        { size: 120, up: true },
        { size: 100, up: false },
        { size: 80, up: true },
        { size: 60, up: false },
        { size: 45, up: true },
        { size: 30, up: false },
        { size: 15, up: true }
      ];
      
      triangles.forEach(t => {
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const angle = (t.up ? -Math.PI / 2 : Math.PI / 2) + i * Math.PI * 2 / 3;
          const x = cx + t.size * Math.cos(angle);
          const y = cy + t.size * Math.sin(angle);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      });
    }

    function drawTorusField(ctx, cx, cy) {
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 150, 80, angle, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function drawVesicaPiscis(ctx, cx, cy) {
      const radius = 120;
      ctx.beginPath();
      ctx.arc(cx - radius / 2, cy, radius, -Math.PI / 3, Math.PI / 3);
      ctx.arc(cx + radius / 2, cy, radius, Math.PI * 2 / 3, Math.PI * 4 / 3);
      ctx.stroke();
    }

    function drawChakras(ctx, points) {
      const chakraMap = {
        'root': { index: 1, color: '#ff0000' },
        'sacral': { index: 9, color: '#ff7f00' },
        'solar': { index: 17, color: '#ffff00' },
        'heart': { index: 25, color: '#00ff00' },
        'throat': { index: 33, color: '#0000ff' },
        'third-eye': { index: 41, color: '#4b0082' },
        'crown': { index: 49, color: '#9400d3' }
      };
      
      activeChakras.forEach(chakraName => {
        const chakra = chakraMap[chakraName];
        if (!chakra) return;
        
        const p = points[chakra.index];
        if (!p) return;
        
        const pulse = Math.sin(animationTime * 0.003 + chakra.index) * 4;
        
        ctx.fillStyle = chakra.color;
        ctx.shadowBlur = 25;
        ctx.shadowColor = chakra.color;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10 + pulse, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      });
    }

    function drawHolographicWatermark(ctx, cx, cy) {
      const time = animationTime * 0.001;
      ctx.save();
      
      ctx.globalAlpha = 0.1;
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 0.5;
      
      // Rotating concentric patterns
      for (let i = 0; i < 5; i++) {
        const r = 50 + i * 60;
        const rot = time * (i % 2 === 0 ? 1 : -1) * 0.5;
        
        ctx.beginPath();
        for (let j = 0; j < 60; j++) {
          const angle = (j / 60) * Math.PI * 2 + rot;
          const mod = 1 + Math.sin(j * 6 + time * 2) * 0.1;
          const x = cx + r * mod * Math.cos(angle);
          const y = cy + r * mod * Math.sin(angle);
          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
      
      ctx.restore();
    }

    // ===== UI FUNCTIONS =====
    function switchMode(mode) {
      currentMode = mode;
      
      // Update nav buttons
      document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
      document.querySelector(`.nav-btn[data-mode="${mode}"]`).classList.add('active');
      
      // Update panels
      document.querySelectorAll('.mode-panel').forEach(panel => panel.classList.remove('active'));
      document.getElementById(mode + '-panel').classList.add('active');
      
      // Mode-specific setup
      if (mode === 'consciousness') {
        colorScheme = 'consciousness';
      } else if (mode === 'glyph') {
        colorScheme = document.getElementById('colorScheme').value;
      }
    }

    function generateGlyph() {
      const msg = document.getElementById('msg').value;
      const hidden = document.getElementById('hidden-msg').value;
      const deterministic = document.getElementById('deterministic').checked;
      
      const seed = deterministic ? msg : msg + Date.now();
      currentHash = hidden ? extendedHash(seed + hidden) : extendedHash(seed);
      
      document.getElementById('hash-display').textContent = currentHash.toUpperCase().substring(0, 32) + '...';
      
      if (!animationFrame) {
        render();
      }
    }

    function updateParam(type) {
      switch (type) {
        case 'weight':
          lineWeight = parseInt(document.getElementById('lineWeight').value);
          document.getElementById('weightVal').textContent = lineWeight;
          break;
        case 'glow':
          primeGlow = parseInt(document.getElementById('primeGlow').value);
          document.getElementById('glowVal').textContent = primeGlow;
          break;
      }
    }

    function updateDisplay() {
      colorScheme = document.getElementById('colorScheme').value;
    }

    function updateFrequency() {
      const freq = document.getElementById('baseFreq').value;
      document.getElementById('freqVal').textContent = freq + ' Hz';
    }

    function updateBinaural() {
      const beat = document.getElementById('binauralBeat').value;
      document.getElementById('beatVal').textContent = beat + ' Hz';
    }

    function updateConsciousnessMode() {
      consciousnessMode = document.getElementById('consciousnessMode').value;
    }

    function updateSacredGeometry() {
      sacredGeometry = document.getElementById('sacredGeometry').value;
    }

    function toggleChakra(el, name) {
      if (activeChakras.has(name)) {
        activeChakras.delete(name);
        el.classList.remove('active');
      } else {
        activeChakras.add(name);
        el.classList.add('active');
      }
    }

    function toggleAllChakras() {
      const all = ['root', 'sacral', 'solar', 'heart', 'throat', 'third-eye', 'crown'];
      const allActive = all.every(c => activeChakras.has(c));
      
      document.querySelectorAll('.chakra-item').forEach((el, i) => {
        if (i < 7) {
          if (allActive) {
            activeChakras.delete(all[i]);
            el.classList.remove('active');
          } else {
            activeChakras.add(all[i]);
            el.classList.add('active');
          }
        }
      });
    }

    function updateProjection() {
      projection3D = document.getElementById('projection').value;
    }

    function update3DRotation() {
      rotationX = parseInt(document.getElementById('rotX').value);
      rotationY = parseInt(document.getElementById('rotY').value);
      document.getElementById('rotXVal').textContent = rotationX + '°';
      document.getElementById('rotYVal').textContent = rotationY + '°';
    }

    function update4DPhase() {
      phase4D = parseFloat(document.getElementById('phase4D').value);
      document.getElementById('phase4DVal').textContent = phase4D.toFixed(2);
    }

    function updateRealityMode() {
      realityMode = document.getElementById('realityMode').value;
      document.getElementById('fractal-depth-group').style.display = 
        realityMode === 'fractal' ? 'block' : 'none';
    }

    function updateFractalDepth() {
      document.getElementById('fractalVal').textContent = document.getElementById('fractalDepth').value;
    }

    // ===== SERPENT FUNCTIONS =====
    function generateAliceKeys() {
      const identity = document.getElementById('alice-id').value;
      aliceHandshake = new Moss60Handshake(identity);
      document.getElementById('alice-public').textContent = aliceHandshake.publicHash.substring(0, 24) + '...';
    }

    function generateBobKeys() {
      const identity = document.getElementById('bob-id').value;
      bobHandshake = new Moss60Handshake(identity);
      document.getElementById('bob-public').textContent = bobHandshake.publicHash.substring(0, 24) + '...';
    }

    function performSerpentHandshake() {
      if (!aliceHandshake || !bobHandshake) {
        alert('Generate keys for both parties first!');
        return;
      }
      
      aliceHandshake.computeSharedSecret(bobHandshake.publicHash);
      bobHandshake.computeSharedSecret(aliceHandshake.publicHash);
      
      serpentConnected = true;
      document.getElementById('connection-dot').classList.add('active');
      document.getElementById('connection-status').textContent = 'Secure Channel Active';
    }

    function aliceSend() {
      if (!serpentConnected) {
        alert('Establish connection first!');
        return;
      }
      
      const msg = document.getElementById('alice-message').value;
      if (!msg) return;
      
      const encrypted = aliceHandshake.encrypt(msg);
      const decrypted = bobHandshake.decrypt(encrypted);
      
      addSerpentLog('Alice', msg, encrypted);
      document.getElementById('alice-message').value = '';
    }

    function bobSend() {
      if (!serpentConnected) {
        alert('Establish connection first!');
        return;
      }
      
      const msg = document.getElementById('bob-message').value;
      if (!msg) return;
      
      const encrypted = bobHandshake.encrypt(msg);
      const decrypted = aliceHandshake.decrypt(encrypted);
      
      addSerpentLog('Bob', msg, encrypted);
      document.getElementById('bob-message').value = '';
    }

    function addSerpentLog(sender, plaintext, ciphertext) {
      const log = document.getElementById('serpent-log');
      const entry = document.createElement('div');
      entry.className = 'message-entry ' + (sender === 'Alice' ? 'sent' : 'received');
      entry.innerHTML = `
        <div class="message-header">${sender} — ${new Date().toLocaleTimeString()}</div>
        <div>${plaintext}</div>
        <div style="font-size: 9px; color: var(--text-muted); margin-top: 4px;">
          Encrypted: ${ciphertext.substring(0, 20)}...
        </div>
      `;
      log.insertBefore(entry, log.firstChild);
    }

    // ===== RATCHET FUNCTIONS =====
    async function initRatchetDemo() {
      aliceRatchet = new Moss60DoubleRatchet('Alice');
      bobRatchet = new Moss60DoubleRatchet('Bob');
      
      await aliceRatchet.initialize();
      await bobRatchet.initialize();
      await aliceRatchet.performHandshake(bobRatchet);
      
      updateRatchetDisplay();
      addRatchetLog('System', 'Double Ratchet initialized with forward secrecy');
    }

    async function ratchetSendAlice() {
      if (!aliceRatchet) {
        alert('Initialize demo first!');
        return;
      }
      
      const msg = document.getElementById('ratchet-message').value || 'Test message from Alice';
      await aliceRatchet.sendMessage(msg);
      
      updateRatchetDisplay();
      addRatchetLog('Alice → Bob', msg);
      document.getElementById('ratchet-message').value = '';
    }

    async function ratchetSendBob() {
      if (!bobRatchet) {
        alert('Initialize demo first!');
        return;
      }
      
      const msg = document.getElementById('ratchet-message').value || 'Test message from Bob';
      await bobRatchet.sendMessage(msg);
      
      updateRatchetDisplay();
      addRatchetLog('Bob → Alice', msg);
      document.getElementById('ratchet-message').value = '';
    }

    function simulateCompromise() {
      if (!aliceRatchet) {
        alert('Initialize demo first!');
        return;
      }
      
      addRatchetLog('⚠️ COMPROMISE', 'Current state exposed! Send messages to recover...');
      
      // After 3 messages, keys will be completely refreshed
      setTimeout(() => {
        addRatchetLog('System', 'Continue sending messages to restore security');
      }, 1000);
    }

    function updateRatchetDisplay() {
      if (!aliceRatchet || !bobRatchet) return;
      
      document.getElementById('alice-rk').textContent = 
        aliceRatchet.rootKey ? aliceRatchet.rootKey.substring(0, 8) + '...' : '—';
      document.getElementById('alice-cks').textContent = 
        aliceRatchet.chainKeySend ? aliceRatchet.chainKeySend.substring(0, 8) + '...' : '—';
      document.getElementById('alice-sent').textContent = aliceRatchet.messagesSent;
      
      document.getElementById('bob-rk').textContent = 
        bobRatchet.rootKey ? bobRatchet.rootKey.substring(0, 8) + '...' : '—';
      document.getElementById('bob-ckr').textContent = 
        bobRatchet.chainKeyReceive ? bobRatchet.chainKeyReceive.substring(0, 8) + '...' : '—';
      document.getElementById('bob-recv').textContent = bobRatchet.messagesReceived;
    }

    function addRatchetLog(label, content) {
      const log = document.getElementById('ratchet-log');
      const entry = document.createElement('div');
      entry.className = 'message-entry';
      entry.innerHTML = `
        <div class="message-header">${label}</div>
        <div>${content}</div>
      `;
      log.insertBefore(entry, log.firstChild);
    }

    // ===== UTILITY FUNCTIONS =====
    function toggleAnimation() {
      isAnimating = !isAnimating;
      document.getElementById('anim-btn-text').textContent = isAnimating ? 'PAUSE' : 'PLAY';
      if (isAnimating) render();
    }

    function resetView() {
      rotationX = 0;
      rotationY = 0;
      phase4D = 0;
      projection3D = 'flat';
      
      document.getElementById('rotX').value = 0;
      document.getElementById('rotY').value = 0;
      document.getElementById('phase4D').value = 0;
      document.getElementById('projection').value = 'flat';
      
      update3DRotation();
      update4DPhase();
    }

    function randomize() {
      const randomMsg = 'MOSS60-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      document.getElementById('msg').value = randomMsg;
      generateGlyph();
    }

    function toggleFullscreen() {
      const canvas = document.getElementById('main-canvas');
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        canvas.requestFullscreen();
      }
    }

    function exportPNG() {
      const canvas = document.getElementById('main-canvas');
      const link = document.createElement('a');
      link.download = 'moss60-glyph-' + currentHash.substring(0, 8) + '.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    }

    function exportSVG() {
      // Generate SVG representation
      const cx = 350, cy = 350, baseR = 280;
      const points = generatePoints(cx, cy, baseR);
      
      let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="700" viewBox="0 0 700 700">
        <rect width="700" height="700" fill="#0a0a1a"/>
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>`;
      
      // Generate path
      const path = [];
      let pos = 1;
      path.push(pos);
      for (let i = 1; i <= 60; i++) {
        pos = (pos + i) % 60;
        path.push(pos);
      }
      
      // Draw lines
      for (let i = 0; i < path.length - 1; i++) {
        const p1 = points[path[i]];
        const p2 = points[path[i + 1]];
        const color = getColor(i, p1.isPrime || p2.isPrime);
        svg += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" 
          stroke="${color}" stroke-width="${lineWeight}" opacity="0.7" filter="url(#glow)"/>`;
      }
      
      // Draw points
      points.forEach(p => {
        const fill = p.isPrime ? '#ffd700' : '#88d8ff';
        const r = p.isPrime ? 5 : 3;
        svg += `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}" filter="url(#glow)"/>`;
      });
      
      // Center text
      svg += `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" 
        fill="#ffd700" font-family="Orbitron, sans-serif" font-size="18" font-weight="bold">
        ${currentHash.toUpperCase().substring(0, 8)}</text>`;
      
      svg += '</svg>';
      
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const link = document.createElement('a');
      link.download = 'moss60-glyph-' + currentHash.substring(0, 8) + '.svg';
      link.href = URL.createObjectURL(blob);
      link.click();
    }

    // ===== KEYBOARD SHORTCUTS =====
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      
      switch (e.key) {
        case ' ':
          e.preventDefault();
          toggleAnimation();
          break;
        case 'r':
          randomize();
          break;
        case 'f':
          toggleFullscreen();
          break;
        case '1':
          switchMode('glyph');
          break;
        case '2':
          switchMode('consciousness');
          break;
        case '3':
          switchMode('serpent');
          break;
        case '4':
          switchMode('reality');
          break;
        case '5':
          switchMode('ratchet');
          break;
      }
    });

    // ===== INITIALIZE =====
    generateGlyph();
  