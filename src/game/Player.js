import * as THREE from 'three';

export class Player {
  constructor(camera, scene, audio, levelManager) {
    this.camera = camera;
    this.scene = scene;
    this.audio = audio;
    this.levelManager = levelManager;
    
    // Player Stats
    this.maxHealth = 100;
    this.health = 100;
    this.maxArmor = 100;
    this.armor = 0;
    
    // Inventory
    this.weaponsUnlocked = [true, false, false]; // Mace unlocked, Crossbow & Staff locked initially
    this.activeWeaponIndex = 0; // 0: Mace, 1: Crossbow, 2: Fire Staff
    
    this.ammo = {
      bolts: 20, // Crossbow ammo
      mana: 10   // Staff ammo
    };
    
    this.ammoMax = {
      bolts: 100,
      mana: 60
    };
    
    this.hasGoldKey = false;
    
    // Weapon attributes
    this.weaponNames = ["MACE", "CROSSBOW", "FIRE STAFF"];
    this.weaponCooldowns = [400, 750, 600]; // milliseconds
    this.lastFireTime = 0;
    
    // Current firing animation frame
    this.weaponAnimationFrame = 0;
    this.weaponAnimationTimer = null;
    
    // Projectiles list (for Fire Staff)
    this.projectiles = [];
    
    this.isDead = false;
    this.damageFlashTimer = 0;
  }
  
  reset() {
    this.health = 100;
    this.armor = 0;
    this.weaponsUnlocked = [true, false, false];
    this.activeWeaponIndex = 0;
    this.ammo.bolts = 20;
    this.ammo.mana = 10;
    this.hasGoldKey = false;
    this.isDead = false;
    this.projectiles.forEach(p => this.scene.remove(p.mesh));
    this.projectiles = [];
    
    // Update key overlay status
    const keyEl = document.getElementById('key-gold');
    keyEl.classList.remove('key-active');
    keyEl.classList.add('key-inactive');
  }
  
  selectWeapon(index) {
    if (this.isDead) return;
    if (index < 0 || index >= this.weaponsUnlocked.length) return;
    
    // Ensure weapon is unlocked
    if (this.weaponsUnlocked[index]) {
      this.activeWeaponIndex = index;
      this.weaponAnimationFrame = 0;
      this.audio.playEnemyHurt(); // short weapon click/switch sound
      this.updateHUD();
    }
  }
  
  shoot(enemiesList) {
    if (this.isDead) return;
    
    const now = performance.now();
    const cooldown = this.weaponCooldowns[this.activeWeaponIndex];
    if (now - this.lastFireTime < cooldown) return;
    
    // Check Ammo
    if (this.activeWeaponIndex === 1 && this.ammo.bolts <= 0) {
      this.audio.playEnemyHurt(); // click click (out of ammo buzz)
      return;
    }
    if (this.activeWeaponIndex === 2 && this.ammo.mana < 2) {
      this.audio.playEnemyHurt(); // out of ammo buzz
      return;
    }
    
    this.lastFireTime = now;
    this.animateWeapon();
    
    // Action based on weapon
    if (this.activeWeaponIndex === 0) {
      // Melee Swing (Mace)
      this.audio.playMaceSwing();
      this.fireMelee(enemiesList);
    } else if (this.activeWeaponIndex === 1) {
      // Crossbow Shotgun Spread
      this.ammo.bolts--;
      this.audio.playCrossbow();
      this.fireCrossbow(enemiesList);
    } else if (this.activeWeaponIndex === 2) {
      // Fire Staff projectile launcher
      this.ammo.mana -= 2;
      this.audio.playFireballLaunch();
      this.spawnFireball();
    }
    
    this.updateHUD();
  }
  
  animateWeapon() {
    // Basic 4 frame animation cycle: Idle (0) -> Fire (1) -> Action 1 (2) -> Action 2 (3) -> Idle (0)
    this.weaponAnimationFrame = 1;
    
    const frameRate = this.activeWeaponIndex === 0 ? 80 : 120; // frame duration in ms
    
    if (this.weaponAnimationTimer) clearInterval(this.weaponAnimationTimer);
    
    this.weaponAnimationTimer = setInterval(() => {
      this.weaponAnimationFrame++;
      if (this.weaponAnimationFrame >= 4) {
        this.weaponAnimationFrame = 0;
        clearInterval(this.weaponAnimationTimer);
      }
    }, frameRate);
  }
  
