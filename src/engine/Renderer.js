import * as THREE from 'three';

export class Renderer {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.width = 640; // Downscaled retro resolution width
    this.height = 360; // Downscaled retro resolution height
    
    // 1. Setup Scene
    this.scene = new THREE.Scene();
    
    // Dark gothic atmosphere: Black fog that rolls in close
    this.scene.background = new THREE.Color(0x0a0605);
    this.scene.fog = new THREE.FogExp2(0x0a0605, 0.08); // Thick dark fog
    
    // 2. Setup Camera
    this.camera = new THREE.PerspectiveCamera(75, this.width / this.height, 0.1, 100);
    this.scene.add(this.camera); // Add camera to scene to attach weapons/lights to it if needed
    
    // 3. Setup WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
    this.renderer.setSize(this.width, this.height, false); // Do not update style, style is stretched by CSS
    
    // Set pixelated filters on renderer canvas to look crisp
    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.imageRendering = 'pixelated';
    
    this.container.appendChild(canvas);
    
    // 4. Setup Lighting
    this.setupLighting();
    
    // 5. Handle Resize (keeps aspect ratio locked to 16:9, upscaled)
    window.addEventListener('resize', () => this.onWindowResize());
    this.onWindowResize(); // Initial resize call
    
    // Torch flickering tracking
    this.torches = [];
  }
  
  setupLighting() {
    // Spooky low ambient light
    this.ambientLight = new THREE.AmbientLight(0x22110b, 0.6);
    this.scene.add(this.ambientLight);
    
    // Subtle direction light (moonlight)
    this.dirLight = new THREE.DirectionalLight(0x3d4b66, 0.3);
    this.dirLight.position.set(5, 10, 2);
    this.scene.add(this.dirLight);
  }
  
  addTorch(x, y, z, color = 0xff5500, intensity = 1.5, distance = 8) {
    const pointLight = new THREE.PointLight(color, intensity, distance);
    pointLight.position.set(x, y, z);
    this.scene.add(pointLight);
    
    this.torches.push({
      light: pointLight,
      baseIntensity: intensity,
      seed: Math.random() * 100
    });
    
    return pointLight;
  }
  
  clearTorches() {
    this.torches.forEach(t => {
      this.scene.remove(t.light);
      t.light.dispose();
    });
    this.torches = [];
  }
  
  update(time) {
    // 1. Update torch lights (flicker animation)
    this.torches.forEach(t => {
      // Noise-like flicker based on sine waves
      const noise = Math.sin(time * 12 + t.seed) * 0.15 + 
                    Math.sin(time * 25 + t.seed * 2) * 0.08 +
                    Math.cos(time * 6 + t.seed * 3) * 0.05;
      t.light.intensity = t.baseIntensity + noise;
    });
  }
  
  render() {
    this.renderer.render(this.scene, this.camera);
  }
  
  onWindowResize() {
    // Just enforce stretching of canvas, the internal buffer stays 640x360
    // This maintains the retro pixel aspect ratio perfectly!
    const containerWidth = this.container.clientWidth;
    const containerHeight = this.container.clientHeight;
    const aspect = this.width / this.height;
    
    // Fit canvas in container preserving aspect ratio
    let newWidth = containerWidth;
    let newHeight = containerWidth / aspect;
    
    if (newHeight > containerHeight) {
      newHeight = containerHeight;
      newWidth = containerHeight * aspect;
    }
    
    const canvas = this.renderer.domElement;
    canvas.style.width = `${newWidth}px`;
    canvas.style.height = `${newHeight}px`;
  }
}
