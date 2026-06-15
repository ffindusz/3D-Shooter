import './style.css'
import { Renderer } from './engine/Renderer.js'
import { Controls } from './engine/Controls.js'
import { TextureGenerator } from './engine/TextureGenerator.js'
import { Audio } from './engine/Audio.js'
import { LevelManager } from './game/LevelManager.js'
import { Player } from './game/Player.js'
import { Enemy } from './game/Enemy.js'
import { Pickup } from './game/Pickup.js'

const SAVE_KEY = 'gothic-slayer-save-v1'

class Game {
  constructor() {
    this.renderer = new Renderer('canvas-container')
    this.textureGenerator = new TextureGenerator()
    this.audio = new Audio()
    this.levelManager = new LevelManager(
      this.renderer.scene,
      this.textureGenerator,
      this.audio
    )
    this.controls = new Controls(
      this.renderer.camera,
      this.renderer.renderer.domElement,
      this.levelManager
    )
    this.player = new Player(
      this.renderer.camera,
      this.renderer.scene,
      this.audio,
      this.levelManager
    )

    this.enemies = []
    this.pickups = []
    this.elapsed = 0
    this.lastFrameTime = performance.now()
    this.gameState = 'title'
    this.pendingSaveState = null
    this.lastPortalCheck = 0

    this.cacheDom()
    this.bindUi()
    this.bindInput()
    this.updateLoadButtons()
    this.player.updateHUD()
    this.textureGenerator.updateHUDPlayerFace(this.faceCanvas, 100, false)
    this.showScreen('screen-title')

    this.animate()
  }

  cacheDom() {
    this.overlay = document.getElementById('ui-overlay')
    this.screens = [...document.querySelectorAll('.menu-screen')]
    this.weaponCanvas = document.getElementById('weapon-canvas')
    this.faceCanvas = document.getElementById('hud-face-canvas')
    this.levelName = document.getElementById('hud-level-name')
    this.loadButtons = [
      document.getElementById('btn-load-game'),
      document.getElementById('btn-pause-load-game'),
      document.getElementById('btn-death-load-game')
    ]
    this.volumeSlider = document.getElementById('slider-volume')
  }

  bindUi() {
    this.onClick('btn-new-game', () => this.startNewGame())
    this.onClick('btn-load-game', () => this.loadGame())
    this.onClick('btn-controls', () => this.showScreen('screen-controls'))
    this.onClick('btn-controls-back', () => this.showScreen('screen-title'))
    this.onClick('btn-resume', () => this.resumeGame())
    this.onClick('btn-save-game', () => this.saveGame())
    this.onClick('btn-pause-load-game', () => this.loadGame())
    this.onClick('btn-quit', () => this.quitToTitle())
    this.onClick('btn-respawn', () => this.respawn())
    this.onClick('btn-death-load-game', () => this.loadGame())
    this.onClick('btn-death-quit', () => this.quitToTitle())
    this.onClick('btn-victory-restart', () => this.startNewGame())
    this.onClick('btn-victory-quit', () => this.quitToTitle())

    this.volumeSlider.addEventListener('input', (event) => {
      this.audio.setVolume(Number(event.target.value) / 100)
    })

    document.addEventListener('game-pause', () => {
      if (this.gameState === 'playing') this.pauseGame()
    })
    document.addEventListener('player-died', () => this.gameOver())
  }

  bindInput() {
    document.addEventListener('mousedown', (event) => {
      if (event.button !== 0) return
      if (this.gameState !== 'playing' || !this.controls.inputActive) return
      this.player.shoot(this.enemies)
    })

    window.addEventListener('keydown', (event) => {
      if (event.code === 'Escape' && this.gameState === 'playing') {
        event.preventDefault()
        this.pauseGame()
        return
      }

      if (event.code === 'F5') {
        event.preventDefault()
        if (this.gameState === 'playing' || this.gameState === 'paused') {
          this.saveGame()
        }
        return
      }

      if (event.code === 'F9') {
        event.preventDefault()
        if (this.hasSave()) this.loadGame()
        return
      }

      if (this.gameState !== 'playing') return
      if (event.code === 'Digit1') this.player.selectWeapon(0)
      if (event.code === 'Digit2') this.player.selectWeapon(1)
      if (event.code === 'Digit3') this.player.selectWeapon(2)
    })
  }