  fireMelee(enemies) {
    // Raycast from camera center
    const origin = this.camera.position.clone();
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    
    let closestEnemy = null;
    let closestDist = 2.2; // Maximum melee range (slightly longer than cell check)
    
    enemies.forEach(enemy => {
      if (enemy.isDead) return;
      
      // Calculate distance to enemy billboard
      const dist = origin.distanceTo(enemy.position);
      if (dist < closestDist) {
        // Line-of-sight angle check to see if enemy is in front of the camera
        const toEnemy = enemy.position.clone().sub(origin).normalize();
        const dot = dir.dot(toEnemy);
        
        if (dot > 0.8) { // Wide cone in front
          closestEnemy = enemy;
          closestDist = dist;
        }
      }
    });
    
    if (closestEnemy) {
      closestEnemy.takeDamage(35); // Heavy mace damage!
      this.flashScreen('rgba(255,255,255,0.2)', 0.08); // brief white hit flash
    }
  }
  
  fireCrossbow(enemies) {
    const origin = this.camera.position.clone();
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    
    // Crossbow shoots 5 bolts in a spread pattern
    const boltsCount = 5;
    const spread = 0.08; // cone angle in radians
    
    let hitSomething = false;
    
    for (let i = 0; i < boltsCount; i++) {
      // Calculate spread direction
      const spreadDir = forward.clone();
      spreadDir.x += (Math.random() - 0.5) * spread;
      spreadDir.y += (Math.random() - 0.5) * spread;
      spreadDir.normalize();
      
      // Find closest enemy intersecting this specific bolt raycast
      let closestEnemy = null;
      let closestDist = 15; // Max crossbow range
      
      enemies.forEach(enemy => {
        if (enemy.isDead) return;
        
        // Ray vs Sphere collision (approximate enemy billboard as sphere radius 0.6)
        const toEnemy = enemy.position.clone().sub(origin);
        const projection = toEnemy.dot(spreadDir);
        
        if (projection > 0) {
          const closestPointOnRay = spreadDir.clone().multiplyScalar(projection);
          const distToRay = toEnemy.distanceTo(closestPointOnRay);
          
          if (distToRay < 0.6 && projection < closestDist) {
            closestEnemy = enemy;
            closestDist = projection;
          }
        }
      });
      
      if (closestEnemy) {
        closestEnemy.takeDamage(16); // 16 damage per bolt. If multiple hit, massive damage!
        hitSomething = true;
      }
    }
    
    if (hitSomething) {
      this.flashScreen('rgba(255,255,255,0.15)', 0.08);
    }
  }
  
  spawnFireball() {
    const origin = this.camera.position.clone();
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    
    // Spawn projectile slightly in front of camera
    const spawnPos = origin.clone().add(forward.clone().multiplyScalar(0.5));
    
    // Sphere mesh with glowing texture
    const geo = new THREE.SphereGeometry(0.18, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(spawnPos);
    this.scene.add(mesh);
    
    // Add point light to illuminate corridor
    const light = new THREE.PointLight(0xff5500, 2.0, 5.0);
    mesh.add(light);
    
    this.projectiles.push({
      mesh: mesh,
      dir: forward,
      speed: 12.0, // Units per second
      light: light,
      lifeTime: 3.0 // Self-destruct timer
    });
  }
  
  takeDamage(amount) {
    if (this.isDead) return;
    
    // Armor absorption (70% of damage absorbed by armor if available)
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, Math.floor(amount * 0.7));
      this.armor -= absorbed;
      amount -= absorbed;
    }
    
    this.health = Math.max(0, this.health - amount);
    this.audio.playPlayerHurt();
    
    // Red damage flash
    this.flashScreen('rgba(139, 0, 0, 0.45)', 0.15);
    
    // Dynamic face/helmet UI updates immediately
    this.updateHUD();
    
