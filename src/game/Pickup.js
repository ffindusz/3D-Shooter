import * as THREE from 'three';

export class Pickup {
  constructor(type, x, z, scene, textureGenerator, levelManager) {
    this.type = type; // 'health', 'ammo', 'armor', 'key', 'weapon_unlock'
    this.scene = scene;
    this.textureGenerator = textureGenerator;
    this.levelManager = levelManager;
    
    this.baseY = 0.45; // float slightly above floor
    this.position = new THREE.Vector3(x, this.baseY, z);
    
    // Choose texture map based on type
    this.texture = null;
    this.setupTexture();
    
    // Setup Sprite billboard mesh
    const mat = new THREE.SpriteMaterial({ map: this.texture, transparent: true });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.position.copy(this.position);
    this.sprite.scale.set(0.8, 0.8, 1.0); // uniform size
    
    // Increase size for gold keys and weapon unlocks
    if (this.type === 'key' || this.type === 'weapon_unlock') {
      this.sprite.scale.set(1.0, 1.0, 1.0);
    }
    
    this.scene.add(this.sprite);
    this.isCollected = false;
    
    this.bobSeed = Math.random() * 100;
  }
  
  setupTexture() {
    switch (this.type) {
      case 'health':
        this.texture = this.textureGenerator.generateHealthPickup();
        break;
      case 'ammo':
        this.texture = this.textureGenerator.generateAmmoPickup();
        break;
      case 'armor':
        this.texture = this.textureGenerator.generateArmorPickup();
        break;
      case 'key':
        this.texture = this.textureGenerator.generateKeyPickup();
        break;
      case 'weapon_unlock':
        // Reuse the potion texture or generate a glowing shield/weapon
        this.texture = this.textureGenerator.generateArmorPickup(); // looks like a blue glowing shield
        break;
      default:
        this.texture = this.textureGenerator.generateHealthPickup();
    }
  }
  
  update(deltaTime, player) {
    if (this.isCollected) return;
    
    // 1. Floating animation (gentle sine wave bobbing)
    const time = performance.now() * 0.003;
    const bob = Math.sin(time + this.bobSeed) * 0.08;
    this.sprite.position.y = this.baseY + bob + this.levelManager.getFloorHeight(this.position.x, this.position.z);
    
    // 2. Distance check to player camera
    const dist = this.sprite.position.distanceTo(player.camera.position);
    if (dist < 0.8) {
      this.collect(player);
    }
  }
  
  collect(player) {
    this.isCollected = true;
    
    if (this.type === 'health') {
      player.heal(25);
      this.levelManager.showToast("+25 HEALTH");
    } else if (this.type === 'armor') {
      player.addArmor(50);
      this.levelManager.showToast("+50 ARMOR");
    } else if (this.type === 'ammo') {
      player.addAmmo('bolts', 15);
      player.addAmmo('mana', 8);
      this.levelManager.showToast("+AMMO CACHE");
    } else if (this.type === 'key') {
      player.acquireKey();
    } else if (this.type === 'weapon_unlock') {
      // Defeating boss unlocks all weapons!
      player.weaponsUnlocked[1] = true; // Unlock Crossbow
      player.weaponsUnlocked[2] = true; // Unlock Fire Staff
      player.addAmmo('bolts', 40);
      player.addAmmo('mana', 25);
      this.levelManager.showToast("UNLOCKED ALL WEAPONS!");
    }
    
    // Remove mesh from scene
    this.scene.remove(this.sprite);
  }
  
  clear() {
    this.scene.remove(this.sprite);
  }
}
