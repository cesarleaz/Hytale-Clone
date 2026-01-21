
import React, { useState, useEffect } from 'react';
import { WorldData } from '../types';

interface WorldLoadScreenProps {
  onLoad: (world: WorldData) => void;
  onBack: () => void;
}

export const WorldLoadScreen: React.FC<WorldLoadScreenProps> = ({ onLoad, onBack }) => {
  const [worlds, setWorlds] = useState<WorldData[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('mc_worlds');
    if (saved) setWorlds(JSON.parse(saved));
  }, []);

  const deleteWorld = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newWorlds = worlds.filter(w => w.id !== id);
    setWorlds(newWorlds);
    localStorage.setItem('mc_worlds', JSON.stringify(newWorlds));
  };

  return (
    <div className="absolute inset-0 z-[100] bg-[#0a0b0d] flex flex-col p-12 mc-font animate-in fade-in duration-500">
      <div className="max-w-4xl mx-auto w-full flex flex-col h-full">
        <div className="flex justify-between items-center mb-12">
          <h1 className="text-4xl font-black text-white tracking-widest uppercase italic">Saved Worlds</h1>
          <button onClick={onBack} className="bg-white/5 hover:bg-white/10 px-8 py-2 rounded border border-white/10 transition-all text-xs font-bold uppercase tracking-widest">Back</button>
        </div>

        <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar flex flex-col gap-4">
          {worlds.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500 opacity-50">
              <span className="text-6xl mb-4">📭</span>
              <p className="text-xl font-bold uppercase tracking-widest">No worlds found</p>
            </div>
          ) : (
            worlds.map(w => (
              <div 
                key={w.id} 
                onClick={() => onLoad(w)}
                className="group relative bg-[#161a22] border border-white/5 hover:border-yellow-500/50 p-6 rounded-lg cursor-pointer transition-all flex items-center gap-8"
              >
                <div className="w-24 h-24 bg-black/40 rounded border border-white/10 flex items-center justify-center overflow-hidden">
                   {w.screenshot ? <img src={w.screenshot} className="w-full h-full object-cover" /> : <span className="text-4xl opacity-20">🌍</span>}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-1">
                    <h2 className="text-2xl font-black text-white group-hover:text-yellow-400 transition-colors uppercase">{w.name}</h2>
                    <span className="bg-yellow-500/10 text-yellow-500 px-2 py-0.5 rounded text-[8px] font-bold border border-yellow-500/20">{w.mode.toUpperCase()}</span>
                  </div>
                  <p className="text-gray-500 text-xs font-bold uppercase tracking-tighter">
                    Last Played: {new Date(w.lastPlayed).toLocaleString()}
                  </p>
                  <p className="text-gray-600 text-[10px] mt-2 font-mono">ID: {w.id} • SEED: {w.seed}</p>
                </div>

                <button 
                  onClick={(e) => deleteWorld(w.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-3 hover:bg-red-500/20 text-red-500 rounded transition-all"
                  title="Delete World"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>
        
        <div className="mt-8 text-center text-[10px] text-gray-600 font-bold uppercase tracking-widest">
           Worlds are stored locally in your browser
        </div>
      </div>
    </div>
  );
};
