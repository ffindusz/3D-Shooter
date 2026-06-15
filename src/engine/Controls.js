import * as THREE from 'three';

export class Controls {
  constructor(camera, domElement, levelManager) {
    this.camera = camera;
    this.domElement = domElement;
    this.levelManager = levelManager;
    
    // Player movement stats
    this.velocity = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.position = new THREE.Vector3(2, 0.8, 2); // Initial default position, level spawns will override this
    
    this.playerHeight = 0.8;
    this.playerRadius = 0.35;
    this.speed = 5.0; // Units per second
    this.gravity = 18.0; // Gravity acceleration
    this.jumpForce = 6.0; // Jump impulse
    
    this.isGrounded = false;
    this.yaw = 0;
    this.pitch = 0;

    // FPS cameras must use YXZ order: yaw around world-Y first, then pitch
    // around local-X. The default XYZ order makes the horizon roll/tilt when
    // looking around while turning.
    this.camera.rotation.order = 'YXZ';
    
    // Input state
    this.keys = {
      w: false,
      a: false,
      s: false,
      d: false,
      space: false,
      e: false
    };
    
    this.isLocked = false;
    this.fallbackActive = false;
    this.setupEvents();
  }

  get inputActive() {
    return this.isLocked || this.fallbackActive;
  }

  enableFallback() {
    this.fallbackActive = true;
  }

  disableFallback() {
    this.fallbackActive = false;
    Object.keys(this.keys).forEach(key => {
      this.keys[key] = false;
    });
  }
  
