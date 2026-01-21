
import React, { useState } from 'react';
import { GameSettings, ControlBindings } from '../types';

interface SettingsScreenProps {
  settings: GameSettings;
  setSettings: React.Dispatch<React.SetStateAction<GameSettings>>;
  onBack: () => void;
}

type Tab = 'VIDEO' | 'AUDIO' | 'CONTROLS' | 'GAMEPLAY';

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ settings, setSettings, onBack }) => {
  const [activeTab, setActiveTab] = useState<Tab>('VIDEO');
  const [bindingKey, setBindingKey] = useState<keyof ControlBindings | null>(null);

  const tabs: Tab[] = ['VIDEO', 'AUDIO', 'CONTROLS'];

  const handleKeyBind = (keyCode: string) => {
    if (!bindingKey) return;
    
    // Check for conflicts
    const conflict = Object.entries(settings.controls).find(([key, val]) => val === keyCode && key !== bindingKey);
    
    if (conflict) {
      alert(`Key ${keyCode} is already assigned to ${conflict[0]}`);
    } else {
      setSettings(prev => ({
        ...prev,
        controls: {
          ...prev.controls,
          [bindingKey]: keyCode
        }
      }));
    }
    setBindingKey(null);
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#1a1d23] flex flex-col items-center">
      {/* Header */}
      <div className="w-full max-w-5xl mt-12 mb-8 text-center">
        <h1 className="text-4xl tracking-widest text-[#f0f0f0] uppercase mb-8">Settings</h1>
        <div className="flex justify-center border-b border-gray-700/50">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-12 py-3 text-sm font-bold tracking-widest transition-all ${
                activeTab === tab 
                ? 'text-yellow-500 border-b-2 border-yellow-500' 
                : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="w-full max-w-4xl flex-1 overflow-y-auto px-4 custom-scrollbar">
        <div className="bg-[#242832]/50 p-8 rounded-xl border border-gray-700/30 backdrop-blur-md">
          {activeTab === 'VIDEO' && (
            <div className="flex flex-col gap-8">
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Rendering</h2>
              <SliderSetting 
                label="View Distance" 
                value={settings.renderDistance} 
                min={2} max={16} 
                onChange={v => setSettings(s => ({...s, renderDistance: v}))}
              />
              <SliderSetting 
                label="FOV" 
                value={settings.fov} 
                min={30} max={110} 
                onChange={v => setSettings(s => ({...s, fov: v}))}
              />
              <SliderSetting 
                label="Brightness" 
                value={Math.round(settings.brightness * 100)} 
                min={0} max={100} suffix="%"
                onChange={v => setSettings(s => ({...s, brightness: v / 100}))}
              />
              <ToggleSetting 
                label="Beautiful Sky" 
                value={settings.beautifulSky}
                onChange={v => setSettings(s => ({...s, beautifulSky: v}))}
              />
            </div>
          )}

          {activeTab === 'AUDIO' && (
            <div className="flex flex-col gap-8">
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Audio Levels</h2>
              <SliderSetting 
                label="Master Volume" 
                value={Math.round(settings.volume * 100)} 
                min={0} max={100} suffix="%"
                onChange={v => setSettings(s => ({...s, volume: v / 100}))}
              />
            </div>
          )}

          {activeTab === 'CONTROLS' && (
            <div className="flex flex-col gap-6">
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Movement & Actions</h2>
              <ControlRow label="Move Forward" action="forward" bind={settings.controls.forward} onBind={() => setBindingKey('forward')} />
              <ControlRow label="Move Backward" action="backward" bind={settings.controls.backward} onBind={() => setBindingKey('backward')} />
              <ControlRow label="Move Left" action="left" bind={settings.controls.left} onBind={() => setBindingKey('left')} />
              <ControlRow label="Move Right" action="right" bind={settings.controls.right} onBind={() => setBindingKey('right')} />
              <ControlRow label="Jump" action="jump" bind={settings.controls.jump} onBind={() => setBindingKey('jump')} />
              <ControlRow label="Sprint" action="sprint" bind={settings.controls.sprint} onBind={() => setBindingKey('sprint')} />
              <ControlRow label="Inventory" action="inventory" bind={settings.controls.inventory} onBind={() => setBindingKey('inventory')} />
              {/* Added Map control row */}
              <ControlRow label="Map" action="map" bind={settings.controls.map} onBind={() => setBindingKey('map')} />
              {/* Added Chat control row */}
              <ControlRow label="Chat" action="chat" bind={settings.controls.chat} onBind={() => setBindingKey('chat')} />
              {/* Added Debug control row */}
              <ControlRow label="Debug Overlay" action="debug" bind={settings.controls.debug} onBind={() => setBindingKey('debug')} />
              {/* Added Toggle Mode control row */}
              <ControlRow label="Toggle Gamemode" action="toggleMode" bind={settings.controls.toggleMode} onBind={() => setBindingKey('toggleMode')} />
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="w-full max-w-5xl py-8 flex justify-between items-center px-4">
        <button 
          onClick={onBack}
          className="bg-gray-700/50 hover:bg-gray-600 px-8 py-2 rounded-md text-sm border border-gray-600 transition-all active:scale-95"
        >
          ESC Back
        </button>
        <button 
          onClick={() => setSettings(s => ({...s, controls: { ...DEFAULT_CONTROLS }}))}
          className="bg-red-900/20 hover:bg-red-800/40 text-red-400 px-6 py-2 rounded-md text-sm border border-red-900/50 transition-all"
        >
          Reset to Defaults
        </button>
      </div>

      {/* Binding Modal */}
      {bindingKey && (
        <KeyBindModal action={bindingKey} onKey={handleKeyBind} onCancel={() => setBindingKey(null)} />
      )}
    </div>
  );
};

// Fix: Added missing 'map', 'chat', 'debug' and 'toggleMode' properties to DEFAULT_CONTROLS to match ControlBindings type
const DEFAULT_CONTROLS: ControlBindings = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  inventory: 'Tab',
  pause: 'Escape',
  map: 'KeyM',
  chat: 'KeyT',
  debug: 'F7',
  toggleMode: 'KeyO'
};

const SliderSetting: React.FC<{ label: string; value: number; min: number; max: number; suffix?: string; onChange: (v: number) => void }> = ({ label, value, min, max, suffix = '', onChange }) => (
  <div className="flex items-center justify-between">
    <span className="text-gray-300 text-sm font-medium">{label}</span>
    <div className="flex items-center gap-4 w-64">
      <input 
        type="range" min={min} max={max} value={value}
        onChange={e => onChange(parseInt(e.target.value))}
        className="flex-1 accent-yellow-500 h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer"
      />
      <span className="text-gray-400 text-sm w-12 text-right">{value}{suffix}</span>
    </div>
  </div>
);

const ToggleSetting: React.FC<{ label: string; value: boolean; onChange: (v: boolean) => void }> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between">
    <span className="text-gray-300 text-sm font-medium">{label}</span>
    <button 
      onClick={() => onChange(!value)}
      className={`w-14 h-7 rounded-full transition-all relative ${value ? 'bg-yellow-500' : 'bg-gray-700'}`}
    >
      <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${value ? 'left-8' : 'left-1'}`} />
    </button>
  </div>
);

const ControlRow: React.FC<{ label: string; action: string; bind: string; onBind: () => void }> = ({ label, bind, onBind }) => (
  <div className="flex items-center justify-between group">
    <span className="text-gray-300 text-sm font-medium">{label}</span>
    <div className="flex items-center gap-2">
      <button 
        onClick={onBind}
        className="w-48 bg-[#2d323e] hover:bg-[#3d4454] border border-gray-600/50 py-2 rounded text-xs font-bold text-gray-200 uppercase tracking-widest transition-all"
      >
        {bind.replace('Key', '').replace('ShiftLeft', 'L-SHIFT')}
      </button>
      <button className="bg-gray-800 p-2 rounded text-gray-500 hover:text-white transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  </div>
);

const KeyBindModal: React.FC<{ action: string; onKey: (code: string) => void; onCancel: () => void }> = ({ action, onKey, onCancel }) => {
  React.useEffect(() => {
    const handleDown = (e: KeyboardEvent) => {
      e.preventDefault();
      onKey(e.code);
    };
    window.addEventListener('keydown', handleDown);
    return () => window.removeEventListener('keydown', handleDown);
  }, []);

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center">
      <div className="bg-[#1a1d23] p-12 rounded-2xl border border-yellow-500/30 text-center max-w-sm w-full animate-in zoom-in-95 duration-200">
        <h3 className="text-2xl font-bold mb-4 text-yellow-500">Awaiting Key...</h3>
        <p className="text-gray-400 text-sm mb-8">Press any key to assign to <span className="text-white font-bold">{action.toUpperCase()}</span></p>
        <button 
          onClick={onCancel}
          className="text-xs uppercase tracking-widest text-gray-500 hover:text-white"
        >
          Click to Cancel
        </button>
      </div>
    </div>
  );
};
