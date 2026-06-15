import * as THREE from 'three';

export class LevelManager {
  constructor(scene, textureGenerator, audio) {
    this.scene = scene;
    this.textureGenerator = textureGenerator;
    this.audio = audio;
    
    this.currentLevelIndex = 0;
    this.grid = [];
    this.width = 0;
    this.height = 0;
    this.cellSize = 2.0; // 2x2 units in 3D space for each grid cell
    
    // Trackers
    this.wallMeshes = [];
    this.doors = []; // { mesh, gridX, gridZ, state: 'closed'|'opening'|'open'|'closing', yOffset, initialY, isLocked }
    this.interactiveObjects = [];
    this.lavaTiles = []; // { x, z }
    this.spawnPoints = { player: {x: 2, z: 2}, enemies: [], pickups: [] };
    
    this.portalMesh = null;
    this.bossPortalSpawned = false;
    
    // Level maps defined as 2D grids (y-axis is z in Three.js)
    // 0 = Empty, 1 = Brick Wall, 2 = Mossy Wall, 3 = Cracked Wall, 4 = Iron Bars
    // 8 = Spawn, 9 = Key, 10 = Locked Door, 11 = Regular Door, 12 = Exit Portal
    // 13 = Lava, 14 = Skeleton Spawn, 15 = Gargoyle Spawn, 16 = Health, 17 = Ammo, 18 = Armor
    this.levelMaps = [
      // --- LEVEL 1: THE DUNGEONS ---
      [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 8, 0, 0, 1, 0, 0, 0, 0, 16, 0, 1],
        [1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1],
        [1, 0, 1, 0, 11, 0, 1, 14, 0, 1, 0, 1],
        [1, 14, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1],
        [1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 1, 1, 1, 1, 10, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 1, 0, 0, 0, 14, 0, 1],
        [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
        [1, 9, 0, 1, 0, 0, 0, 1, 12, 1, 0, 1],
        [1, 17, 18, 1, 16, 17, 0, 1, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
      ],
      // --- LEVEL 2: THE CRYPTS ---
      [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 8, 0, 0, 0, 1, 0, 0, 17, 0, 1, 16, 0, 0, 0, 1],
        [1, 0, 2, 2, 0, 1, 0, 2, 2, 0, 1, 0, 2, 2, 0, 1],
        [1, 0, 2, 13, 0, 11, 0, 13, 2, 0, 11, 0, 13, 2, 0, 1],
        [1, 0, 2, 13, 0, 1, 0, 13, 2, 0, 1, 0, 13, 2, 0, 1],
        [1, 14, 2, 0, 0, 1, 15, 0, 0, 0, 1, 0, 0, 2, 14, 1],
        [1, 1, 1, 1, 0, 1, 1, 1, 10, 1, 1, 1, 0, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1],
        [1, 0, 2, 2, 2, 2, 0, 1, 0, 1, 0, 2, 2, 2, 0, 1],
        [1, 0, 2, 13, 13, 2, 0, 0, 0, 0, 0, 2, 13, 2, 0, 1],
        [1, 15, 2, 13, 13, 2, 1, 1, 11, 1, 1, 2, 13, 2, 15, 1],
        [1, 0, 2, 2, 2, 2, 1, 16, 9, 18, 1, 2, 2, 2, 0, 1],
        [1, 0, 0, 0, 14, 0, 1, 0, 0, 0, 1, 0, 14, 0, 0, 1],
        [1, 1, 1, 4, 4, 1, 1, 1, 12, 1, 1, 1, 4, 4, 1, 1],
        [1, 17, 16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 16, 17, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
      ],
      // --- LEVEL 3: THE CATHEDRAL (Boss Arena) ---
      [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 16, 17, 18, 1, 0, 0, 0, 0, 0, 0, 1, 16, 17, 18, 1],
        [1, 0, 8, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
        [1, 0, 0, 0, 11, 0, 0, 0, 0, 0, 0, 11, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 1, 16, 17, 1, 0, 0, 0, 0, 0, 1],
        [1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1],
        [1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 9, 0, 0, 0, 0, 0, 0, 0, 1], // 9 represents Boss spawn in level 3!
        [1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1],
        [1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 1, 18, 17, 1, 0, 0, 0, 0, 0, 1],
        [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
        [1, 16, 17, 16, 1, 0, 0, 0, 0, 0, 0, 1, 16, 17, 16, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], // Exit portal 12 will spawn at cell (8, 14) after boss dies
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
      ]
    ];
  }
  
  loadLevel(index) {
    this.currentLevelIndex = index;
    this.clearLevel();
    
    const map = this.levelMaps[index];
    this.height = map.length;
    this.width = map[0].length;
    
    // Copy map layout to our grid
    this.grid = [];
    for (let r = 0; r < this.height; r++) {
      this.grid.push([...map[r]]);
    }
    
    this.build3DScene();
  }
  
  clearLevel() {
    // 1. Remove all wall meshes
    this.wallMeshes.forEach(mesh => {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
    });
    this.wallMeshes = [];
    
    // 2. Remove doors
    this.doors.forEach(door => {
      this.scene.remove(door.mesh);
      door.mesh.geometry.dispose();
    });
    this.doors = [];
    
    // 3. Remove lava meshes
    this.lavaTiles.forEach(tile => {
      if (tile.mesh) {
        this.scene.remove(tile.mesh);
        tile.mesh.geometry.dispose();
      }
    });
    this.lavaTiles = [];
    
    // 4. Remove exit portal
    if (this.portalMesh) {
      this.scene.remove(this.portalMesh);
      this.portalMesh = null;
    }
    
    this.bossPortalSpawned = false;
    
    // 5. Reset spawn lists
    this.spawnPoints = { player: {x: 2, z: 2}, enemies: [], pickups: [] };
  }
  
  build3DScene() {
    const wallGeo = new THREE.BoxGeometry(this.cellSize, 3.0, this.cellSize); // Height is 3.0 units
    const floorGeo = new THREE.PlaneGeometry(this.width * this.cellSize, this.height * this.cellSize);
    
    // Create large floor
    const floorMat = this.textureGenerator.getWallMaterial('cobble');
    floorMat.map.repeat.set(this.width, this.height);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set((this.width * this.cellSize)/2 - this.cellSize/2, 0, (this.height * this.cellSize)/2 - this.cellSize/2);
    floorMesh.receiveShadow = true;
    this.scene.add(floorMesh);
    this.wallMeshes.push(floorMesh); // track to clear later
    
    // Create large ceiling
    const ceilingMat = this.textureGenerator.getWallMaterial('brick-cracked');
    ceilingMat.map.repeat.set(this.width/2, this.height/2);
    const ceilingMesh = new THREE.Mesh(floorGeo, ceilingMat);
    ceilingMesh.rotation.x = Math.PI / 2;
    ceilingMesh.position.set((this.width * this.cellSize)/2 - this.cellSize/2, 3.0, (this.height * this.cellSize)/2 - this.cellSize/2);
    this.scene.add(ceilingMesh);
    this.wallMeshes.push(ceilingMesh); // track to clear later
    
    // Iterate grid to build environment
    for (let z = 0; z < this.height; z++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.grid[z][x];
        const px = x * this.cellSize;
        const pz = z * this.cellSize;
        
        if (cell === 1 || cell === 2 || cell === 3 || cell === 4) {
          // --- WALLS ---
          let type = 'brick';
          if (cell === 2) type = 'brick-mossy';
          if (cell === 3) type = 'brick-cracked';
          if (cell === 4) type = 'bars';
          
          const mat = this.textureGenerator.getWallMaterial(type);
          const mesh = new THREE.Mesh(wallGeo, mat);
          mesh.position.set(px, 1.5, pz); // Centers geometry y-wise at 1.5
          this.scene.add(mesh);
          this.wallMeshes.push(mesh);
          
          // Place wall torch light occasionally on internal bricks
          if (cell !== 4 && Math.random() < 0.18) {
            // Spawn flickering light
            // Offset a tiny bit towards empty corridor
            let ox = 0, oz = 0;
            if (x > 0 && this.grid[z][x-1] === 0) ox = -1.05;
            else if (x < this.width - 1 && this.grid[z][x+1] === 0) ox = 1.05;
            else if (z > 0 && this.grid[z-1][x] === 0) oz = -1.05;
            else if (z < this.height - 1 && this.grid[z+1][x] === 0) oz = 1.05;
            
            if (ox !== 0 || oz !== 0) {
              // Add a torch light to scene
              // Create a tiny torch visual mesh
              const torchGeo = new THREE.BoxGeometry(0.1, 0.4, 0.1);
              const torchMat = new THREE.MeshBasicMaterial({ color: 0x332211 });
              const torchMesh = new THREE.Mesh(torchGeo, torchMat);
              torchMesh.position.set(px + ox * 0.9, 1.8, pz + oz * 0.9);
              this.scene.add(torchMesh);
              this.wallMeshes.push(torchMesh);
            }
          }
          
        } else if (cell === 10 || cell === 11) {
          // --- DOORS ---
          const isLocked = (cell === 10);
          const type = isLocked ? 'door-locked' : 'door';
          const mat = this.textureGenerator.getWallMaterial(type);
          
          // Use thinner door geometry
          const doorGeo = new THREE.BoxGeometry(this.cellSize, 3.0, 0.3);
          const doorMesh = new THREE.Mesh(doorGeo, mat);
          
          // Determine door orientation based on surrounding walls
          // If walls are on left & right, align horizontally. Else vertically.
          const wallLeft = (x > 0 && this.grid[z][x-1] > 0 && this.grid[z][x-1] < 5);
          const wallRight = (x < this.width - 1 && this.grid[z][x+1] > 0 && this.grid[z][x+1] < 5);
          if (!(wallLeft && wallRight)) {
            doorMesh.rotation.y = Math.PI / 2;
          }
          
          doorMesh.position.set(px, 1.5, pz);
          this.scene.add(doorMesh);
          
          this.doors.push({
            mesh: doorMesh,
            gridX: x,
            gridZ: z,
            state: 'closed',
            yOffset: 0.0,
            initialY: 1.5,
            isLocked: isLocked
          });
          
        } else if (cell === 13) {
          // --- LAVA POOLS ---
          const lavaGeo = new THREE.PlaneGeometry(this.cellSize, this.cellSize);
          // Let's get an animated lava material from texture generator
          const lavaTex = this.textureGenerator.generateLava(0);
          const lavaMat = new THREE.MeshBasicMaterial({ map: lavaTex, side: THREE.DoubleSide });
          
          const lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
          lavaMesh.rotation.x = -Math.PI / 2;
          lavaMesh.position.set(px, 0.05, pz); // slightly higher than floor to cover cobblestone
          this.scene.add(lavaMesh);
          
          this.lavaTiles.push({
            x: px,
            z: pz,
            mesh: lavaMesh,
            material: lavaMat
          });
          
        } else if (cell === 12) {
          // --- EXIT PORTAL ---
          // Creates a swirling neon purple cylinder mesh
          const portalGeo = new THREE.CylinderGeometry(0.6, 0.6, 2.2, 16, 1, true);
          const portalMat = new THREE.MeshBasicMaterial({
            color: 0x8b00ff,
            transparent: true,
            opacity: 0.7,
            side: THREE.DoubleSide,
            wireframe: true // Looks extremely retro-grid!
          });
          this.portalMesh = new THREE.Mesh(portalGeo, portalMat);
          this.portalMesh.position.set(px, 1.1, pz);
          this.scene.add(this.portalMesh);
          
        } else if (cell === 8) {
          // --- PLAYER SPAWN ---
          this.spawnPoints.player = { x: px, z: pz };
          this.grid[z][x] = 0; // Clear cell to allow walking
          
        } else if (cell === 9 && this.currentLevelIndex !== 2) {
          // --- KEY PICKUP (Level 1 & 2 only) ---
          this.spawnPoints.pickups.push({ type: 'key', x: px, z: pz, gridX: x, gridZ: z });
          this.grid[z][x] = 0;
          
        } else if (cell === 9 && this.currentLevelIndex === 2) {
          // --- BOSS SPAWN (Level 3 only) ---
          this.spawnPoints.boss = { x: px, z: pz };
          this.grid[z][x] = 0;
          
        } else if (cell === 14) {
          // --- SKELETON SPAWN ---
          this.spawnPoints.enemies.push({ type: 'skeleton', x: px, z: pz, gridX: x, gridZ: z });
          this.grid[z][x] = 0;
          
        } else if (cell === 15) {
          // --- GARGOYLE SPAWN ---
          this.spawnPoints.enemies.push({ type: 'gargoyle', x: px, z: pz, gridX: x, gridZ: z });
          this.grid[z][x] = 0;
          
        } else if (cell === 16) {
          // --- HEALTH PICKUP ---
          this.spawnPoints.pickups.push({ type: 'health', x: px, z: pz, gridX: x, gridZ: z });
          this.grid[z][x] = 0;
          
        } else if (cell === 17) {
          // --- AMMO PICKUP ---
          this.spawnPoints.pickups.push({ type: 'ammo', x: px, z: pz, gridX: x, gridZ: z });
          this.grid[z][x] = 0;
          
        } else if (cell === 18) {
          // --- ARMOR PICKUP ---
          this.spawnPoints.pickups.push({ type: 'armor', x: px, z: pz, gridX: x, gridZ: z });
          this.grid[z][x] = 0;
        }
      }
    }
  }
  
  // Grid checks for physics and AI
  isCellSolid(x, z) {
    const gx = Math.round(x / this.cellSize);
    const gz = Math.round(z / this.cellSize);
    
    if (gx < 0 || gx >= this.width || gz < 0 || gz >= this.height) {
      return true; // Out of bounds is solid
    }
    
    const cellVal = this.grid[gz][gx];
    
    // Walls and closed doors are solid
    if (cellVal >= 1 && cellVal <= 4) return true;
    
    // Check if cell is a closed door
    if (cellVal === 10 || cellVal === 11) {
      const door = this.doors.find(d => d.gridX === gx && d.gridZ === gz);
      if (door && door.state !== 'open') {
        return true;
      }
    }
    
    return false;
  }
  
  getFloorHeight(x, z) {
    // Check if cell is lava, maybe sink player slightly
    const gx = Math.round(x / this.cellSize);
    const gz = Math.round(z / this.cellSize);
    if (gx >= 0 && gx < this.width && gz >= 0 && gz < this.height) {
      if (this.grid[gz][gx] === 13) {
        return -0.2; // player sinks a tiny bit in hot lava
      }
    }
    return 0; // standard floor is y = 0
  }
  
  getCeilingHeight(x, z) {
    return 3.0; // flat ceilings in our game
  }
  
  // Door activation / locking checks
  interactAt(x, z, controls) {
    const gx = Math.round(x / this.cellSize);
    const gz = Math.round(z / this.cellSize);
    
    if (gx < 0 || gx >= this.width || gz < 0 || gz >= this.height) return;
    
    const cellVal = this.grid[gz][gx];
    
    if (cellVal === 10 || cellVal === 11) {
      const door = this.doors.find(d => d.gridX === gx && d.gridZ === gz);
      if (door && door.state === 'closed') {
        if (door.isLocked) {
          // Check if player has the Golden Key
          const playerHasKey = document.getElementById('key-gold').classList.contains('key-active');
          if (playerHasKey) {
            door.isLocked = false;
            door.state = 'opening';
            this.audio.playDoorOpen();
            // Show HUD flash or status message
            this.showToast("UNLOCKED GATE");
          } else {
            this.audio.playEnemyHurt(); // short reject buzz sound
            this.showToast("REQUIRES KEY");
          }
        } else {
          door.state = 'opening';
          this.audio.playDoorOpen();
        }
      }
    }
  }
  
  spawnBossPortal(x, z) {
    if (this.bossPortalSpawned) return;
    this.bossPortalSpawned = true;
    
    // Spawn the exit portal in Level 3 Cathedral!
    const px = x;
    const pz = z;
    
    const gx = Math.round(x / this.cellSize);
    const gz = Math.round(z / this.cellSize);
    this.grid[gz][gx] = 12; // mark grid exit
    
    const portalGeo = new THREE.CylinderGeometry(0.8, 0.8, 2.2, 16, 1, true);
    const portalMat = new THREE.MeshBasicMaterial({
      color: 0x00ff66, // Green victory exit!
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      wireframe: true
    });
    this.portalMesh = new THREE.Mesh(portalGeo, portalMat);
    this.portalMesh.position.set(px, 1.1, pz);
    this.scene.add(this.portalMesh);
    
    this.audio.playPickup(); // celebratory chime
    this.showToast("VICTORY PORTAL SPANWED");
  }
  
  showToast(text) {
    const toast = document.getElementById('save-toast');
    toast.textContent = text;
    toast.classList.add('toast-active');
    setTimeout(() => {
      toast.classList.remove('toast-active');
    }, 2000);
  }
  
  update(deltaTime) {
    // 1. Animate sliding doors
    this.doors.forEach(door => {
      const speed = 2.0; // open speed
      if (door.state === 'opening') {
        door.yOffset += speed * deltaTime;
        if (door.yOffset >= 3.0) {
          door.yOffset = 3.0;
          door.state = 'open';
          
          // Auto close regular doors after 4 seconds
          if (this.grid[door.gridZ][door.gridX] === 11) {
            setTimeout(() => {
              if (door.state === 'open') {
                door.state = 'closing';
                this.audio.playDoorOpen();
              }
            }, 4000);
          }
        }
        door.mesh.position.y = door.initialY + door.yOffset;
      } else if (door.state === 'closing') {
        door.yOffset -= speed * deltaTime;
        if (door.yOffset <= 0.0) {
          door.yOffset = 0.0;
          door.state = 'closed';
        }
        door.mesh.position.y = door.initialY + door.yOffset;
      }
    });
    
    // 2. Swirl exit portal mesh if it exists
    if (this.portalMesh) {
      this.portalMesh.rotation.y += 1.5 * deltaTime;
      this.portalMesh.position.y = 1.1 + Math.sin(performance.now() * 0.003) * 0.08;
    }
    
    // 3. Animate procedural lava texture frames (low frame rate loop)
    const lavaFrame = Math.floor(performance.now() / 150) % 4;
    this.lavaTiles.forEach(tile => {
      // Re-generate texture frame and upload to GPU
      const newLavaTex = this.textureGenerator.generateLava(lavaFrame);
      tile.material.map.dispose();
      tile.material.map = newLavaTex;
      tile.material.needsUpdate = true;
    });
  }
}