    if (this.health <= 0) {
      this.die();
    }
  }
  
  heal(amount) {
    if (this.isDead) return;
    this.health = Math.min(this.maxHealth, this.health + amount);
    this.audio.playPickup();
    this.flashScreen('rgba(0, 255, 100, 0.15)', 0.15); // soft green flash
    this.updateHUD();
  }
  
  addArmor(amount) {
    if (this.isDead) return;
    this.armor = Math.min(this.maxArmor, this.armor + amount);
    this.audio.playPickup();
    this.flashScreen('rgba(51, 163, 255, 0.15)', 0.15); // soft blue flash
    this.updateHUD();
  }
  
  addAmmo(type, amount) {
    if (this.isDead) return;
    if (type === 'bolts') {
      this.ammo.bolts = Math.min(this.ammoMax.bolts, this.ammo.bolts + amount);
    } else if (type === 'mana') {
      this.ammo.mana = Math.min(this.ammoMax.mana, this.ammo.mana + amount);
    }
    this.audio.playPickup();
    this.flashScreen('rgba(255, 204, 0, 0.15)', 0.15); // soft yellow flash
    this.updateHUD();
  }
  
  acquireKey() {
    if (this.isDead) return;
    this.hasGoldKey = true;
    this.audio.playPickup();
    this.flashScreen('rgba(255, 204, 0, 0.3)', 0.2);
    
    // Update key HUD display icon to gold active
    const keyEl = document.getElementById('key-gold');
    keyEl.classList.remove('key-inactive');
    keyEl.classList.add('key-active');
    
    this.levelManager.showToast("ACQUIRED KEY");
  }
  
  flashScreen(colorStyle, maxOpacity) {
    const flash = document.getElementById('flash-overlay');
    flash.style.backgroundColor = colorStyle;
    flash.style.opacity = maxOpacity;
    
    // Quick fadeout
    if (this.damageFlashTimer) clearTimeout(this.damageFlashTimer);
    this.damageFlashTimer = setTimeout(() => {
      flash.style.opacity = 0;
    }, 150);
  }
  
  die() {
    this.isDead = true;
    // Dispatch custom game-over event
    document.dispatchEvent(new CustomEvent('player-died'));
  }
  
  updateHUD() {
    // 1. Numerical UI Stats
    document.getElementById('hud-health').textContent = this.health;
    document.getElementById('hud-armor').textContent = this.armor;
    
    const ammoCount = (this.activeWeaponIndex === 0) ? "--" : 
                      (this.activeWeaponIndex === 1 ? this.ammo.bolts : this.ammo.mana);
    document.getElementById('hud-ammo').textContent = ammoCount;
    document.getElementById('hud-weapon-name').textContent = this.weaponNames[this.activeWeaponIndex];
    
    // Update active color class highlights
    const ammoLabel = document.getElementById('hud-ammo-label');
    if (this.activeWeaponIndex === 0) {
      ammoLabel.textContent = "MELEE";
    } else {
      ammoLabel.textContent = "AMMO";
    }
  }
  
  update(deltaTime, textureGenerator, enemiesList) {
    if (this.isDead) return;
    
    // Update active portrait canvas
    const faceCanvas = document.getElementById('hud-face-canvas');
    if (faceCanvas) {
      textureGenerator.updateHUDPlayerFace(
        faceCanvas, 
        this.health, 
        (this.weaponAnimationFrame > 0)
      );
    }
    
    // Update Fireball Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.lifeTime -= deltaTime;
      
      // Calculate next position
      const prevPos = p.mesh.position.clone();
      const step = p.dir.clone().multiplyScalar(p.speed * deltaTime);
      p.mesh.position.add(step);
      
      let exploded = false;
      
      // 1. Bounding wall check (Level Manager solid cells)
      if (this.levelManager.isCellSolid(p.mesh.position.x, p.mesh.position.z)) {
        exploded = true;
      }
      
      // 2. Enemy closeness impact trigger
      if (!exploded) {
        for (let j = 0; j < enemiesList.length; j++) {
          const enemy = enemiesList[j];
          if (enemy.isDead) continue;
          
          const dist = p.mesh.position.distanceTo(enemy.position);
          if (dist < 0.7) { // Direct hit on enemy sphere!
            exploded = true;
            break;
          }
        }
      }
      
      // 3. Lifetime decay
      if (p.lifeTime <= 0) {
        exploded = true;
      }
      
      if (exploded) {
        // Trigger Splash Damage Explosion!
        this.audio.playExplosion();
        this.flashScreen('rgba(255, 100, 0, 0.25)', 0.1);
        
        // Splash damage: loop all enemies and apply damage based on distance
        const explosionRadius = 3.5;
        enemiesList.forEach(enemy => {
          if (enemy.isDead) return;
          const dist = p.mesh.position.distanceTo(enemy.position);
          if (dist < explosionRadius) {
            // Linear damage decay: max 65, down to 0 at edge
            const damage = Math.round(65 * (1 - dist / explosionRadius));
            if (damage > 5) {
              enemy.takeDamage(damage);
            }
          }
        });
        
        // Remove projectile mesh & light
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
    
    // Check lava damage periodic tick
    const gx = Math.round(this.camera.position.x / this.levelManager.cellSize);
    const gz = Math.round(this.camera.position.z / this.levelManager.cellSize);
    if (gx >= 0 && gx < this.levelManager.width && gz >= 0 && gz < this.levelManager.height) {
      if (this.levelManager.grid[gz][gx] === 13) { // inside lava cell
        // Damage 5 HP every 0.6 seconds
        const now = performance.now();
        if (!this.lastLavaTick || now - this.lastLavaTick > 600) {
          this.lastLavaTick = now;
          this.takeDamage(8);
        }
      }
    }
  }
}
