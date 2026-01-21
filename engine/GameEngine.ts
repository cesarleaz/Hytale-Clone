
import { WorldData, GameSettings, ControlBindings, PlayerStats, DebugInfo, InventoryState } from '../types';
import { World } from '../world/World';
import { Camera } from './Camera';
import { Renderer } from './Renderer';
import { InputManager } from '../systems/Input';
import { Physics } from '../systems/Physics';
import { CHUNK_HEIGHT, CHUNK_SIZE } from '../constants';

export class GameEngine {
  private gl: WebGL2RenderingContext;
  private renderer: Renderer;
  public camera: Camera;
  public world: World;
  private input: InputManager;
  private physics: Physics;
  private onPause: () => void;
  private onMapToggle: () => void;
  private onInventoryToggle: () => void;
  private onChatToggle: () => void;
  private onDebugToggle: () => void;
  private onDeath: () => void;
  private onStatsUpdate: (stats: Partial<PlayerStats>) => void;
  private onBiomeDiscovery: (name: string) => void;
  private lastTime: number = 0;
  private isPointerLocked: boolean = false;
  private renderDistance: number;
  private lastBiome: string = '';
  private fps: number = 0;
  private frameCount: number = 0;
  private fpsLastTime: number = 0;
  private internalTime: number = 0;
  private worldSeed: number;

  private playerStats: PlayerStats = {
    health: 100, maxHealth: 100, energy: 10, maxEnergy: 10, mana: 0, maxMana: 100, defense: 0
  };

