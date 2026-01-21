
import React from 'react';
import { InventoryItem, Rarity } from '../types';

interface TooltipProps {
  item: InventoryItem;
}

const RARITY_COLORS: Record<Rarity, { text: string, border: string, bg: string, glow: string }> = {
  common: { text: 'text-gray-300', border: 'border-gray-500/30', bg: 'bg-[#1a1d23]/95', glow: 'shadow-[0_0_15px_rgba(255,255,255,0.05)]' },
  rare: { text: 'text-blue-400', border: 'border-blue-500/50', bg: 'bg-[#1a1d23]/95', glow: 'shadow-[0_0_20px_rgba(59,130,246,0.15)]' },
  epic: { text: 'text-purple-400', border: 'border-purple-500/50', bg: 'bg-[#1a1d23]/95', glow: 'shadow-[0_0_20px_rgba(168,85,247,0.15)]' },
  legendary: { text: 'text-yellow-500', border: 'border-yellow-600/50', bg: 'bg-[#1a1d23]/95', glow: 'shadow-[0_0_25px_rgba(234,179,8,0.2)]' }
};

export const Tooltip: React.FC<TooltipProps> = ({ item }) => {
  const rarity = item.rarity || 'common';
  const colors = RARITY_COLORS[rarity];

  return (
    <div className={`w-[280px] ${colors.bg} ${colors.border} border-2 rounded-lg p-4 flex flex-col gap-3 mc-font pointer-events-none z-[100] ${colors.glow} backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200`}>
      {/* Header */}
      <div className="flex justify-between items-start">
        <h3 className={`text-xl font-black italic tracking-tighter ${colors.text} drop-shadow-sm`}>
          {item.nameOverride || `Item #${item.type}`}
        </h3>
        <span className={`text-[9px] font-black uppercase tracking-widest ${colors.text} opacity-70`}>
          {rarity}
        </span>
      </div>

      {/* Stats Section */}
      <div className="flex flex-col gap-1.5">
        {item.stats?.damage && (
          <div className="flex items-center gap-2">
            <span className="text-gray-400 text-sm">⚔</span>
            <span className="text-white text-lg font-black tracking-tighter">{item.stats.damage}</span>
            <span className="text-gray-500 text-[10px] font-bold">({item.stats.dps || '0'} DPS)</span>
            <span className="ml-auto text-gray-500 text-[10px] uppercase font-black">{item.stats.speed || 'Medium'}</span>
          </div>
        )}
        
        {item.stats?.defense !== undefined && (
          <div className="flex items-center gap-2">
             <span className="text-blue-400 text-sm">🛡</span>
             <span className="text-blue-200 text-lg font-black tracking-tighter">{item.stats.defense}</span>
          </div>
        )}

        {item.stats?.health && (
          <div className="flex items-center gap-2">
             <span className="text-red-500 text-sm">❤</span>
             <span className="text-red-300 text-lg font-black tracking-tighter">{item.stats.health}</span>
          </div>
        )}
      </div>

      <div className="h-[1px] bg-white/10 w-full" />

      {/* Effects / Description */}
      {item.description && (
        <div className="flex flex-col gap-2">
           <div className="flex items-start gap-2">
              <span className="text-green-400 text-[10px] mt-0.5">◆</span>
              <p className="text-green-400 text-[10px] font-bold leading-tight">{item.description}</p>
           </div>
        </div>
      )}

      {/* Flavor Text */}
      {item.flavorText && (
        <p className="text-gray-500 text-[9px] italic font-medium leading-tight">
          "{item.flavorText}"
        </p>
      )}

      {/* Footer */}
      <div className="mt-2 flex justify-between items-end">
        <span className="text-gray-500 text-[9px] uppercase font-black tracking-widest">
           {item.type >= 13 ? 'Tool' : 'Block'}
        </span>
        <span className="text-gray-400 text-[9px] font-bold">
          {item.durability !== undefined ? `${item.durability}/${item.maxDurability}` : `${item.count} items`}
        </span>
      </div>
      
      {/* Visual Tail (Simulated) */}
      <div className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 ${colors.bg} border-r-2 border-b-2 ${colors.border}`} />
    </div>
  );
};
