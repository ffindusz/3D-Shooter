import * as THREE from 'three';
import { Pickup } from './Pickup.js';

export class Enemy {
  constructor(type, x, z, scene, textureGenerator, audio, levelManager, player, allEnemiesList, allPickupsList) {
    this.type = type; // 'skeleton', 'gargoyle', 'boss'
    this.scene = scene;
    this.textureGenerator = textureGenerator;
    this.audio = audio;
    this.levelManager = levelManager;
    this.player = player;
    this.allEnemies = allEnemiesList;
    this.allPickups = allPickupsList;
    
    // Stats based on enemy type
    this.setupStats();
    
    // Coordinates
    this.position = new THREE.Vector3(x, this.baseY, z);
    
    // AI State
    this.state = 'idle'; // 'idle', 'chase', 'attack', 'hurt', 'dead'
    this.stateTimer = 0;
    this.lastAttackTime = 0;
    this.animFrame = 0;
    this.animTimer = 0;
    
    // Pre-cache texture variations to prevent runtime canvas redraws
    this.textures = {};
    this.precacheTextures();
    
    // Setup Sprite billboard mesh
    const mat = new THREE.SpriteMaterial({ map: this.textures['walk_0'] });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.position.copy(this.position);
    this.sprite.scale.set(this.scaleW, this.scaleH, 1.0);
    this.scene.add(this.sprite);
    
    this.isDead = false;
    
    // Projectiles spawned by this enemy
    this.projectiles = [];
  }
  
  setupStats() {
    if (this.type === 'skeleton') {
      this.hp = 60;
      this.speed = 1.8;
      this.attackRange = 1.6; // Melee swing
      this.cooldown = 1500;
      this.scaleW = 1.6;
      this.scaleH = 1.6;
      this.baseY = 0.8; // height off ground
      this.damage = 12;
    } else if (this.type === 'gargoyle') {
      this.hp = 45;
      this.speed = 2.4;
      this.attackRange = 8.0; // Ranged fireball
      this.cooldown = 2200;
      this.scaleW = 1.4;
      this.scaleH = 1.4;
      this.baseY = 1.4; // flies/hovers higher
      this.damage = 8;
    } else if (this.type === 'boss') {
      this.hp = 600; // Heavy boss health
      this.speed = 1.5;
      this.attackRange = 10.0;
      this.cooldown = 1000; // rapid fire!
      this.scaleW = 3.2; // Giant boss
      this.scaleH = 3.2;
      this.baseY = 1.6;
      this.damage = 15;
      
      // Boss special ability: summon minor skeletons
      this.lastSummonTime = 0;
      
      // Enable Boss Health bar on HUD
      document.getElementById('boss-health-container').classList.remove('hidden');
      this.updateBossHealthBar();
    }
  }
  
  precacheTextures() {
    if (this.type === 'skeleton') {
      this.textures['walk_0'] = this.textureGenerator.generateSkeletonSprite('walk', 0);
      this.textures['walk_1'] = this.textureGenerator.generateSkeletonSprite('walk', 1);
      this.textures['attack_0'] = this.textureGenerator.generateSkeletonSprite('attack', 0);
      this.textures['hurt_0'] = this.textureGenerator.generateSkeletonSprite('hurt', 0);
      this.textures['dead_0'] = this.textureGenerator.generateSkeletonSprite('dead', 0);
    } else if (this.type === 'gargoyle') {
      this.textures['walk_0'] = this.textureGenerator.generateGargoyleSprite('walk', 0);
      this.textures['walk_1'] = this.textureGenerator.generateGargoyleSprite('walk', 1);
      this.textures['attack_0'] = this.textureGenerator.generateGargoyleSprite('attack', 0);
      this.textures['hurt_0'] = this.textureGenerator.generateGargoyleSprite('hurt', 0);
      this.textures['dead_0'] = this.textureGenerator.generateGargoyleSprite('dead', 0);
    } else if (this.type === 'boss') {
      this.textures['walk_0'] = this.textureGenerator.generateBossSprite('walk', 0);
      this.textures['walk_1'] = this.textureGenerator.generateBossSprite('walk', 1);
      this.textures['attack_0'] = this.textureGenerator.generateBossSprite('attack', 0);
      this.textures['hurt_0'] = this.textureGenerator.generateBossSprite('hurt', 0);
      this.textures['dead_0'] = this.textureGenerator.generateBossSprite('dead', 0);
    }
  }
  
