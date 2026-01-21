
import React, { useState, useEffect, useRef } from 'react';
import { GameMenu } from './components/Menu';
import { HUD } from './components/HUD';
import { PauseMenu } from './components/PauseMenu';
import { SettingsScreen } from './components/SettingsScreen';
import { MapOverlay } from './components/MapOverlay';
import { InventoryOverlay } from './components/InventoryOverlay';
import { DebugOverlay } from './components/DebugOverlay';
import { BiomeNotification } from './components/BiomeNotification';
import { WorldLoadScreen } from './components/WorldLoadScreen';
import { GameEngine } from './engine/GameEngine';
import { GameState, GameMode, WorldData, GameSettings, PlayerStats, InventoryState, BlockType, DebugInfo } from './types';

const INITIAL_INVENTORY: InventoryState = {
  main: Array(27).fill(null),
  hotbar: Array(9).fill(null).map((_, i) => i === 0 ? { id: 'wood_axe', type: BlockType.AXE_WOOD, count: 1, rarity: 'rare', nameOverride: 'Veteran Axe', stats: { damage: '14-18', dps: '21.5', speed: 'Slow' }, flavorText: 'A tool from a simpler time.' } : null),
  armor: { head: null, chest: { id: 'soldier_chest', type: BlockType.BEDROCK, count: 1, rarity: 'rare', nameOverride: "Soldier's Chestplate", stats: { defense: 28 }, durability: 30, maxDurability: 30 }, arms: null, legs: null },
  offhand: null
};

