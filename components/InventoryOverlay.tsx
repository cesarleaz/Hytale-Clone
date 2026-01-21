
import React, { useState } from 'react';
import { InventoryState, InventoryItem, BlockType, PlayerStats, Recipe } from '../types';
import { Tooltip } from './Tooltip';

interface InventoryOverlayProps {
  inventory: InventoryState;
  setInventory: (inv: InventoryState) => void;
  stats: PlayerStats;
  onClose: () => void;
  onTabChange: (tab: string) => void;
}

const POCKET_RECIPES: Recipe[] = [
  { id: 'sticks', result: BlockType.STICK, resultCount: 4, ingredients: [{ type: BlockType.WOOD, count: 1 }] },
  { id: 'workbench', result: BlockType.WORKBENCH, resultCount: 1, ingredients: [{ type: BlockType.WOOD, count: 2 }] },
];

export const InventoryOverlay: React.FC<InventoryOverlayProps> = ({ inventory, setInventory, stats, onClose, onTabChange }) => {
  const [selectedSlot, setSelectedSlot] = useState<{ type: 'main' | 'hotbar' | 'armor' | 'offhand', index: number | string } | null>(null);
  const [hoveredItem, setHoveredItem] = useState<InventoryItem | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(POCKET_RECIPES[0]);

  const handleSlotClick = (type: 'main' | 'hotbar' | 'armor' | 'offhand', index: number | string) => {
    if (!selectedSlot) {
      const item = getItemFromState(type, index);
      if (item) setSelectedSlot({ type, index });
    } else {
      const newInventory = { ...inventory };
      const sourceItem = getItemFromState(selectedSlot.type, selectedSlot.index);
      const targetItem = getItemFromState(type, index);
      setItemInState(newInventory, type, index, sourceItem);
      setItemInState(newInventory, selectedSlot.type, selectedSlot.index, targetItem);
      setInventory(newInventory);
      setSelectedSlot(null);
    }
  };

  const getItemFromState = (type: string, index: number | string) => {
    if (type === 'main') return inventory.main[index as number];
    if (type === 'hotbar') return inventory.hotbar[index as number];
    if (type === 'offhand') return inventory.offhand;
    return (inventory.armor as any)[index];
  };

  const setItemInState = (state: InventoryState, type: string, index: number | string, item: InventoryItem | null) => {
    if (type === 'main') state.main[index as number] = item;
    else if (type === 'hotbar') state.hotbar[index as number] = item;
    else if (type === 'offhand') state.offhand = item;
    else (state.armor as any)[index] = item;
  };

  const canCraft = (recipe: Recipe) => {
    return recipe.ingredients.every(ing => {
        const count = [...inventory.main, ...inventory.hotbar].reduce((acc, item) => item?.type === ing.type ? acc + item.count : acc, 0);
        return count >= ing.count;
    });
  };

  return (
    <div className="absolute inset-0 z-[70] bg-[#0a0b0d]/90 flex flex-col mc-font select-none animate-in fade-in duration-300">
      <div className="w-full flex items-center justify-between px-16 py-6 border-b border-white/5 bg-[#121418]/80">
        <div className="flex gap-12">
            <TabButton active label="INVENTORY" keyHint="TAB" onClick={() => {}} />
            <TabButton active={false} label="MAP" keyHint="M" onClick={() => onTabChange('MAP')} />
            <TabButton active={false} label="CREATIVE TOOLS" keyHint="B" onClick={() => onTabChange('CREATIVE')} />
        </div>
        <div className="flex items-center gap-4">
            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Early Access</span>
            <div className="bg-yellow-600/20 text-yellow-500 px-2 py-0.5 rounded text-[8px] font-bold border border-yellow-600/30">ALPHA</div>
        </div>
      </div>

      <div className="flex-1 flex p-10 gap-8 overflow-hidden">
        <div className="w-[380px] bg-[#161a22] border border-white/10 rounded-lg flex flex-col p-6 shadow-2xl relative overflow-hidden">
            <div className="text-center mb-6">
                <h2 className="text-sm font-black tracking-[0.2em] text-blue-200 uppercase">SuperSilver</h2>
            </div>
            <div className="flex-1 flex items-center justify-center relative bg-gradient-to-b from-blue-900/10 to-transparent rounded-xl border border-white/5 mb-6">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col gap-3">
                    <ArmorSlot type="head" item={inventory.armor.head} onClick={() => handleSlotClick('armor', 'head')} selected={selectedSlot?.type === 'armor' && selectedSlot.index === 'head'} onHover={setHoveredItem} />
                    <ArmorSlot type="chest" item={inventory.armor.chest} onClick={() => handleSlotClick('armor', 'chest')} selected={selectedSlot?.type === 'armor' && selectedSlot.index === 'chest'} onHover={setHoveredItem} />
                    <ArmorSlot type="arms" item={inventory.armor.arms} onClick={() => handleSlotClick('armor', 'arms')} selected={selectedSlot?.type === 'armor' && selectedSlot.index === 'arms'} onHover={setHoveredItem} />
                    <ArmorSlot type="legs" item={inventory.armor.legs} onClick={() => handleSlotClick('armor', 'legs')} selected={selectedSlot?.type === 'armor' && selectedSlot.index === 'legs'} onHover={setHoveredItem} />
                </div>
                <div className="w-48 h-72 flex items-center justify-center opacity-80 transition-transform hover:scale-105">
                    <div className="w-32 h-60 bg-blue-500/20 rounded-full blur-3xl absolute" />
                    <span className="text-[10px] text-blue-400/50 font-bold uppercase tracking-tighter">Avatar Preview</span>
                </div>
            </div>
            <div className="bg-black/30 rounded-lg p-4 grid grid-cols-2 gap-y-4 gap-x-6 border border-white/5">
                <StatRow icon="❤" label="Health" value={`${stats.health}/${stats.maxHealth}`} color="text-red-500" />
                <StatRow icon="⚡" label="Stamina" value={`${Math.round(stats.energy)}/${stats.maxEnergy}`} color="text-yellow-500" />
                <StatRow icon="🌀" label="Mana" value={`${stats.mana}/${stats.maxMana}`} color="text-blue-400" />
                <StatRow icon="🛡" label="Defense" value={`${stats.defense}%`} color="text-gray-400" />
            </div>
        </div>

        <div className="flex-1 flex flex-col gap-6 relative">
            {/* TOOLTIP OVERLAY */}
            {hoveredItem && (
              <div className="absolute left-0 -top-32 z-[110]">
                <Tooltip item={hoveredItem} />
              </div>
            )}

            <div className="h-[280px] bg-[#161a22] border border-white/10 rounded-lg p-6 flex flex-col">
                <h3 className="text-[10px] font-black tracking-[0.2em] text-gray-400 uppercase mb-4">Pocket Crafting</h3>
                <div className="flex-1 flex gap-8">
                    <div className="w-1/2 grid grid-cols-4 gap-2 overflow-y-auto pr-2 custom-scrollbar">
                        {POCKET_RECIPES.map(recipe => (
                            <button key={recipe.id} onClick={() => setSelectedRecipe(recipe)} className={`aspect-square rounded border-2 transition-all flex items-center justify-center relative ${selectedRecipe?.id === recipe.id ? 'bg-white/10 border-yellow-500' : 'bg-black/20 border-white/5 hover:border-white/20'}`}>
                                <span className="text-xl">{getItemEmoji(recipe.result)}</span>
                            </button>
                        ))}
                    </div>
                    <div className="flex-1 bg-black/20 rounded-lg p-4 flex flex-col items-center justify-between border border-white/5">
                        {selectedRecipe && (
                            <>
                                <div className="text-center w-full">
                                    <div className="text-[10px] font-black text-gray-300 mb-2 uppercase tracking-tighter">Requirements</div>
                                    <div className="flex flex-col gap-2">
                                        {selectedRecipe.ingredients.map((ing, i) => (
                                            <div key={i} className="flex items-center gap-2 text-[10px]">
                                                <div className="w-6 h-6 bg-black/40 rounded flex items-center justify-center border border-white/5">{getItemEmoji(ing.type)}</div>
                                                <span className="text-gray-400">x{ing.count} {BlockType[ing.type]}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <button disabled={!canCraft(selectedRecipe)} className={`w-full py-2 rounded text-[10px] font-black uppercase tracking-widest transition-all ${canCraft(selectedRecipe) ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-gray-800 text-gray-500 cursor-not-allowed'}`}>Craft</button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex-1 bg-[#161a22] border border-white/10 rounded-lg p-6 flex flex-col">
                <h3 className="text-[10px] font-black tracking-[0.2em] text-gray-400 uppercase mb-4">Inventory</h3>
                <div className="grid grid-cols-9 gap-1.5">
                    {inventory.main.map((item, i) => (
                        <InventorySlot key={`main-${i}`} item={item} onClick={() => handleSlotClick('main', i)} selected={selectedSlot?.type === 'main' && selectedSlot.index === i} onHover={setHoveredItem} />
                    ))}
                    <div className="col-span-9 h-[1px] bg-white/5 my-1" />
                    {inventory.hotbar.map((item, i) => (
                        <InventorySlot key={`hotbar-${i}`} item={item} hotbarIdx={i + 1} onClick={() => handleSlotClick('hotbar', i)} selected={selectedSlot?.type === 'hotbar' && selectedSlot.index === i} onHover={setHoveredItem} />
                    ))}
                </div>
            </div>
        </div>
      </div>

      <div className="px-16 py-4 flex justify-between items-center bg-black/40 text-[10px] text-gray-500 font-bold uppercase">
          <button onClick={onClose} className="hover:text-white transition-colors"><span className="bg-gray-800 text-gray-300 px-1.5 py-0.5 rounded text-[8px] mr-2">ESC</span> BACK</button>
          <div className="flex gap-8">
              <div className="flex items-center gap-2">MOUSE CLICK TO MOVE ITEMS</div>
              <div className="flex items-center gap-2"><span className="text-yellow-500">HOVER TO VIEW STATS</span></div>
          </div>
      </div>
    </div>
  );
};

const TabButton: React.FC<{ active: boolean; label: string; keyHint: string; onClick: () => void }> = ({ active, label, keyHint, onClick }) => (
    <button onClick={onClick} className={`flex items-center gap-4 pb-4 border-b-2 transition-all relative group ${active ? 'border-yellow-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>
        <span className="text-xs font-black tracking-[0.2em] uppercase">{label}</span>
        <span className="bg-gray-800 text-[9px] px-1.5 py-0.5 rounded font-mono text-gray-400">{keyHint}</span>
    </button>
);

const InventorySlot: React.FC<{ item: InventoryItem | null; hotbarIdx?: number; onClick: () => void; selected: boolean; onHover: (item: InventoryItem | null) => void }> = ({ item, hotbarIdx, onClick, selected, onHover }) => (
    <div 
        onClick={onClick}
        onMouseEnter={() => onHover(item)}
        onMouseLeave={() => onHover(null)}
        className={`aspect-square bg-black/40 rounded-sm border transition-all flex items-center justify-center relative cursor-pointer ${selected ? 'border-yellow-500 bg-white/10' : 'border-white/5 hover:border-white/20 hover:bg-white/5'}`}
    >
        {hotbarIdx && <span className="absolute top-0.5 left-1 text-[7px] font-bold text-gray-600">{hotbarIdx}</span>}
        {item && (
            <>
                <span className="text-2xl">{getItemEmoji(item.type)}</span>
                {item.count > 1 && <span className="absolute bottom-0.5 right-1 text-[9px] font-black text-white drop-shadow-md">{item.count}</span>}
            </>
        )}
    </div>
);

const ArmorSlot: React.FC<{ type: string; item: InventoryItem | null; onClick: () => void; selected: boolean; onHover: (item: InventoryItem | null) => void }> = ({ type, item, onClick, selected, onHover }) => (
    <div 
        onClick={onClick}
        onMouseEnter={() => onHover(item)}
        onMouseLeave={() => onHover(null)}
        className={`w-11 h-11 bg-black/40 border-2 rounded transition-all flex items-center justify-center relative cursor-pointer ${selected ? 'border-yellow-500 shadow-lg' : 'border-white/5 hover:bg-white/5'}`}
    >
        {!item && <span className="opacity-20 text-lg">{type === 'head' ? '🪖' : type === 'chest' ? '👕' : type === 'arms' ? '🥊' : '👖'}</span>}
        {item && <span className="text-xl">{getItemEmoji(item.type)}</span>}
    </div>
);

const StatRow: React.FC<{ icon: string; label: string; value: string; color: string }> = ({ icon, label, value, color }) => (
    <div className="flex items-center gap-3">
        <span className={`text-sm ${color} drop-shadow-sm`}>{icon}</span>
        <div className="flex flex-col">
            <span className="text-[8px] font-black text-gray-500 uppercase tracking-tighter">{label}</span>
            <span className="text-[10px] font-bold text-white leading-none">{value}</span>
        </div>
    </div>
);

function getItemEmoji(type: BlockType): string {
    switch(type) {
        case BlockType.GRASS: return '🌿'; case BlockType.DIRT: return '🟫'; case BlockType.STONE: return '🪨';
        case BlockType.WOOD: return '🪵'; case BlockType.STICK: return '🥢'; case BlockType.WORKBENCH: return '🛠';
        case BlockType.DIAMOND_ORE: return '💎'; default: return '❓';
    }
}