  setSpriteMap(key) {
    if (this.sprite.material.map !== this.textures[key]) {
      this.sprite.material.map = this.textures[key];
      this.sprite.material.needsUpdate = true;
    }
  }
  
  takeDamage(amount) {
    if (this.isDead) return;
    
    this.hp -= amount;
    this.audio.playEnemyHurt();
    
    if (this.type === 'boss') {
      this.updateBossHealthBar();
    }
    
    if (this.hp <= 0) {
      this.die();
    } else {
      // Switch to hurt state briefly (250ms stun)
      this.state = 'hurt';
      this.stateTimer = performance.now();
      this.setSpriteMap('hurt_0');
    }
  }
  
  updateBossHealthBar() {
    const pct = Math.max(0, (this.hp / 600) * 100);
    document.getElementById('boss-health-bar').style.width = `${pct}%`;
  }
  
  die() {
    this.isDead = true;
    this.state = 'dead';
    this.setSpriteMap('dead_0');
    this.audio.playEnemyDeath();
    
    if (this.type === 'boss') {
      document.getElementById('boss-health-container').classList.add('hidden');
      // Spawn Level 3 Exit Portal!
      this.levelManager.spawnBossPortal(this.position.x, this.position.z);
    }
    
    // Spawn drop pickup after death
    this.spawnDrop();
  }
  
  spawnDrop() {
    // Skeletons drop arrows, gargoyles drop potions, boss drops weapons!
    let dropType = null;
    
    if (this.type === 'skeleton') {
      const roll = Math.random();
      if (roll < 0.35) dropType = 'ammo';
      else if (roll < 0.60) dropType = 'armor';
    } else if (this.type === 'gargoyle') {
      const roll = Math.random();
      if (roll < 0.4) dropType = 'health';
      else if (roll < 0.6) dropType = 'ammo';
    } else if (this.type === 'boss') {
      // Drops a powerful weapon (unlock Fire Staff and Crossbow if locked)
      dropType = 'weapon_unlock';
    }
    
    if (dropType) {
      // Create pickup entity on next tick
      setTimeout(() => {
        const item = new Pickup(
          dropType,
          this.position.x,
          this.position.z,
          this.scene,
          this.textureGenerator,
          this.levelManager
        );
        // Special tag for weapon drops
        if (dropType === 'weapon_unlock') {
          item.isWeaponUnlock = true;
        }
        this.allPickups.push(item);
      }, 300);
    }
  }
  
  update(deltaTime, playerPos) {
    // 1. Update project objects spawned by this enemy
    this.updateProjectiles(deltaTime);
    
    if (this.isDead) return;
    
    const now = performance.now();
    const distToPlayer = this.position.distanceTo(playerPos);
    
    // AI State Machine Logic
    if (this.state === 'idle') {
      // Check for line of sight and close range to trigger chase
      if (distToPlayer < 14.0) {
        // Simple raycast obstacle test (check if a straight line hits a wall)
        if (!this.checkWallBetweenPoints(this.position, playerPos)) {
          this.state = 'chase';
        }
      }
      this.setSpriteMap('walk_0');
      
    } else if (this.state === 'hurt') {
      // Stun recovery
      if (now - this.stateTimer > 250) {
        this.state = 'chase';
      }
      
    } else if (this.state === 'chase') {
      // Run walk frame animation
      this.animTimer += deltaTime;
      if (this.animTimer > 0.25) {
        this.animTimer = 0;
        this.animFrame = (this.animFrame + 1) % 2;
        this.setSpriteMap(`walk_${this.animFrame}`);
      }
      
      // Move towards player
      const dir = playerPos.clone().sub(this.position);
      dir.y = 0; // lock vertical movement
      dir.normalize();
      
      const step = dir.multiplyScalar(this.speed * deltaTime);
      const nextX = this.position.x + step.x;
      const nextZ = this.position.z + step.z;
      
      // Collision test for enemy pathing so they don't clip through walls
      if (!this.levelManager.isCellSolid(nextX, this.position.z)) {
        this.position.x = nextX;
      }
      if (!this.levelManager.isCellSolid(this.position.x, nextZ)) {
        this.position.z = nextZ;
      }
      
      // Vertically position
      this.position.y = this.baseY + this.levelManager.getFloorHeight(this.position.x, this.position.z);
      this.sprite.position.copy(this.position);
      
      // Check if within attack range
      if (distToPlayer <= this.attackRange) {
        // Line of sight check before attacking
        if (!this.checkWallBetweenPoints(this.position, playerPos)) {
          this.state = 'attack';
          this.lastAttackTime = now;
        }
      }
      
      // Boss special summoning logic (summons a skeleton every 9 seconds if player in room)
      if (this.type === 'boss' && now - this.lastSummonTime > 9000) {
        this.lastSummonTime = now;
        this.summonSkeleton();
      }
      
    } else if (this.state === 'attack') {
      this.setSpriteMap('attack_0');
      
      // Attack execution
      if (now - this.lastAttackTime > 500) { // short delay for attack action
        if (distToPlayer <= this.attackRange + 0.5) {
          // Verify player still has line of sight
          if (!this.checkWallBetweenPoints(this.position, playerPos)) {
            this.executeAttack();
          }
        }
        this.state = 'chase'; // return to chase
        this.lastAttackTime = now + this.cooldown; // pad with cooldown
      }
    }
  }
  