  onClick(id, callback) {
    document.getElementById(id).addEventListener('click', callback)
  }

  startNewGame() {
    this.pendingSaveState = null
    this.player.reset()
    this.loadLevel(0)
    this.enterPlayingState()
  }

  loadLevel(index, savedState = null) {
    this.clearEntities()
    this.levelManager.loadLevel(index)
    this.setLevelName(index)

    const spawn = this.levelManager.spawnPoints.player
    this.controls.setPosition(spawn.x, 0.8, spawn.z, 0)

    this.spawnPickups()
    this.spawnEnemies()

    if (savedState) {
      this.applyPlayerState(savedState)
    }

    this.player.updateHUD()
  }

  spawnEnemies() {
    this.levelManager.spawnPoints.enemies.forEach((spawn) => {
      this.enemies.push(new Enemy(
        spawn.type,
        spawn.x,
        spawn.z,
        this.renderer.scene,
        this.textureGenerator,
        this.audio,
        this.levelManager,
        this.player,
        this.enemies,
        this.pickups
      ))
    })

    const bossSpawn = this.levelManager.spawnPoints.boss
    if (bossSpawn) {
      this.enemies.push(new Enemy(
        'boss',
        bossSpawn.x,
        bossSpawn.z,
        this.renderer.scene,
        this.textureGenerator,
        this.audio,
        this.levelManager,
        this.player,
        this.enemies,
        this.pickups
      ))
    } else {
      document.getElementById('boss-health-container').classList.add('hidden')
    }
  }

  spawnPickups() {
    this.levelManager.spawnPoints.pickups.forEach((spawn) => {
      this.pickups.push(new Pickup(
        spawn.type,
        spawn.x,
        spawn.z,
        this.renderer.scene,
        this.textureGenerator,
        this.levelManager
      ))
    })
  }

  clearEntities() {
    this.enemies.forEach((enemy) => enemy.clear())
    this.pickups.forEach((pickup) => pickup.clear())
    this.player.projectiles.forEach((projectile) => {
      this.renderer.scene.remove(projectile.mesh)
    })
    this.enemies = []
    this.pickups = []
    this.player.projectiles = []
    document.getElementById('boss-health-container').classList.add('hidden')
  }

  enterPlayingState() {
    this.gameState = 'playing'
    this.hideOverlay()
    this.renderer.renderer.domElement.focus()
    const lockRequest = this.renderer.renderer.domElement.requestPointerLock?.()
    lockRequest?.catch(() => {
      if (this.gameState === 'playing') {
        this.controls.enableFallback()
        this.levelManager.showToast('KEYBOARD MODE')
      }
    })
  }

  pauseGame() {
    if (this.gameState !== 'playing') return
    this.gameState = 'paused'
    this.controls.disableFallback()
    document.exitPointerLock?.()
    this.showScreen('screen-pause')
  }

  resumeGame() {
    if (this.gameState !== 'paused') return
    this.enterPlayingState()
  }

  gameOver() {
    this.gameState = 'game-over'
    this.controls.disableFallback()
    document.exitPointerLock?.()
    this.showScreen('screen-game-over')
  }

  victory() {
    this.gameState = 'victory'
    this.controls.disableFallback()
    document.exitPointerLock?.()
    this.showScreen('screen-victory')
  }

  quitToTitle() {
    this.gameState = 'title'
    this.controls.disableFallback()
    document.exitPointerLock?.()
    this.clearEntities()
    this.showScreen('screen-title')
    this.updateLoadButtons()
  }

  respawn() {
    this.player.reset()
    this.loadLevel(this.levelManager.currentLevelIndex)
    this.enterPlayingState()
  }

  showScreen(activeId) {
    this.overlay.classList.add('overlay-active')
    this.screens.forEach((screen) => {
      screen.classList.toggle('active', screen.id === activeId)
      screen.classList.toggle('hidden', screen.id !== activeId)
    })
  }

  hideOverlay() {
    this.overlay.classList.remove('overlay-active')
    this.screens.forEach((screen) => {
      screen.classList.remove('active')
      screen.classList.add('hidden')
    })
  }

  setLevelName(index) {
    const names = ['DUNGEON', 'CRYPTS', 'CATHEDRAL']
    this.levelName.textContent = names[index] ?? 'UNKNOWN'
  }

