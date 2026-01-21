
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GameEngine } from '../engine/GameEngine';
import { ControlBindings, PlayerStats, BlockType, InventoryState, InventoryItem } from '../types';

interface HUDProps {
  engineRef: React.MutableRefObject<GameEngine | null>;
  isChatOpen: boolean;
  setIsChatOpen: (v: boolean) => void;
  controls: ControlBindings;
  playerStats: PlayerStats;
  cheatsEnabled: boolean;
  inventory: InventoryState;
  setInventory: (inv: InventoryState) => void;
  onStatsUpdate: (stats: Partial<PlayerStats>) => void;
  onModeChange: (mode: 'creative' | 'survival') => void;
}

interface Message {
  id: string;
  sender: string;
  text: string;
  type: 'system' | 'user' | 'command' | 'error' | 'success' | 'info';
  timestamp: number;
}

const CHAT_FADE_DELAY = 5000;
const PIXELS_PER_DEGREE = 2.5;

export const HUD: React.FC<HUDProps> = ({ 
  engineRef, isChatOpen, setIsChatOpen, controls, playerStats, cheatsEnabled, inventory, setInventory, onStatsUpdate, onModeChange 
}) => {
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', sender: 'System', text: 'Welcome to Hytale Web Clone. Type /help for commands.', type: 'info', timestamp: Date.now() }
  ]);
  const [chatInput, setChatInput] = useState('');
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [lerpedYaw, setLerpedYaw] = useState(0);
  const [ghostHealth, setGhostHealth] = useState(playerStats.health);
  const lastHealthRef = useRef(playerStats.health);

  useEffect(() => {
    if (playerStats.health < lastHealthRef.current) {
        setGhostHealth(lastHealthRef.current);
        const timer = setTimeout(() => setGhostHealth(playerStats.health), 800);
        lastHealthRef.current = playerStats.health;
        return () => clearTimeout(timer);
    } else {
        setGhostHealth(playerStats.health);
        lastHealthRef.current = playerStats.health;
    }
  }, [playerStats.health]);

  useEffect(() => {
    let frameId: number;
    const update = () => {
      if (engineRef.current) {
        let targetYaw = (engineRef.current.camera.rotation[1] * (180 / Math.PI)) % 360;
        if (targetYaw < 0) targetYaw += 360;
        setLerpedYaw(prev => {
          let diff = targetYaw - prev;
          if (diff > 180) diff -= 360;
          if (diff < -180) diff += 360;
          return prev + diff * 0.2;
        });
      }
      frameId = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(frameId);
  }, [engineRef]);

  const addMessage = (text: string, type: Message['type'] = 'system', sender: string = 'Server') => {
    setMessages(prev => [...prev, {
      id: Math.random().toString(36),
      sender,
      text,
      type,
      timestamp: Date.now()
    }]);
  };

  const handleCommand = (input: string) => {
    const args = input.slice(1).split(' ');
    const cmd = args[0].toLowerCase();

    if (!cheatsEnabled && !playerStats.isOp && cmd !== 'op' && cmd !== 'help') {
      addMessage('Cheats are not enabled in this world.', 'error');
      return;
    }

    switch (cmd) {
      case 'help':
        addMessage('Available commands: /op self, /gamemode, /heal, /tp, /give, /time', 'info');
        break;
      
      case 'op':
        if (args[1] === 'self') {
          onStatsUpdate({ isOp: true });
          addMessage('You are now an operator!', 'success');
        } else {
          addMessage('Usage: /op self', 'error');
        }
        break;

      case 'gamemode':
      case 'gm':
        const mode = args[1]?.toLowerCase();
        if (mode === 'c' || mode === 'creative') {
          onModeChange('creative');
          addMessage('Game mode set to Creative', 'success');
        } else if (mode === 's' || mode === 'survival') {
          onModeChange('survival');
          addMessage('Game mode set to Survival', 'success');
        } else {
          addMessage('Usage: /gamemode [creative|survival]', 'error');
        }
        break;

      case 'heal':
        onStatsUpdate({ health: 100, energy: 10 });
        if (engineRef.current) engineRef.current.healPlayer();
        addMessage('Player healed to max health and stamina.', 'success');
        break;

      case 'tp':
        if (args.length >= 4) {
          const x = parseFloat(args[1]);
          const y = parseFloat(args[2]);
          const z = parseFloat(args[3]);
          if (engineRef.current) engineRef.current.teleport(x, y, z);
          addMessage(`Teleported to ${x}, ${y}, ${z}`, 'success');
        } else {
          addMessage('Usage: /tp [x] [y] [z]', 'error');
        }
        break;

      case 'time':
        const timeArg = args[1]?.toLowerCase();
        let timeVal = 0;
        if (timeArg === 'day') timeVal = 100;
        else if (timeArg === 'night') timeVal = 1000;
        else if (timeArg === 'noon') timeVal = 300;
        else if (timeArg === 'midnight') timeVal = 1500;
        else timeVal = parseInt(timeArg) || 0;
        
        if (engineRef.current) engineRef.current.setTime(timeVal);
        addMessage(`Time set to ${timeArg || timeVal}`, 'success');
        break;

      case 'give':
        const itemType = args[1]?.toUpperCase();
        const count = parseInt(args[2]) || 1;
        const blockType = (BlockType as any)[itemType];
        if (blockType !== undefined) {
          const newInv = { ...inventory };
          // Encontrar primer slot libre
          const freeIdx = newInv.hotbar.findIndex(s => s === null);
          if (freeIdx !== -1) {
            newInv.hotbar[freeIdx] = { id: Math.random().toString(), type: blockType, count };
            setInventory(newInv);
            addMessage(`Gave ${count}x ${itemType} to player.`, 'success');
          } else {
            addMessage('No free space in hotbar!', 'error');
          }
        } else {
          addMessage(`Unknown item: ${itemType}`, 'error');
        }
        break;

      default:
        addMessage(`Unknown command: /${cmd}`, 'error');
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    if (chatInput.startsWith('/')) {
      handleCommand(chatInput);
    } else {
      addMessage(chatInput, 'user', 'MisterChicle');
    }

    setChatInput('');
    setIsChatOpen(false);
    if (engineRef.current) engineRef.current.lockPointer();
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between overflow-hidden mc-font select-none">
      
      {/* COMPASS */}
      <div className="w-full flex justify-center pt-6">
        <div className="relative w-[300px] h-12 flex flex-col items-center">
          <div className="absolute inset-0 bg-black/35 border-x border-white/5 overflow-hidden rounded-sm">
            <div className="absolute top-0 h-full flex items-center whitespace-nowrap" style={{ transform: `translateX(${-lerpedYaw * PIXELS_PER_DEGREE}px)`, left: '50%' }}>
              <CompassTape />
            </div>
          </div>
          <div className="absolute -bottom-1 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[8px] border-b-white z-10" />
        </div>
      </div>

      {/* CROSSHAIR */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-4 h-4 relative">
          <div className="absolute top-1/2 left-0 w-full h-[2px] bg-white/80" />
          <div className="absolute left-1/2 top-0 h-full w-[2px] bg-white/80" />
        </div>
      </div>

      {/* CHAT / CONSOLE */}
      <div className="absolute left-6 bottom-44 w-[450px] pointer-events-auto">
        <div className={`flex flex-col gap-1 p-3 rounded-lg transition-colors duration-300 ${isChatOpen ? 'bg-black/80' : 'bg-transparent'}`}>
          <div className="max-h-64 overflow-y-auto flex flex-col gap-1 pr-2 no-scrollbar scroll-smooth">
            {messages.map((m) => (
              <ChatMessage key={m.id} message={m} isChatOpen={isChatOpen} />
            ))}
            <div ref={chatEndRef} />
          </div>

          {isChatOpen && (
            <form onSubmit={handleSendMessage} className="mt-2 border-t border-white/10 pt-2 flex items-center gap-2">
              <span className="text-blue-400 font-bold">&gt;</span>
              <input
                ref={chatInputRef}
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Escape' && (setIsChatOpen(false), engineRef.current?.lockPointer())}
                placeholder="Type /help for commands..."
                className="flex-1 bg-transparent border-none text-sm text-white focus:outline-none"
              />
            </form>
          )}
        </div>
      </div>

      {/* STATUS BARS */}
      <div className="flex flex-col items-center gap-6 pb-8">
        <div className="flex items-center gap-16 w-[700px]">
            <div className="flex-1 flex items-center gap-2">
                <div className="text-red-500 text-3xl drop-shadow-lg">❤</div>
                <div className="relative h-6 flex-1 bg-black/60 overflow-hidden" style={{ clipPath: 'polygon(5% 0%, 100% 0%, 95% 100%, 0% 100%)' }}>
                    <div className="absolute top-0 left-0 h-full bg-white transition-all duration-300" style={{ width: `${(ghostHealth / playerStats.maxHealth) * 100}%` }} />
                    <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-500" style={{ width: `${(playerStats.health / playerStats.maxHealth) * 100}%` }} />
                </div>
            </div>
            <div className="flex-1 flex flex-row-reverse items-center gap-2">
                <div className="text-yellow-400 text-3xl drop-shadow-lg">⚡</div>
                <div className="relative h-6 flex-1 bg-black/60 overflow-hidden" style={{ clipPath: 'polygon(0% 0%, 95% 0%, 100% 100%, 5% 100%)' }}>
                    <div className="h-full bg-gradient-to-l from-yellow-500 to-yellow-300 transition-all duration-300" style={{ width: `${(playerStats.energy / playerStats.maxEnergy) * 100}%` }} />
                </div>
            </div>
        </div>
        {/* HOTBAR (Simulated) */}
        <div className="flex items-center gap-2 bg-black/30 border border-white/10 p-2 rounded-xl">
          {inventory.hotbar.map((item, i) => (
            <div key={i} className={`relative w-12 h-12 rounded-lg border-2 flex items-center justify-center transition-all ${selectedSlot === i ? 'bg-white/10 border-white scale-110 z-10' : 'bg-black/30 border-transparent'}`}>
              <span className="absolute top-0.5 left-1 text-[8px] font-bold text-gray-500">{i + 1}</span>
              {item && <span className="text-2xl">{getItemEmoji(item.type)}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ChatMessage: React.FC<{ message: Message, isChatOpen: boolean }> = ({ message, isChatOpen }) => {
  const [opacity, setOpacity] = useState(1);
  useEffect(() => {
    if (isChatOpen) { setOpacity(1); return; }
    const age = Date.now() - message.timestamp;
    if (age > CHAT_FADE_DELAY) setOpacity(0);
    else {
      const remaining = CHAT_FADE_DELAY - age;
      const timeout = setTimeout(() => setOpacity(0), remaining);
      return () => clearTimeout(timeout);
    }
  }, [message.timestamp, isChatOpen]);

  if (opacity === 0 && !isChatOpen) return null;

  const colorClass = {
    system: 'text-gray-400',
    user: 'text-blue-400',
    command: 'text-purple-400',
    error: 'text-red-400',
    success: 'text-green-400',
    info: 'text-yellow-500'
  }[message.type];

  return (
    <div className={`text-sm transition-opacity duration-1000 ease-out flex gap-2 ${opacity === 0 ? 'pointer-events-none' : ''}`} style={{ opacity }}>
      {message.sender !== 'Server' && <span className={`font-black uppercase text-[10px] ${colorClass}`}>{message.sender}:</span>}
      <span className={`text-white drop-shadow-[0_1px_1px_rgba(0,0,0,1)] ${message.sender === 'Server' ? colorClass : ''}`}>
        {message.text}
      </span>
    </div>
  );
};

const CompassTape: React.FC = () => {
  const markers = useMemo(() => {
    const cardinalPoints = [{ label: 'S', deg: 0 }, { label: 'W', deg: 90 }, { label: 'N', deg: 180 }, { label: 'E', deg: 270 }];
    const res = [];
    for (let i = -1; i <= 1; i++) cardinalPoints.forEach(p => res.push({ ...p, deg: p.deg + i * 360 }));
    return res;
  }, []);
  return (
    <>
      {markers.map((m, i) => (
        <div key={i} className="absolute flex flex-col items-center" style={{ left: `${m.deg * PIXELS_PER_DEGREE}px`, transform: 'translateX(-50%)' }}>
          <span className="text-lg font-black text-white drop-shadow-lg">{m.label}</span>
          <div className="w-[1px] h-2 bg-white/40 mt-1" />
        </div>
      ))}
    </>
  );
};

function getItemEmoji(type: BlockType): string {
    switch(type) {
        case BlockType.GRASS: return '🌿'; case BlockType.DIRT: return '🟫'; case BlockType.STONE: return '🪨';
        case BlockType.WOOD: return '🪵'; case BlockType.STICK: return '🥢'; case BlockType.WORKBENCH: return '🛠';
        case BlockType.DIAMOND_ORE: return '💎'; default: return '❓';
    }
}