  executeAttack() {
    if (this.type === 'skeleton') {
      // Melee strike player directly
      this.player.takeDamage(this.damage);
    } else if (this.type === 'gargoyle') {
      // Shoot flying fireball projectile
      this.shootFireball(0xff00ff, 'gargoyle');
    } else if (this.type === 'boss') {
      // Shoot massive high-speed green bolt
      this.shootFireball(0x00ff66, 'boss');
      
      // Double shot spread for boss
      setTimeout(() => {
        if (!this.isDead) this.shootFireball(0x00ff66, 'boss');
      }, 250);
    }
  }
  
  shootFireball(color, shooterType) {
    const origin = this.position.clone();
    origin.y = this.baseY; // height of fire center
    
    // Shoot direction (straight towards player camera)
    const target = this.player.camera.position.clone();
    const dir = target.sub(origin).normalize();
    
    const geo = new THREE.SphereGeometry(0.15, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color: color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(origin);
    this.scene.add(mesh);
    
    const light = new THREE.PointLight(color, 1.0, 3.0);
    mesh.add(light);
    
    this.projectiles.push({
      mesh: mesh,
      dir: dir,
      speed: shooterType === 'boss' ? 8.5 : 6.0,
      light: light,
      lifeTime: 4.0
    });
    
    this.audio.playMaceSwing(); // twang projectile sound
  }
  
  updateProjectiles(deltaTime) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.lifeTime -= deltaTime;
      
      // Advance projectile
      const step = p.dir.clone().multiplyScalar(p.speed * deltaTime);
      p.mesh.position.add(step);
      
      let exploded = false;
      
      // Bounding wall check
      if (this.levelManager.isCellSolid(p.mesh.position.x, p.mesh.position.z)) {
        exploded = true;
      }
      
      // Player collision check
      if (!exploded) {
        const distToPlayer = p.mesh.position.distanceTo(this.player.camera.position);
        if (distToPlayer < 0.6) { // direct hit on player
          exploded = true;
          this.player.takeDamage(this.damage);
        }
      }
      
      if (p.lifeTime <= 0) {
        exploded = true;
      }
      
      if (exploded) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }
  
  summonSkeleton() {
    this.audio.playEnemyDeath(); // growl roar
    this.levelManager.showToast("LICH SUMMONS skeleton!");
    
    // Spawn 2 skeletons around the boss position
    const summonOffsets = [
      { x: -2, z: 2 },
      { x: 2, z: -2 }
    ];
    
    summonOffsets.forEach(offset => {
      const sx = this.position.x + offset.x;
      const sz = this.position.z + offset.z;
      
      // Make sure we aren't solid wall
      if (!this.levelManager.isCellSolid(sx, sz)) {
        const skel = new Enemy(
          'skeleton',
          sx,
          sz,
          this.scene,
          this.textureGenerator,
          this.audio,
          this.levelManager,
          this.player,
          this.allEnemies,
          this.allPickups
        );
        skel.state = 'chase'; // immediately chase
        this.allEnemies.push(skel);
      }
    });
  }
  
  checkWallBetweenPoints(p1, p2) {
    // Simple line checker: increments steps along vector and tests grid cell solids
    const steps = 8;
    const vec = p2.clone().sub(p1);
    const stepSize = 1.0 / steps;
    
    for (let i = 1; i < steps; i++) {
      const checkPt = p1.clone().add(vec.clone().multiplyScalar(i * stepSize));
      if (this.levelManager.isCellSolid(checkPt.x, checkPt.z)) {
        return true; // Wall blocks view!
      }
    }
    
    return false;
  }
  
  clear() {
    this.scene.remove(this.sprite);
    this.projectiles.forEach(p => this.scene.remove(p.mesh));
    this.projectiles = [];
  }
}
