
import React, { useState, useEffect } from 'react';
import { WorldData, GameMode } from '../types';

interface MenuProps {
  onStart: (world: WorldData) => void;
  onOpenSettings: () => void;
  onOpenLoadScreen: () => void;
}

export const GameMenu: React.FC<MenuProps> = ({ onStart, onOpenSettings, onOpenLoadScreen }) => {
  const [hasWorlds, setHasWorlds] = useState(false);
  const [view, setView] = useState<'main' | 'create'>('main');

  useEffect(() => {
    const saved = localStorage.getItem('mc_worlds');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) setHasWorlds(true);
    }
  }, []);

  const createWorld = (name: string, mode: GameMode, dayDuration: number, nightDuration: number, cheatsEnabled: boolean) => {
    const newWorld: WorldData = {
      id: Math.random().toString(36).substr(2, 9),
      name, mode, seed: Math.floor(Math.random() * 1000000),
      lastPlayed: Date.now(), dayDuration, nightDuration, cheatsEnabled
    };
    onStart(newWorld);
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[url('https://picsum.photos/1920/1080?blur=10')] bg-cover">
      <div className="bg-black/60 p-12 rounded-lg border-4 border-gray-600 w-full max-w-2xl text-center backdrop-blur-md shadow-2xl animate-in zoom-in-95 duration-500">
        <h1 className="text-6xl mb-12 drop-shadow-lg text-yellow-400 font-black tracking-tighter italic">HYTALE CLONE</h1>
        
        {view === 'main' && (
          <div className="flex flex-col gap-4">
            <MenuButton onClick={() => setView('create')} primary>New World</MenuButton>
            {hasWorlds && (
              <MenuButton onClick={onOpenLoadScreen} className="bg-blue-700 hover:bg-blue-600">Load World</MenuButton>
            )}
            <MenuButton onClick={onOpenSettings}>Settings</MenuButton>
          </div>
        )}

        {view === 'create' && <WorldCreateForm onCreate={createWorld} onBack={() => setView('main')} />}
      </div>
      
      <div className="absolute bottom-4 left-4 text-[10px] text-gray-500 font-bold uppercase tracking-widest">
        Build 2026.01.13-A
      </div>
    </div>
  );
};

const MenuButton: React.FC<{ children: React.ReactNode; onClick: () => void; className?: string; primary?: boolean }> = ({ children, onClick, className, primary }) => (
  <button 
    onClick={onClick}
    className={`border-b-4 border-gray-900 px-8 py-4 text-2xl transition-all active:translate-y-1 active:border-b-0 rounded uppercase font-black tracking-widest ${
      primary ? 'bg-yellow-600 hover:bg-yellow-500 text-black' : 'bg-gray-700 hover:bg-gray-600 text-white'
    } ${className}`}
  >
    {children}
  </button>
);

const WorldCreateForm: React.FC<{ onCreate: (n: string, m: GameMode, dd: number, nd: number, c: boolean) => void; onBack: () => void }> = ({ onCreate, onBack }) => {
  const [name, setName] = useState('New World');
  const [mode, setMode] = useState<GameMode>('survival');
  const [dayDuration, setDayDuration] = useState(600);
  const [nightDuration, setNightDuration] = useState(3000);
  const [cheats, setCheats] = useState(false);

  return (
    <div className="flex flex-col gap-6 animate-in slide-in-from-right-8 duration-300">
      <input type="text" value={name} onChange={e => setName(e.target.value)} className="bg-gray-800 text-white p-4 text-xl border-2 border-gray-600 focus:outline-none focus:border-white rounded" />
      <div className="flex gap-4">
        {['survival', 'creative'].map(m => (
          <button key={m} onClick={() => setMode(m as GameMode)} className={`flex-1 py-3 border-2 font-bold rounded transition-colors ${mode === m ? 'border-yellow-400 bg-gray-600 text-white' : 'border-gray-600 bg-gray-800 text-gray-400'}`}>{m.toUpperCase()}</button>
        ))}
      </div>
      
      <div className="flex items-center gap-3 bg-black/30 p-4 rounded border border-white/5 cursor-pointer" onClick={() => setCheats(!cheats)}>
          <div className={`w-6 h-6 border-2 flex items-center justify-center rounded transition-all ${cheats ? 'bg-yellow-500 border-yellow-400' : 'border-gray-500'}`}>
              {cheats && <span className="text-black font-black text-xs">✓</span>}
          </div>
          <span className="text-sm font-bold text-gray-300">Allow Cheats</span>
      </div>

      <div className="flex gap-4 text-left">
        <div className="flex-1"><label className="text-[10px] text-gray-500 uppercase font-black">Day (s)</label><input type="number" value={dayDuration} onChange={e => setDayDuration(parseInt(e.target.value))} className="w-full bg-gray-800 p-2 border-2 border-gray-600 rounded" /></div>
        <div className="flex-1"><label className="text-[10px] text-gray-500 uppercase font-black">Night (s)</label><input type="number" value={nightDuration} onChange={e => setNightDuration(parseInt(e.target.value))} className="w-full bg-gray-800 p-2 border-2 border-gray-600 rounded" /></div>
      </div>

      <MenuButton onClick={() => onCreate(name, mode, dayDuration, nightDuration, cheats)} primary>Create World</MenuButton>
      <button onClick={onBack} className="text-gray-400 hover:text-white underline font-bold text-sm">Cancel</button>
    </div>
  );
};
