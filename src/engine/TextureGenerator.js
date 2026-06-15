import * as THREE from 'three';

export class TextureGenerator {
  constructor() {
    this.textures = {};
    // Pre-cache primary materials so we don't regenerate them repeatedly
    this.materials = {};
  }

  // Helper to turn canvas into NearestFilter Three.js texture
  canvasToTexture(canvas) {
    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  }

  // --- Environment Textures ---

  // Gray Stone Brick Wall
  generateStoneBrick(mossy = false, cracks = false) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Base stone color (dark grey)
    ctx.fillStyle = '#3a3532';
    ctx.fillRect(0, 0, size, size);

    // Draw noise (pixelation effect)
    for (let x = 0; x < size; x += 4) {
      for (let y = 0; y < size; y += 4) {
        const noise = (Math.random() - 0.5) * 15;
        const r = Math.max(30, Math.min(80, 58 + noise));
        const g = Math.max(25, Math.min(75, 53 + noise));
        const b = Math.max(20, Math.min(70, 50 + noise));
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillRect(x, y, 4, 4);
      }
    }

    // Brick Grid (4 rows of bricks)
    const rows = 4;
    const rowHeight = size / rows;
    
    ctx.lineWidth = 4;
    
    for (let r = 0; r <= rows; r++) {
      const y = r * rowHeight;
      // Mortar joint (dark/black line)
      ctx.strokeStyle = '#1b1816';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();

      if (r < rows) {
        // Vertical joints (staggered)
        const cols = 2;
        const colWidth = size / cols;
        const offset = (r % 2) * (colWidth / 2);
        for (let c = 0; c <= cols + 1; c++) {
          let x = (c * colWidth + offset) % size;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + rowHeight);
          ctx.stroke();
        }
      }
    }

    // Add moss patches (greenish)
    if (mossy) {
      ctx.fillStyle = 'rgba(40, 75, 25, 0.55)';
      for (let i = 0; i < 20; i++) {
        const mx = Math.random() * size;
        const my = Math.random() * size;
        const mr = 8 + Math.random() * 16;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Add cracks
    if (cracks) {
      ctx.strokeStyle = '#12100f';
      ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        let cx = Math.random() * size;
        let cy = Math.random() * size;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let j = 0; j < 4; j++) {
          cx += (Math.random() - 0.5) * 20;
          cy += (Math.random() * 15) + 5;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
    }

    // Highlight top edges of bricks to give 3D bevel look
    ctx.strokeStyle = '#605852';
    ctx.lineWidth = 2;
    for (let r = 0; r < rows; r++) {
      const y = r * rowHeight + 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    return this.canvasToTexture(canvas);
  }

  // Wooden Door
  generateWoodenDoor(locked = false) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Base wood color
    ctx.fillStyle = '#4a2f1b';
    ctx.fillRect(0, 0, size, size);

    // Wood planks vertical strips
    const plankWidth = size / 6;
    for (let i = 0; i < 6; i++) {
      const x = i * plankWidth;
      
      // Draw grains/noise
      for (let w = 0; w < plankWidth; w += 4) {
        for (let y = 0; y < size; y += 4) {
          const noise = (Math.random() - 0.5) * 20;
          const r = Math.max(50, Math.min(100, 74 + noise));
          const g = Math.max(30, Math.min(65, 47 + noise));
          const b = Math.max(15, Math.min(45, 27 + noise));
          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.fillRect(x + w, y, 4, 4);
        }
      }
      
      // Plank division shadows
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(x, 0, 3, size);
      
      // Plank highlights
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(x + 3, 0, 2, size);
    }

    // Heavy iron studs & frame borders
    ctx.fillStyle = '#2b2622'; // Dark iron
    ctx.fillRect(0, 0, size, 12); // Top border
    ctx.fillRect(0, size - 12, size, 12); // Bottom border
    ctx.fillRect(0, 0, 12, size); // Left border
    ctx.fillRect(size - 12, 0, 12, size); // Right border

    // Draw iron bolts (rivets) on border
    ctx.fillStyle = '#5c544d'; // Lighter iron
    const boltPositions = [20, 44, 68, 92, 108];
    boltPositions.forEach(p => {
      // Left and right rivets
      ctx.fillRect(4, p, 4, 4);
      ctx.fillRect(size - 8, p, 4, 4);
      // Top and bottom rivets
      ctx.fillRect(p, 4, 4, 4);
      ctx.fillRect(p, size - 8, 4, 4);
    });

    // Draw door handle/lock plate
    ctx.fillStyle = locked ? '#cc9900' : '#1e1a17'; // Gold if locked, black iron if regular
    ctx.fillRect(size - 32, size/2 - 12, 16, 24);
    
    // Draw handle
    ctx.fillStyle = locked ? '#e6b800' : '#4a3f38';
    ctx.fillRect(size - 28, size/2 - 4, 10, 8); // handle bar
    
    if (locked) {
      // Draw keyhole
      ctx.fillStyle = '#000';
      ctx.fillRect(size - 25, size/2 + 2, 4, 6);
    }

    return this.canvasToTexture(canvas);
  }

  // Cobblestone Floor
  generateCobblestone() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Base dark grout
    ctx.fillStyle = '#181412';
    ctx.fillRect(0, 0, size, size);

    // Draw stone shapes
    const stones = 32;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#100c0a';

    for (let i = 0; i < stones; i++) {
      // Random coordinates
      const sx = (i % 6) * 22 + (Math.random() - 0.5) * 10;
      const sy = Math.floor(i / 6) * 22 + (Math.random() - 0.5) * 10;
      const w = 16 + Math.random() * 10;
      const h = 16 + Math.random() * 10;
      const r = 4; // rounded corners

      // Stone color
      const stoneType = Math.random();
      let color = '#423d38'; // regular grey
      if (stoneType > 0.8) color = '#302b28'; // darker grey
      else if (stoneType > 0.6) color = '#4f443a'; // brown-grey

      ctx.fillStyle = color;
      
      // Draw rounded rectangle stone
      ctx.beginPath();
      ctx.roundRect(sx, sy, w, h, r);
      ctx.fill();
      ctx.stroke();

      // Stone highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.roundRect(sx + 2, sy + 2, w - 4, 4, r);
      ctx.fill();
    }

    return this.canvasToTexture(canvas);
  }

  // Iron Bars (Gate)
  generateIronBars() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Transparent background
    ctx.clearRect(0, 0, size, size);

    // Iron frames (left/right/top/bottom)
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, size, 8);
    ctx.fillRect(0, size - 8, size, 8);
    
    // Vertical iron bars
    const barSpacing = size / 6;
    for (let i = 1; i < 6; i++) {
      const x = i * barSpacing;
      
      // Shading for cylinder 3D feel
      ctx.fillStyle = '#12100e';
      ctx.fillRect(x - 5, 0, 10, size);
      
      ctx.fillStyle = '#3a332f'; // base metal
      ctx.fillRect(x - 3, 0, 6, size);
      
      ctx.fillStyle = '#6b5f58'; // shine highlight
      ctx.fillRect(x - 1, 0, 2, size);
    }
    
    // Horizontal crossbars
    const horizontalBars = [size * 0.25, size * 0.75];
    horizontalBars.forEach(y => {
      ctx.fillStyle = '#151311';
      ctx.fillRect(0, y - 4, size, 8);
      ctx.fillStyle = '#2c2522';
      ctx.fillRect(0, y - 2, size, 4);
    });

    return this.canvasToTexture(canvas);
  }

  // Animated Lava
  generateLava(frame = 0) {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Base lava red
    ctx.fillStyle = '#8b0000';
    ctx.fillRect(0, 0, size, size);

    // Draw wavy cells that shift based on frame
    const offset = frame * (size / 4);
    for (let x = 0; x < size; x += 4) {
      for (let y = 0; y < size; y += 4) {
        // Simple waves function
        const waveX = Math.sin((x + offset) * 0.15) * 4;
        const waveY = Math.cos((y - offset) * 0.15) * 4;
        const val = Math.sin((x + waveX) * 0.1 + (y + waveY) * 0.1);
        
        let color = '#d43f00'; // Orange-red
        if (val > 0.5) color = '#ff7700'; // Bright orange
        else if (val > 0.8) color = '#ffcc00'; // Yellow hot-spot
        else if (val < -0.4) color = '#550000'; // Dark crust cooling

        ctx.fillStyle = color;
        ctx.fillRect(x, y, 4, 4);
      }
    }

    return this.canvasToTexture(canvas);
  }

  // --- HUD Animated Face Portrait (Medieval Knight Helmet) ---
  
  drawKnightHelmet(ctx, width, height, health, isAttacking) {
    ctx.clearRect(0, 0, width, height);

    // 1. Draw solid black silhouette outline
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.roundRect(8, 4, 48, 56, 12);
    ctx.fill();

    // 2. Draw base steel helmet structure
    let steelColor = '#5a6370';
    let highlightColor = '#8fa0b5';
    let shadowColor = '#3a3f47';
    let visorGlow = '#00ff66'; // Green = Healthy

    // Visor color updates depending on player state
    if (health >= 75) {
      visorGlow = '#00ff88'; // healthy green
    } else if (health >= 35) {
      visorGlow = '#ffaa00'; // damaged orange
      steelColor = '#4e5560'; // darker
      shadowColor = '#2b2f35';
    } else {
      visorGlow = '#ff0033'; // critical red
      steelColor = '#3c4047'; // dirty/bloody steel
      shadowColor = '#1d1e21';
    }

    if (isAttacking) {
      visorGlow = '#ffffff'; // Visor flashes gold/white when firing!
    }

    // Base helmet shape
    ctx.fillStyle = steelColor;
    ctx.beginPath();
    ctx.roundRect(10, 6, 44, 52, 10);
    ctx.fill();

    // Helmet Shadow (Right & bottom sides)
    ctx.fillStyle = shadowColor;
    ctx.fillRect(32, 6, 22, 52); // right side shadow
    ctx.fillRect(10, 48, 44, 10); // bottom neck shadow

    // Helmet Highlights (Left & top)
    ctx.fillStyle = highlightColor;
    ctx.fillRect(12, 8, 4, 40);
    ctx.fillRect(16, 8, 20, 4);

    // 3. Draw Visor (Horizontal glowing slit)
    ctx.fillStyle = '#101010'; // Visor Frame
    ctx.fillRect(16, 20, 32, 10);

    // Glowing Eye Visor
    ctx.fillStyle = visorGlow;
    if (health < 35 && Math.floor(performance.now() / 250) % 2 === 0) {
      // Visor flashes when health is critical!
      ctx.fillStyle = '#300000';
    }
    
    // Slit
    ctx.fillRect(20, 23, 24, 4);
    // Double glowing eyes within slit
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(22, 23, 3, 4);
    ctx.fillRect(39, 23, 3, 4);

    // 4. Knight crest plume (Gothic red hair/feathers on top)
    ctx.fillStyle = '#000';
    ctx.fillRect(28, 0, 8, 8); // Crest base outline
    
    ctx.fillStyle = health < 35 ? '#500' : '#8b0000'; // plume color
    ctx.fillRect(29, 1, 6, 6);
    
    // 5. Blood splatters on helmet if health is low
    if (health < 50) {
      ctx.fillStyle = 'rgba(139, 0, 0, 0.85)';
      ctx.fillRect(14, 12, 4, 6);
      ctx.fillRect(16, 16, 2, 4);
      
      if (health < 25) {
        ctx.fillRect(44, 34, 4, 8);
        ctx.fillRect(42, 40, 2, 6);
        ctx.fillRect(22, 44, 8, 2);
      }
    }
  }

  // Generate Player Portrait (takes health and action status)
  updateHUDPlayerFace(canvasElement, health, isAttacking) {
    const ctx = canvasElement.getContext('2d');
    this.drawKnightHelmet(ctx, 64, 64, health, isAttacking);
  }

  // --- Pickups ---

  // Health Potion
  generateHealthPickup() {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Bottle outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(12, 4, 8, 4); // Neck
    ctx.fillRect(8, 8, 16, 20); // Body

    // Cork
    ctx.fillStyle = '#8a5c38';
    ctx.fillRect(14, 2, 4, 3);

    // Glass reflection & base bottle
    ctx.fillStyle = '#4c5d6e';
    ctx.fillRect(9, 9, 14, 18);

    // Glowing Red Potion Liquid
    ctx.fillStyle = '#ff2222';
    ctx.fillRect(10, 15, 12, 11);
    
    // Liquid highlights
    ctx.fillStyle = '#ff8888';
    ctx.fillRect(10, 15, 12, 2); // top level line
    ctx.fillRect(18, 18, 3, 5); // sparkle reflection

    return this.canvasToTexture(canvas);
  }

  // Ammo Pickup (Quiver / Pouch)
  generateAmmoPickup() {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Outline
    ctx.fillStyle = '#000000';
    ctx.fillRect(6, 6, 20, 20);

    // Leather bag pouch
    ctx.fillStyle = '#5c3d24'; // base brown
    ctx.fillRect(7, 7, 18, 18);

    // Buckle / strap (gold/yellow metal)
    ctx.fillStyle = '#ccaa00';
    ctx.fillRect(14, 7, 4, 18);
    ctx.fillStyle = '#ffe555';
    ctx.fillRect(15, 14, 2, 4); // buckle center

    // Ammo indicators (bolts showing out of the pouch)
    ctx.fillStyle = '#888888';
    ctx.fillRect(10, 2, 2, 4);
    ctx.fillRect(13, 2, 2, 4);
    ctx.fillRect(20, 2, 2, 4);

    ctx.fillStyle = '#ffaa00'; // gold tips
    ctx.fillRect(10, 1, 2, 1);
    ctx.fillRect(13, 1, 2, 1);
    ctx.fillRect(20, 1, 2, 1);

    return this.canvasToTexture(canvas);
  }

  // Armor Pickup (Shield)
  generateArmorPickup() {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Outline
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.lineTo(28, 6);
    ctx.lineTo(26, 22);
    ctx.lineTo(16, 30);
    ctx.lineTo(6, 22);
    ctx.lineTo(4, 6);
    ctx.closePath();
    ctx.fill();

    // Steel shield body
    ctx.fillStyle = '#7a8599';
    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.lineTo(26, 7);
    ctx.lineTo(24, 21);
    ctx.lineTo(16, 28);
    ctx.lineTo(8, 21);
    ctx.lineTo(6, 7);
    ctx.closePath();
    ctx.fill();

    // Blue crest in center
    ctx.fillStyle = '#0055ff';
    ctx.beginPath();
    ctx.moveTo(16, 7);
    ctx.lineTo(22, 9);
    ctx.lineTo(21, 18);
    ctx.lineTo(16, 23);
    ctx.lineTo(11, 18);
    ctx.lineTo(10, 9);
    ctx.closePath();
    ctx.fill();

    // Golden cross highlight on shield
    ctx.fillStyle = '#ffdd00';
    ctx.fillRect(15, 7, 2, 14);
    ctx.fillRect(11, 11, 10, 2);

    return this.canvasToTexture(canvas);
  }

  // Gold Key
  generateKeyPickup() {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Outline black
    ctx.fillStyle = '#000000';
    // Ring handle outline
    ctx.fillRect(10, 4, 12, 12);
    // Shaft outline
    ctx.fillRect(14, 15, 4, 14);
    // Teeth outline
    ctx.fillRect(18, 20, 6, 6);
    
    // Golden color fill
    ctx.fillStyle = '#cca300';
    ctx.fillRect(12, 6, 8, 8);
    ctx.fillRect(15, 14, 2, 13);
    ctx.fillRect(17, 21, 5, 4);

    // Inner ring cutout (to see through handle)
    ctx.fillStyle = '#000000';
    ctx.clearRect(14, 8, 4, 4);
    
    // Gold Highlights
    ctx.fillStyle = '#ffdd33';
    ctx.fillRect(12, 6, 2, 4);
    ctx.fillRect(15, 14, 1, 10);
    ctx.fillRect(17, 21, 4, 1);

    return this.canvasToTexture(canvas);
  }

  // --- Weapon Frame Overlay Canvas Drawers ---

  // Draws active weapon directly onto the overlay UI canvas
  drawWeapon(canvas, weaponIndex, frame, elapsed) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width = 192;
    const height = canvas.height = 128;
    ctx.clearRect(0, 0, width, height);

    // Disable antialiasing for crisp pixelated retro weapon UI!
    ctx.imageSmoothingEnabled = false;

    // Center X of weapon placement
    const centerX = width / 2;
    const baseY = height;

    if (weaponIndex === 0) {
      // --- WEAPON 1: MACE / AXE (Melee) ---
      // Swing animation has 4 frames: 0 (idle), 1 (windup), 2 (strike), 3 (recovering)
      ctx.fillStyle = '#000000'; // black outline

      let maceX = centerX + 15;
      let maceY = baseY - 50;
      let angle = 0;

      if (frame === 1) {
        // Windup - weapon pulled back
        maceX = centerX + 40;
        maceY = baseY - 40;
        angle = Math.PI / 8;
      } else if (frame === 2) {
        // Strike - weapon swinging across center screen!
        maceX = centerX - 25;
        maceY = baseY - 65;
        angle = -Math.PI / 4;
      } else if (frame === 3) {
        // Recovering - returning to position
        maceX = centerX;
        maceY = baseY - 55;
        angle = -Math.PI / 8;
      } else {
        // Idle - subtle breathing bobbing
        const bob = Math.sin(elapsed * 4) * 2;
        maceY += bob;
      }

      ctx.save();
      ctx.translate(maceX, maceY);
      ctx.rotate(angle);

      // Draw mace handle (wood)
      ctx.fillStyle = '#000000';
      ctx.fillRect(-4, 0, 8, 60); // handle outline
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(-2, 0, 4, 58); // handle wood

      // Mace spiked ball head (iron)
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(0, -10, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4c525c'; // base iron
      ctx.beginPath();
      ctx.arc(0, -10, 13, 0, Math.PI * 2);
      ctx.fill();

      // Highlights
      ctx.fillStyle = '#7a8494';
      ctx.fillRect(-5, -18, 6, 6);
      
      // Spikes (top, left, right, diagonals)
      ctx.fillStyle = '#000000';
      const spikeAngles = [0, Math.PI/4, Math.PI/2, 3*Math.PI/4, Math.PI, 5*Math.PI/4, 3*Math.PI/2, 7*Math.PI/4];
      spikeAngles.forEach(sa => {
        ctx.save();
        ctx.rotate(sa);
        // Draw triangular spike
        ctx.beginPath();
        ctx.moveTo(-4, -20);
        ctx.lineTo(4, -20);
        ctx.lineTo(0, -28);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#6b7280';
        ctx.beginPath();
        ctx.moveTo(-2, -20);
        ctx.lineTo(2, -20);
        ctx.lineTo(0, -25);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();

    } else if (weaponIndex === 1) {
      // --- WEAPON 2: CROSSBOW (Ranged spread) ---
      // Frames: 0 (idle), 1 (fire & muzzle flash), 2 (empty/pulling back string), 3 (loading bolt)
      ctx.save();
      
      let cbX = centerX;
      let cbY = baseY - 2;
      let recoil = 0;

      if (frame === 1) {
        recoil = 15;
      } else if (frame === 2) {
        cbY += 5;
      } else if (frame === 3) {
        cbY += 2;
      } else {
        // Idle bobbing
        cbY += Math.sin(elapsed * 4) * 1.5;
        cbX += Math.cos(elapsed * 2) * 1;
      }

      ctx.translate(cbX, cbY - recoil);

      // Draw wooden stock frame (pointing forward)
      ctx.fillStyle = '#000000';
      ctx.fillRect(-10, -50, 20, 60); // stock outline
      ctx.fillStyle = '#6e3e1b';
      ctx.fillRect(-7, -48, 14, 56); // stock wood

      // Crossbow limbs (horizontal curved wings)
      ctx.fillStyle = '#000000';
      ctx.fillRect(-64, -46, 128, 8); // iron limb outline
      ctx.fillStyle = '#3b434f';
      ctx.fillRect(-62, -44, 124, 4); // iron limb steel
      ctx.fillStyle = '#616c7d';
      ctx.fillRect(-50, -44, 100, 2); // shine

      // Crossbow string (drawn or released)
      ctx.strokeStyle = '#cccccc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (frame === 0) {
        // Pulled back string (V shape)
        ctx.moveTo(-60, -42);
        ctx.lineTo(0, -18);
        ctx.lineTo(60, -42);
      } else {
        // Released string (horizontal line)
        ctx.moveTo(-60, -42);
        ctx.lineTo(60, -42);
      }
      ctx.stroke();

      // If loaded (idle frame 0), draw bolt (arrow)
      if (frame === 0) {
        // Wood shaft
        ctx.fillStyle = '#8f5c38';
        ctx.fillRect(-2, -45, 4, 30);
        // Steel arrowhead
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.moveTo(-5, -45);
        ctx.lineTo(5, -45);
        ctx.lineTo(0, -55);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(-3, -45);
        ctx.lineTo(3, -45);
        ctx.lineTo(0, -52);
        ctx.closePath();
        ctx.fill();
        
        // Fletching (red feathers)
        ctx.fillStyle = '#ff2222';
        ctx.fillRect(-4, -20, 8, 5);
      }

      // Draw firing muzzle flash
      if (frame === 1) {
        ctx.fillStyle = 'rgba(255, 204, 0, 0.9)'; // yellow outer flash
        ctx.beginPath();
        ctx.arc(0, -50, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff'; // white inner flash
        ctx.beginPath();
        ctx.arc(0, -50, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

    } else if (weaponIndex === 2) {
      // --- WEAPON 3: FIRE STAFF (Ranged explosive projectile) ---
      // Frames: 0 (idle), 1 (charging), 2 (fire fireball), 3 (cooling down)
      ctx.save();
      
      let staffX = centerX + 40; // Held on the right side mostly, angled in
      let staffY = baseY;
      
      if (frame === 1) {
        // Charging - vibrating staff
        staffX += (Math.random() - 0.5) * 4;
        staffY += (Math.random() - 0.5) * 4;
      } else if (frame === 2) {
        // Recoil kick back and left
        staffX += 10;
        staffY += 15;
      } else if (frame === 3) {
        staffY += 5;
      } else {
        // Idle floating
        staffY += Math.sin(elapsed * 3) * 2;
        staffX += Math.cos(elapsed * 1.5) * 1;
      }

      ctx.translate(staffX, staffY);
      ctx.rotate(-Math.PI / 12); // slightly angled inwards

      // Staff shafts (ornate gold and dark wood)
      ctx.fillStyle = '#000000';
      ctx.fillRect(-6, -90, 12, 100); // outline
      
      ctx.fillStyle = '#422818'; // dark wood
      ctx.fillRect(-3, -88, 6, 98);

      // Ornate Gold Crown Head on tip
      ctx.fillStyle = '#000000';
      ctx.fillRect(-14, -100, 28, 16);
      
      ctx.fillStyle = '#cca014'; // Gold
      ctx.fillRect(-11, -98, 22, 12);
      
      // Plated claws holding crystal
      ctx.fillRect(-11, -110, 4, 15);
      ctx.fillRect(7, -110, 4, 15);

      // Fire Crystal Tip
      let crystalColor = '#800000'; // dark red default
      let glowRadius = 0;

      if (frame === 0) {
        crystalColor = '#ff2200';
        glowRadius = 6 + Math.sin(elapsed * 6) * 2;
      } else if (frame === 1) {
        crystalColor = '#ffaa00'; // bright orange charging
        glowRadius = 16 + Math.random() * 8;
      } else if (frame === 2) {
        crystalColor = '#ffffff'; // white-yellow launch
        glowRadius = 24;
      } else if (frame === 3) {
        crystalColor = '#b31b00'; // dim red cooling down
        glowRadius = 3;
      }

      // Draw crystal glow aura
      if (glowRadius > 0) {
        ctx.fillStyle = frame === 1 || frame === 2 ? 'rgba(255, 170, 0, 0.3)' : 'rgba(255, 50, 0, 0.2)';
        ctx.beginPath();
        ctx.arc(0, -114, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crystal shape outline
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.moveTo(0, -125);
      ctx.lineTo(8, -115);
      ctx.lineTo(4, -104);
      ctx.lineTo(-4, -104);
      ctx.lineTo(-8, -115);
      ctx.closePath();
      ctx.fill();

      // Crystal core
      ctx.fillStyle = crystalColor;
      ctx.beginPath();
      ctx.moveTo(0, -122);
      ctx.lineTo(6, -114);
      ctx.lineTo(3, -106);
      ctx.lineTo(-3, -106);
      ctx.lineTo(-6, -114);
      ctx.closePath();
      ctx.fill();

      // Crystal shine
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -118, 3, 4);

      ctx.restore();
    }
  }

  // --- Doom-style flat sprite textures (billboards) ---

  // Generates billboard texture for Skeleton Enemy
  // State: 'walk', 'attack', 'hurt', 'dead'
  // Frame: 0 or 1
  generateSkeletonSprite(state, frame = 0) {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Base transparency
    ctx.clearRect(0, 0, size, size);

    // Drawing helper for pixel block
    const pixel = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };

    // Draw shadow on the floor (black transparent oval at bottom)
    if (state !== 'dead') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.arc(32, 58, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state === 'walk') {
      // Walking skeleton
      const bob = frame === 0 ? 0 : 2;
      
      // Skeleton Body
      pixel(28, 18 - bob, 8, 8, '#000'); // skull outline
      pixel(29, 19 - bob, 6, 6, '#dddcd4'); // skull bone
      pixel(30, 21 - bob, 1, 1, '#ff1111'); // left glowing eye
      pixel(33, 21 - bob, 1, 1, '#ff1111'); // right glowing eye
      
      // Neck and Spine
      pixel(31, 26 - bob, 2, 10, '#c2c1b8');
      
      // Ribcage
      pixel(26, 28 - bob, 12, 6, '#000');
      pixel(27, 29 - bob, 10, 4, '#dddcd4');
      pixel(29, 30 - bob, 1, 3, '#000'); // rib gaps
      pixel(32, 30 - bob, 1, 3, '#000');
      
      // Arms (holding rusted sword)
      pixel(22, 28 - bob, 4, 12, '#dddcd4'); // left arm
      pixel(38, 28 - bob, 4, 8, '#dddcd4'); // right arm
      
      // Rusted Sword (Right hand)
      pixel(39, 18 - bob, 2, 14, '#6b7280'); // sword blade
      pixel(38, 30 - bob, 4, 2, '#b45309'); // sword hilt
      
      // Hips
      pixel(28, 36 - bob, 8, 4, '#dddcd4');
      
      // Legs (Staggered walking frame)
      if (frame === 0) {
        // Leg state 1
        pixel(26, 40, 2, 18, '#dddcd4'); // left leg straight
        pixel(34, 40, 4, 18, '#c2c1b8'); // right leg bent forward
      } else {
        // Leg state 2
        pixel(26, 40, 4, 18, '#c2c1b8'); // left leg bent forward
        pixel(34, 40, 2, 18, '#dddcd4'); // right leg straight
      }

    } else if (state === 'attack') {
      // Attacking: swinging sword forward
      // Skull
      pixel(28, 16, 8, 8, '#000');
      pixel(29, 17, 6, 6, '#dddcd4');
      pixel(30, 19, 1, 1, '#ff0000'); // Angry red eyes
      pixel(33, 19, 1, 1, '#ff0000');
      
      // Ribcage
      pixel(27, 26, 10, 10, '#dddcd4');
      
      // Sword swung out front (extreme center)
      pixel(14, 28, 16, 4, '#9ca3af'); // extended steel blade
      pixel(13, 26, 18, 8, '#000000'); // black outline sword
      pixel(15, 29, 14, 2, '#d1d5db');
      pixel(30, 28, 4, 4, '#b45309'); // golden hilt
      
      // Legs
      pixel(25, 36, 4, 22, '#c2c1b8');
      pixel(33, 36, 4, 22, '#dddcd4');

    } else if (state === 'hurt') {
      // Flashed red skeleton, head thrown back
      pixel(28, 20, 8, 8, '#ff3333'); // Red tint skull
      pixel(26, 28, 12, 10, '#ff4444'); // Red tint ribcage
      pixel(24, 38, 4, 16, '#ff4444');
      pixel(34, 38, 4, 16, '#ff4444');

    } else if (state === 'dead') {
      // Pile of bones and blood splatters
      ctx.fillStyle = 'rgba(139, 0, 0, 0.7)'; // Blood pool
      ctx.beginPath();
      ctx.arc(32, 54, 18, 0, Math.PI * 2);
      ctx.fill();

      // Crumbling bones
      pixel(18, 50, 8, 4, '#c2c1b8'); // scattered rib
      pixel(36, 52, 6, 6, '#dddcd4'); // skull rolling
      pixel(40, 54, 1, 1, '#000'); // eye hollows
      pixel(42, 54, 1, 1, '#000');
      pixel(24, 46, 12, 3, '#c2c1b8'); // leg bone
      pixel(20, 52, 14, 4, '#333'); // rusted sword on ground
    }

    return this.canvasToTexture(canvas);
  }

  // Generates billboard texture for Flying Gargoyle
  // Flying winged eyeball, shoots fireballs
  generateGargoyleSprite(state, frame = 0) {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, size, size);

    const pixel = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };

    // Small floating shadow on ground
    if (state !== 'dead') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.arc(32, 58, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    const hover = Math.sin(performance.now() * 0.005 + (frame * Math.PI)) * 3;
    const cy = 26 + hover; // Y center of floating eye

    if (state === 'walk' || state === 'attack') {
      // Wings flapping based on frame
      const wingSpanned = frame === 0;
      
      // Wing Outlines & Fill (Gargoyle purple wings)
      ctx.fillStyle = '#000000';
      if (wingSpanned) {
        // Wings wide open
        ctx.fillRect(6, cy - 14, 14, 16);
        ctx.fillRect(44, cy - 14, 14, 16);
        
        ctx.fillStyle = '#4c1d95'; // dark violet
        ctx.fillRect(8, cy - 12, 10, 12);
        ctx.fillRect(46, cy - 12, 10, 12);
      } else {
        // Wings folded/down
        ctx.fillRect(10, cy - 6, 10, 18);
        ctx.fillRect(44, cy - 6, 10, 18);
        
        ctx.fillStyle = '#4c1d95';
        ctx.fillRect(12, cy - 4, 6, 14);
        ctx.fillRect(46, cy - 4, 6, 14);
      }

      // Large eyeball body (Purple/Leathery)
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(32, cy, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#6d28d9'; // lighter violet skin
      ctx.beginPath();
      ctx.arc(32, cy, 12, 0, Math.PI * 2);
      ctx.fill();

      // Giant Glowing Eye (Yellow sclera, red pupil)
      ctx.fillStyle = '#facc15'; // yellow sclera
      ctx.beginPath();
      ctx.arc(32, cy, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = state === 'attack' ? '#ffffff' : '#b91c1c'; // white flashing or deep red pupil
      ctx.beginPath();
      ctx.arc(32, cy, 3, 0, Math.PI * 2);
      ctx.fill();

      // Small horns
      pixel(22, cy - 15, 4, 4, '#1e1b4b');
      pixel(38, cy - 15, 4, 4, '#1e1b4b');

    } else if (state === 'hurt') {
      // Red tinted eyeball, wings retracted
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(32, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      
      // Eye flashes white
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(32, cy, 8, 0, Math.PI * 2);
      ctx.fill();

    } else if (state === 'dead') {
      // Popped eyeball splattered on floor
      ctx.fillStyle = 'rgba(76, 29, 149, 0.8)'; // Purple puddle
      ctx.beginPath();
      ctx.arc(32, 52, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(185, 28, 28, 0.9)'; // blood pool
      ctx.beginPath();
      ctx.arc(34, 54, 10, 0, Math.PI * 2);
      ctx.fill();

      // Torn wing feathers
      pixel(16, 48, 8, 4, '#1e1b4b');
      pixel(42, 50, 6, 4, '#1e1b4b');
    }

    return this.canvasToTexture(canvas);
  }

  // Generates billboard texture for Cyber-Lich Boss (Huge)
  generateBossSprite(state, frame = 0) {
    const size = 128; // Large resolution for the final boss!
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, size, size);

    const pixel = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };

    if (state !== 'dead') {
      // Large dark shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.arc(64, 116, 36, 0, Math.PI * 2);
      ctx.fill();
    }

    const hover = Math.sin(performance.now() * 0.003) * 6;
    const by = hover; // Y offset

    if (state === 'walk' || state === 'attack') {
      // Robes flow (floating Lich)
      
      // 1. Dark glowing aura around boss
      const pulseColor = state === 'attack' ? 'rgba(0, 255, 100, 0.25)' : 'rgba(0, 255, 100, 0.1)';
      ctx.fillStyle = pulseColor;
      ctx.beginPath();
      ctx.arc(64, 56 + by, 38, 0, Math.PI * 2);
      ctx.fill();

      // 2. Crown & Skull Head
      // Black shroud outline
      ctx.fillStyle = '#000000';
      ctx.fillRect(52, 16 + by, 24, 28);
      
      // Crown (Gold spikes)
      ctx.fillStyle = '#b45309'; // gold/bronze
      pixel(52, 8 + by, 4, 12, '#b45309');
      pixel(58, 4 + by, 4, 16, '#d97706');
      pixel(64, 2 + by, 4, 18, '#fbbf24'); // Center tall spike
      pixel(70, 4 + by, 4, 16, '#d97706');
      pixel(76, 8 + by, 4, 12, '#b45309');

      // Skull face
      ctx.fillStyle = '#ecf0f1';
      ctx.fillRect(54, 24 + by, 20, 18);
      
      // Visor/eyes glowing Green (necromancer fire)
      ctx.fillStyle = '#00ff66';
      pixel(57, 28 + by, 3, 3, '#00ff66');
      pixel(68, 28 + by, 3, 3, '#00ff66');
      // Nose and jaw cracks
      pixel(63, 33 + by, 2, 3, '#000');
      pixel(58, 38 + by, 12, 2, '#000');

      // 3. Spooky Necromancer Robes (Tattered black and dark green)
      ctx.fillStyle = '#000000';
      // Shoulder width
      ctx.beginPath();
      ctx.moveTo(32, 48 + by);
      ctx.lineTo(96, 48 + by);
      ctx.lineTo(84, 110 + by);
      ctx.lineTo(44, 110 + by);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#064e3b'; // very dark forest green robes
      ctx.beginPath();
      ctx.moveTo(36, 50 + by);
      ctx.lineTo(92, 50 + by);
      ctx.lineTo(80, 108 + by);
      ctx.lineTo(48, 108 + by);
      ctx.closePath();
      ctx.fill();

      // Robe highlights & ribs details
      ctx.fillStyle = '#059669'; // light emerald green
      ctx.fillRect(44, 60 + by, 4, 30);
      ctx.fillRect(80, 60 + by, 4, 30);
      // Center jewel
      pixel(62, 52 + by, 4, 6, '#00ff66');

      // 4. Heavy Steel Pauldrons (Shoulders)
      ctx.fillStyle = '#374151';
      ctx.fillRect(30, 44 + by, 12, 10);
      ctx.fillRect(86, 44 + by, 12, 10);

      // 5. Weapon Staff (Holding massive scythe/staff)
      // Staff Shaft
      ctx.fillStyle = '#111827';
      ctx.fillRect(20, 20 + by, 6, 95); // Iron staff pole
      
      // Glowing green flame on staff tip
      ctx.fillStyle = state === 'attack' ? '#ffffff' : '#10b981';
      ctx.beginPath();
      ctx.arc(23, 10 + by, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(23, 10 + by, 6, 0, Math.PI * 2);
      ctx.fill();

    } else if (state === 'hurt') {
      // Entire boss flashes lime green/red
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(64, 64, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(64, 64, 32, 0, Math.PI * 2);
      ctx.fill();

    } else if (state === 'dead') {
      // Big explosion and disintegrating robe pile
      ctx.fillStyle = 'rgba(16, 185, 129, 0.4)'; // green gas expansion
      ctx.beginPath();
      ctx.arc(64, 70, 48, 0, Math.PI * 2);
      ctx.fill();

      // Explosion sparks
      for (let i = 0; i < 30; i++) {
        const sx = 64 + (Math.random() - 0.5) * 80;
        const sy = 70 + (Math.random() - 0.5) * 80;
        pixel(sx, sy, 4, 4, '#34d399');
      }

      // Tattered robes on floor
      ctx.fillStyle = '#000000';
      ctx.fillRect(40, 96, 48, 20);
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(44, 100, 40, 16);
      
      // Crushed Crown
      pixel(60, 102, 8, 4, '#fbbf24');
    }

    return this.canvasToTexture(canvas);
  }

  // --- Material Generators (Pre-configured THREE.MeshBasicMaterial) ---

  getWallMaterial(type) {
    if (this.materials[type]) return this.materials[type];

    let texture;
    switch (type) {
      case 'brick':
        texture = this.generateStoneBrick(false, false);
        break;
      case 'brick-mossy':
        texture = this.generateStoneBrick(true, false);
        break;
      case 'brick-cracked':
        texture = this.generateStoneBrick(false, true);
        break;
      case 'door':
        texture = this.generateWoodenDoor(false);
        break;
      case 'door-locked':
        texture = this.generateWoodenDoor(true);
        break;
      case 'bars':
        texture = this.generateIronBars();
        break;
      case 'cobble':
        texture = this.generateCobblestone();
        break;
    }

    if (!texture) return null;

    // Use MeshBasicMaterial or MeshLambertMaterial.
    // MeshLambertMaterial gives lighting shadows, which is beautiful and gothic!
    // Since we add PointLights (torches), MeshLambertMaterial works beautifully!
    const material = new THREE.MeshLambertMaterial({
      map: texture,
      transparent: type === 'bars',
      side: THREE.DoubleSide
    });

    this.materials[type] = material;
    return material;
  }
}
