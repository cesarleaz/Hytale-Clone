
import React from 'react';

interface PauseMenuProps {
  onResume: () => void;
  onSaveAndQuit: () => void;
  onSettings: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({ onResume, onSaveAndQuit, onSettings }) => {
  return (
    <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-[40] mc-font backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-[#1a1d23] p-12 border-2 border-gray-700 rounded-xl w-full max-w-md text-center shadow-[0_0_50px_rgba(0,0,0,0.5)]">
        <h2 className="text-4xl mb-12 tracking-widest uppercase text-white drop-shadow-lg italic font-black">Paused</h2>
        
        <div className="flex flex-col gap-4">
          <MenuButton onClick={onResume} primary>Resume</MenuButton>
          <MenuButton onClick={onSettings}>Settings</MenuButton>
          <div className="h-4" />
          <MenuButton onClick={onSaveAndQuit} className="bg-red-900/40 text-red-400 hover:bg-red-800/60 border-red-900/50">Save & Quit to Menu</MenuButton>
        </div>
        
        <p className="mt-8 text-[9px] text-gray-600 font-bold uppercase tracking-[0.3em]">Game will be exported as JSON</p>
      </div>
    </div>
  );
};

const MenuButton: React.FC<{ children: React.ReactNode; onClick: () => void; primary?: boolean; className?: string }> = ({ children, onClick, primary, className }) => (
  <button 
    onClick={onClick}
    className={`w-full py-4 px-8 text-sm font-black tracking-widest uppercase rounded border-b-4 transition-all active:scale-[0.98] active:border-b-0 ${
      primary 
      ? 'bg-yellow-600 hover:bg-yellow-500 border-yellow-800 text-black' 
      : 'bg-gray-800 hover:bg-gray-700 border-gray-900 text-gray-300'
    } ${className}`}
  >
    {children}
  </button>
);