  saveGame() {
    const state = {
      levelIndex: this.levelManager.currentLevelIndex,
      position: {
        x: this.controls.position.x,
        y: this.controls.position.y,
        z: this.controls.position.z,
        yaw: this.controls.yaw
      },
      player: {
        health: this.player.health,
        armor: this.player.armor,
        ammo: { ...this.player.ammo },
        weaponsUnlocked: [...this.player.weaponsUnlocked],
        activeWeaponIndex: this.player.activeWeaponIndex,
        hasGoldKey: this.player.hasGoldKey
      }
    }

    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
    this.levelManager.showToast('GAME SAVED')
    this.updateLoadButtons()
  }

  loadGame() {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return

    try {
      const state = JSON.parse(raw)
      this.player.reset()
      this.loadLevel(state.levelIndex, state)
      this.enterPlayingState()
      this.levelManager.showToast('GAME LOADED')
    } catch (error) {
      console.warn('Unable to load save', error)
      localStorage.removeItem(SAVE_KEY)
      this.updateLoadButtons()
      this.levelManager.showToast('SAVE CORRUPT')
    }
  }

  applyPlayerState(state) {
    const playerState = state.player ?? {}
    this.player.health = playerState.health ?? 100
    this.player.armor = playerState.armor ?? 0
    this.player.ammo.bolts = playerState.ammo?.bolts ?? 20
    this.player.ammo.mana = playerState.ammo?.mana ?? 10
    this.player.weaponsUnlocked = playerState.weaponsUnlocked ?? [true, false, false]
    this.player.activeWeaponIndex = playerState.activeWeaponIndex ?? 0
    this.player.hasGoldKey = Boolean(playerState.hasGoldKey)
    this.player.isDead = false

    const keyEl = document.getElementById('key-gold')
    keyEl.classList.toggle('key-active', this.player.hasGoldKey)
    keyEl.classList.toggle('key-inactive', !this.player.hasGoldKey)

    if (state.position) {
      this.controls.setPosition(
        state.position.x,
        state.position.y,
        state.position.z,
        state.position.yaw ?? 0
      )
    }
  }

  hasSave() {
    return Boolean(localStorage.getItem(SAVE_KEY))
  }

  updateLoadButtons() {
    const hasSave = this.hasSave()
    this.loadButtons.forEach((button) => {
      button.disabled = !hasSave
    })
  }

  update(deltaTime) {
    if (this.gameState === 'playing') {
      this.controls.update(deltaTime)
      this.player.update(deltaTime, this.textureGenerator, this.enemies)
      this.enemies.forEach((enemy) => {
        enemy.update(deltaTime, this.renderer.camera.position)
      })
      this.pickups.forEach((pickup) => pickup.update(deltaTime, this.player))
      this.pickups = this.pickups.filter((pickup) => !pickup.isCollected)
      this.checkPortal()
    }

    this.levelManager.update(deltaTime)
    this.renderer.update(this.elapsed)
    this.textureGenerator.drawWeapon(
      this.weaponCanvas,
      this.player.activeWeaponIndex,
      this.player.weaponAnimationFrame,
      this.elapsed
    )
  }

  checkPortal() {
    const now = performance.now()
    if (now - this.lastPortalCheck < 150) return
    this.lastPortalCheck = now

    const gx = Math.round(this.controls.position.x / this.levelManager.cellSize)
    const gz = Math.round(this.controls.position.z / this.levelManager.cellSize)
    const isPortal = this.levelManager.grid[gz]?.[gx] === 12
    if (!isPortal) return

    const nextLevel = this.levelManager.currentLevelIndex + 1
    if (nextLevel >= this.levelManager.levelMaps.length) {
      this.victory()
      return
    }

    this.player.hasGoldKey = false
    const keyEl = document.getElementById('key-gold')
    keyEl.classList.remove('key-active')
    keyEl.classList.add('key-inactive')
    this.loadLevel(nextLevel)
    this.levelManager.showToast('ENTERING ' + this.levelName.textContent)
  }

  animate() {
    requestAnimationFrame(() => this.animate())
    const now = performance.now()
    const deltaTime = Math.min((now - this.lastFrameTime) / 1000, 0.05)
    this.lastFrameTime = now
    this.elapsed += deltaTime
    this.update(deltaTime)
    this.renderer.render()
  }
}

new Game()