  setupEvents() {
    // 1. Mouse Click to lock pointer
    this.domElement.addEventListener('click', () => {
      if (!this.inputActive) {
        this.domElement.requestPointerLock()?.catch(() => {
          this.enableFallback();
        });
      }
    });
    
    // 2. Pointer lock change state
    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.domElement;
      
      // Fire custom events for UI pausing/resuming
      if (this.isLocked) {
        this.fallbackActive = false;
        document.dispatchEvent(new CustomEvent('game-resume'));
      } else if (!this.fallbackActive) {
        document.dispatchEvent(new CustomEvent('game-pause'));
      }
    });
    
    // 3. Mouse look
    document.addEventListener('mousemove', (e) => {
      if (!this.isLocked) return;
      
      const sensitivity = 0.0025;
      this.yaw -= e.movementX * sensitivity;
      this.pitch -= e.movementY * sensitivity;
      
      // Clamp pitch to prevent flipping upside down (-85 to +85 degrees)
      const maxPitch = Math.PI / 2 - 0.05;
      this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
      
      // Update camera rotation (YXZ order keeps the horizon level)
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = 0;
    });
    
    // 4. Keyboard inputs
    window.addEventListener('keydown', (e) => {
      this.handleKey(e.code, true);
    });
    
    window.addEventListener('keyup', (e) => {
      this.handleKey(e.code, false);
    });
  }
  
  handleKey(code, isPressed) {
    if (!this.inputActive) return;
    
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.w = isPressed;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.s = isPressed;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.a = isPressed;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.d = isPressed;
        break;
      case 'Space':
        this.keys.space = isPressed;
        break;
      case 'KeyE':
        // Only trigger once on keydown
        if (isPressed && !this.keys.e) {
          this.triggerInteraction();
        }
        this.keys.e = isPressed;
        break;
    }
  }
  
  setPosition(x, y, z, yaw = 0) {
    this.position.set(x, y, z);
    this.camera.position.copy(this.position);
    this.yaw = yaw;
    this.pitch = 0;
    this.camera.rotation.set(0, yaw, 0);
    this.velocity.set(0, 0, 0);
  }
  
  update(deltaTime) {
    if (!this.inputActive) return;
    
    // Cap deltaTime to avoid massive steps through walls
    deltaTime = Math.min(deltaTime, 0.05);
    
    // --- Gravity and Vertical Movement ---
    if (!this.isGrounded) {
      this.velocity.y -= this.gravity * deltaTime;
    }
    
    // --- Horizontal Movement Vectors ---
    const moveX = (this.keys.d ? 1 : 0) - (this.keys.a ? 1 : 0);
    // Camera looks down -Z, so forward (W) must be -Z, backward (S) +Z.
    const moveZ = (this.keys.s ? 1 : 0) - (this.keys.w ? 1 : 0);
    
    this.direction.set(moveX, 0, moveZ).normalize();
    
    // Apply camera rotation (yaw only) to movement direction
    this.direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    
    // Calculate target velocity
    const currentSpeed = this.speed;
    const targetVelocityX = this.direction.x * currentSpeed;
    const targetVelocityZ = this.direction.z * currentSpeed;
    
    // Smooth horizontal deceleration / acceleration
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVelocityX, deltaTime * 15);
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVelocityZ, deltaTime * 15);
    
    // Jump trigger
    if (this.keys.space && this.isGrounded) {
      this.velocity.y = this.jumpForce;
      this.isGrounded = false;
      // Play a tiny camera bump
      this.camera.position.y += 0.05;
    }
    
    // --- Collision & Position Updates ---
    
    // 1. Vertical Movement (Gravity & Floor/Ceiling collision)
    const nextY = this.position.y + this.velocity.y * deltaTime;
    const floorHeight = this.levelManager.getFloorHeight(this.position.x, this.position.z);
    
    if (nextY <= floorHeight + this.playerHeight) {
      // Ground hit
      this.position.y = floorHeight + this.playerHeight;
      this.velocity.y = 0;
      this.isGrounded = true;
    } else {
      // Free falling
      this.position.y = nextY;
      this.isGrounded = false;
      
      // Ceiling hit (cap height to map ceiling, usually 2.5 or 3.0)
      const ceilingHeight = this.levelManager.getCeilingHeight(this.position.x, this.position.z);
      if (this.position.y > ceilingHeight - 0.2) {
        this.position.y = ceilingHeight - 0.2;
        this.velocity.y = -0.5; // bounce down
      }
    }
    
    // 2. Horizontal Movement with Wall Sliding Collision
    const deltaX = this.velocity.x * deltaTime;
    const deltaZ = this.velocity.z * deltaTime;
    
    const nextX = this.position.x + deltaX;
    const nextZ = this.position.z + deltaZ;
    
    // Test X movement individually (enables sliding along walls)
    if (!this.checkWallCollision(nextX, this.position.z)) {
      this.position.x = nextX;
    } else {
      this.velocity.x = 0; // stop X velocity on wall hit
    }
    
    // Test Z movement individually
    if (!this.checkWallCollision(this.position.x, nextZ)) {
      this.position.z = nextZ;
    } else {
      this.velocity.z = 0; // stop Z velocity on wall hit
    }
    
    // Update camera position to follow player position
    // Add a subtle head bob when moving
    let bob = 0;
    if (this.isGrounded && (Math.abs(this.velocity.x) > 0.1 || Math.abs(this.velocity.z) > 0.1)) {
      const bobFreq = 12;
      const bobAmp = 0.04;
      bob = Math.sin(performance.now() * 0.001 * bobFreq) * bobAmp;
    }
    
    this.camera.position.set(
      this.position.x,
      this.position.y + bob,
      this.position.z
    );
  }
  
  checkWallCollision(x, z) {
    // Check circular player bounding box against grid cells in level manager
    // Check a few points around the circle
    const angles = [0, Math.PI/4, Math.PI/2, 3*Math.PI/4, Math.PI, 5*Math.PI/4, 3*Math.PI/2, 7*Math.PI/4];
    
    for (let i = 0; i < angles.length; i++) {
      const px = x + Math.cos(angles[i]) * this.playerRadius;
      const pz = z + Math.sin(angles[i]) * this.playerRadius;
      
      if (this.levelManager.isCellSolid(px, pz)) {
        return true;
      }
    }
    
    return false;
  }
  
  triggerInteraction() {
    // Fire a raycast straight ahead to see if player is looking at an interactable door
    // Max interaction distance is 2.5 units
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    
    const rayTargetX = this.position.x + forward.x * 2.5;
    const rayTargetZ = this.position.z + forward.z * 2.5;
    
    // Try to trigger interaction in LevelManager (for doors, levers, teleporters)
    this.levelManager.interactAt(rayTargetX, rayTargetZ, this);
  }
}