  constructor(canvas: HTMLCanvasElement, options: { 
    renderDistance: number; 
    fov: number; 
    beautifulSky: boolean; 
    brightness: number;
    controls: ControlBindings;
    onPause: () => void;
    onMapToggle: () => void;
    onInventoryToggle: () => void;
    onChatToggle: () => void;
    onDebugToggle: () => void;
    onDeath: () => void;
    onStatsUpdate: (stats: Partial<PlayerStats>) => void;
    onBiomeDiscovery: (name: string) => void;
    worldData: WorldData | null 
  }) {
    this.renderDistance = options.renderDistance;
    this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true })!;
    this.onPause = options.onPause;
    this.onMapToggle = options.onMapToggle;
    this.onInventoryToggle = options.onInventoryToggle;
    this.onChatToggle = options.onChatToggle;
    this.onDebugToggle = options.onDebugToggle;
    this.onDeath = options.onDeath;
    this.onStatsUpdate = options.onStatsUpdate;
    this.onBiomeDiscovery = options.onBiomeDiscovery;
    this.worldSeed = options.worldData?.seed || Math.random();

    this.camera = new Camera(options.fov, canvas.width / canvas.height);
    this.renderer = new Renderer(this.gl, this.camera, this.renderDistance, options.beautifulSky, options.brightness, options.worldData?.dayDuration || 600, options.worldData?.nightDuration || 3000);
    this.world = new World(this.gl, this.renderDistance, this.worldSeed);
    this.input = new InputManager(canvas, 
      () => this.handlePause(), 
      () => this.handleMapToggle(), 
      () => this.handleInventoryToggle(), 
      () => this.handleChatToggle(), 
      () => this.onDebugToggle(),
      options.controls
    );
    this.physics = new Physics(this.world);
    
    // Restaurar posición si existe
    if (options.worldData?.playerPosition) {
      this.camera.position = [...options.worldData.playerPosition];
    } else {
      this.camera.position = [0, CHUNK_HEIGHT / 2 + 10, 0];
    }
    
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('resize', this.handleResize);
    this.handleResize();
    this.onStatsUpdate(this.playerStats);
  }

  public getCurrentWorldState(baseData: WorldData, inventory: InventoryState): WorldData {
    return {
      ...baseData,
      lastPlayed: Date.now(),
      revealedChunks: this.world.getLoadedChunkKeys(),
      playerPosition: [this.camera.position[0], this.camera.position[1], this.camera.position[2]],
      inventory: inventory
    };
  }

  public teleport(x: number, y: number, z: number) {
    this.camera.position = [x, y, z];
  }

  public setTime(newTime: number) {
    this.internalTime = newTime;
  }

  public healPlayer() {
    this.playerStats.health = 100;
    this.playerStats.energy = 10;
  }

  public getRevealedChunks(): string[] {
    return this.world.getLoadedChunkKeys();
  }

  private handleResize = () => {
    const canvas = this.gl.canvas as HTMLCanvasElement;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    this.gl.viewport(0, 0, canvas.width, canvas.height);
    this.camera.updateAspect(canvas.width / canvas.height);
  };

  private handlePause() { this.isPointerLocked = false; document.exitPointerLock(); this.onPause(); }
  private handleMapToggle() { this.isPointerLocked = false; document.exitPointerLock(); this.onMapToggle(); }
  private handleInventoryToggle() { this.isPointerLocked = false; document.exitPointerLock(); this.onInventoryToggle(); }
  private handleChatToggle() { this.isPointerLocked = false; document.exitPointerLock(); this.onChatToggle(); }
  private onPointerLockChange = () => { this.isPointerLocked = document.pointerLockElement !== null; };

  public updateSettings(settings: GameSettings) {
    this.renderDistance = settings.renderDistance;
    this.renderer.updateBeautifulSky(settings.beautifulSky);
    this.renderer.updateBrightness(settings.brightness);
    this.input.updateBindings(settings.controls);
  }

  public lockPointer() { 
    const canvas = this.gl?.canvas as HTMLCanvasElement;
    if (canvas && canvas.isConnected) {
      canvas.requestPointerLock(); 
    }
  }

  public resume() { this.lockPointer(); }

  public getBiomeAt(x: number, z: number): string {
    const val = Math.abs(Math.sin(x * 0.005) + Math.cos(z * 0.005));
    if (val > 1.4) return 'Everfrost';
    if (val > 1.1) return 'Savanna';
    if (val > 0.7) return 'Emerald Grove';
    if (val > 0.4) return 'Scorched Desert';
    return 'Silent Ocean';
  }

  public getDebugInfo(): DebugInfo {
    const ext = this.gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? this.gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "Software WebGL";
    const chunks = this.world.getChunksToRender().length;
    const cx = Math.floor(this.camera.position[0] / CHUNK_SIZE);
    const cz = Math.floor(this.camera.position[2] / CHUNK_SIZE);
    const cy = Math.floor(this.camera.position[1] / CHUNK_SIZE);

    return {
      system: { version: "2026.01.13-dcad8778f", config: "Release", server: "Local", assets: "21969" },
      rendering: { gpu, resolution: `${this.gl.canvas.width}x${this.gl.canvas.height}`, draws: `${chunks}`, chunks: `L:${chunks}`, fps: this.fps },
      world: {
        pos: [this.camera.position[0], this.camera.position[1], this.camera.position[2]],
        chunk: [cx, cy, cz],
        biome: this.getBiomeAt(this.camera.position[0], this.camera.position[2]),
        time: "12:00", light: "15/15",
        state: this.physics.isPlayerGrounded() ? "Grounded" : "Airborne"
      }
    };
  }

  public takeDamage(amount: number) {
    this.playerStats.health = Math.max(0, this.playerStats.health - amount);
    this.onStatsUpdate({ health: this.playerStats.health });
    if (this.playerStats.health <= 0) this.onDeath();
  }

  public respawn() {
    this.playerStats.health = 100;
    this.playerStats.energy = 10;
    this.camera.position = [0, CHUNK_HEIGHT / 2 + 10, 0];
    this.onStatsUpdate(this.playerStats);
    this.lockPointer();
  }

  public update() {
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    this.frameCount++;
    if (now - this.fpsLastTime > 1000) {
      this.fps = Math.round((this.frameCount * 1000) / (now - this.fpsLastTime));
      this.frameCount = 0;
      this.fpsLastTime = now;
    }
    if (!this.isPointerLocked) return;

    const currentBiome = this.getBiomeAt(this.camera.position[0], this.camera.position[2]);
    if (currentBiome !== this.lastBiome) { this.onBiomeDiscovery(currentBiome); this.lastBiome = currentBiome; }

    const mouseMovement = this.input.getMouseMovement();
    this.camera.rotate(mouseMovement.x, mouseMovement.y);
    const moveInput = this.input.getMoveInput();
    const isMoving = moveInput.x !== 0 || moveInput.z !== 0;
    const isRunning = this.input.isKeyHeld('sprint') && isMoving && this.playerStats.energy > 0;

    if (isRunning) this.playerStats.energy = Math.max(0, this.playerStats.energy - dt * 2.0);
    else this.playerStats.energy = Math.min(this.playerStats.maxEnergy, this.playerStats.energy + dt * 1.5);

    this.onStatsUpdate({ energy: this.playerStats.energy });

    const fallDamage = this.physics.updatePlayer(this.camera, moveInput, this.input.isKeyHeld('jump'), isRunning, dt);
    if (fallDamage > 0) this.takeDamage(fallDamage);

    this.world.update(this.camera.position);
    this.renderer.updateTime(dt);
  }

  public render() { this.renderer.clear(); this.renderer.renderWorld(this.world); }
  public dispose() {
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('resize', this.handleResize);
    this.world?.dispose(); this.renderer?.dispose(); this.input?.dispose();
  }
}