const DEFAULT_SETTINGS: GameSettings = {
  renderDistance: 4, fov: 75, volume: 0.5, mouseSensitivity: 0.002, beautifulSky: true, brightness: 0.2,
  controls: {
    forward: 'KeyW', backward: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', sprint: 'ShiftLeft',
    inventory: 'Tab', pause: 'Escape', map: 'KeyM', chat: 'KeyT', debug: 'F7', toggleMode: 'KeyO'
  }
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [activeWorld, setActiveWorld] = useState<WorldData | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<'NONE' | 'MAP' | 'INVENTORY' | 'CREATIVE'>('NONE');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [discoveredBiome, setDiscoveredBiome] = useState('');
  const [playerStats, setPlayerStats] = useState<PlayerStats>({ 
    health: 100, maxHealth: 100, energy: 10, maxEnergy: 10, mana: 0, maxMana: 100, defense: 0, isOp: false 
  });
  const [inventory, setInventory] = useState<InventoryState>(INITIAL_INVENTORY);
  const [settings, setSettings] = useState<GameSettings>(() => {
    const saved = localStorage.getItem('mc_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const handleSaveAndQuit = () => {
    if (engineRef.current && activeWorld) {
      const finalWorldData = engineRef.current.getCurrentWorldState(activeWorld, inventory);
      
      // Guardar en Storage para la lista interna
      const savedWorlds = JSON.parse(localStorage.getItem('mc_worlds') || '[]');
      const index = savedWorlds.findIndex((w: WorldData) => w.id === activeWorld.id);
      if (index !== -1) savedWorlds[index] = finalWorldData;
      else savedWorlds.push(finalWorldData);
      localStorage.setItem('mc_worlds', JSON.stringify(savedWorlds));

      // Descargar JSON (Como pidió el usuario)
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(finalWorldData, null, 2));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `${activeWorld.name.replace(/\s/g, '_')}_backup.json`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();

      // Limpiar y volver al menú
      engineRef.current.dispose();
      engineRef.current = null;
      setIsPaused(false);
      setActiveWorld(null);
      setGameState('menu');
    }
  };

  useEffect(() => {
    let animationFrameId: number;
    if (gameState === 'playing' && canvasRef.current && !engineRef.current && activeWorld) {
      engineRef.current = new GameEngine(canvasRef.current, {
        renderDistance: settings.renderDistance,
        fov: settings.fov,
        beautifulSky: settings.beautifulSky,
        brightness: settings.brightness,
        controls: settings.controls,
        onPause: () => setIsPaused(true),
        onMapToggle: () => setActiveOverlay(prev => prev === 'MAP' ? 'NONE' : 'MAP'),
        onInventoryToggle: () => setActiveOverlay(prev => prev === 'INVENTORY' ? 'NONE' : 'INVENTORY'),
        onChatToggle: () => setIsChatOpen(true),
        onDebugToggle: () => setShowDebug(prev => !prev),
        onDeath: () => setGameState('dead'),
        onStatsUpdate: (stats) => setPlayerStats(prev => ({ ...prev, ...stats })),
        onBiomeDiscovery: (name) => setDiscoveredBiome(name),
        worldData: activeWorld
      });

      if (activeWorld.inventory) setInventory(activeWorld.inventory);

      const animate = () => {
        if (engineRef.current && gameState === 'playing') {
          if (!isPaused && activeOverlay === 'NONE' && !isChatOpen) {
            engineRef.current.update();
            engineRef.current.render();
            if (showDebug) setDebugInfo(engineRef.current.getDebugInfo());
          }
          animationFrameId = requestAnimationFrame(animate);
        }
      };
      animate();
    }

    return () => {
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameState, activeWorld]);

  const handleResume = () => {
    setIsPaused(false); setActiveOverlay('NONE'); setIsChatOpen(false);
    if (engineRef.current) engineRef.current.resume();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a0b0d] text-white mc-font select-none">
      {gameState === 'menu' && (
        <GameMenu 
          onStart={(w) => { setActiveWorld(w); setGameState('playing'); }} 
          onOpenSettings={() => setGameState('settings')}
          onOpenLoadScreen={() => setGameState('load_world')}
        />
      )}
      
      {gameState === 'load_world' && (
        <WorldLoadScreen 
          onLoad={(w) => { setActiveWorld(w); setGameState('playing'); }} 
          onBack={() => setGameState('menu')} 
        />
      )}

      {gameState === 'settings' && (
        <SettingsScreen 
          settings={settings} 
          setSettings={setSettings} 
          onBack={() => setGameState(activeWorld ? 'playing' : 'menu')} 
        />
      )}

      {gameState === 'playing' && activeWorld && (
        <>
          <canvas 
            ref={canvasRef} 
            className="w-full h-full" 
            onClick={() => { if (!isPaused && activeOverlay === 'NONE' && !isChatOpen && engineRef.current) engineRef.current.lockPointer(); }} 
          />
          <HUD 
            engineRef={engineRef} isChatOpen={isChatOpen} setIsChatOpen={setIsChatOpen}
            controls={settings.controls} playerStats={playerStats}
            cheatsEnabled={activeWorld.cheatsEnabled}
            inventory={inventory} setInventory={setInventory}
            onStatsUpdate={(s) => setPlayerStats(prev => ({ ...prev, ...s }))}
            onModeChange={(m) => setActiveWorld({ ...activeWorld, mode: m })}
          />
          {showDebug && debugInfo && <DebugOverlay info={debugInfo} />}
          {discoveredBiome && <BiomeNotification biomeName={discoveredBiome} />}
          {activeOverlay === 'MAP' && <MapOverlay worldData={activeWorld} engine={engineRef.current!} onClose={handleResume} onUpdateMarkers={(m) => setActiveWorld({...activeWorld, markers: m})} />}
          {activeOverlay === 'INVENTORY' && <InventoryOverlay inventory={inventory} setInventory={setInventory} stats={playerStats} onClose={handleResume} onTabChange={(tab) => setActiveOverlay(tab as any)} />}
          {isPaused && <PauseMenu onResume={handleResume} onSaveAndQuit={handleSaveAndQuit} onSettings={() => setGameState('settings')} />}
        </>
      )}
    </div>
  );
};

export default App;
