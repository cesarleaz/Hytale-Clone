
import React from 'react';
import { DebugInfo } from '../types';

interface DebugOverlayProps {
  info: DebugInfo;
}

export const DebugOverlay: React.FC<DebugOverlayProps> = ({ info }) => {
  return (
    <div className="absolute inset-0 pointer-events-none z-[100] p-6 flex flex-col items-end gap-4 font-mono text-[11px] leading-tight">
      
      {/* SYSTEM PANEL */}
      <div className="w-80 bg-black/70 border-l-2 border-blue-500 p-3 text-blue-200">
        <h3 className="font-bold text-blue-400 mb-1 border-b border-blue-500/30 pb-1">SYSTEM</h3>
        <div>Version: <span className="text-white">{info.system.version}</span></div>
        <div>Config: <span className="text-white">{info.system.config}</span></div>
        <div>Server: <span className="text-white">{info.system.server}</span></div>
        <div>Assets: <span className="text-white">{info.system.assets}</span></div>
      </div>

      {/* RENDERING PANEL */}
      <div className="w-80 bg-black/70 border-l-2 border-cyan-500 p-3 text-cyan-200">
        <h3 className="font-bold text-cyan-400 mb-1 border-b border-cyan-500/30 pb-1">RENDERING</h3>
        <div className="truncate">GPU: <span className="text-white">{info.rendering.gpu}</span></div>
        <div>Res: <span className="text-white">{info.rendering.resolution}</span></div>
        <div>Draws/Tris: <span className="text-white">{info.rendering.draws}</span></div>
        <div>Chunks: <span className="text-white">{info.rendering.chunks}</span></div>
        <div>FPS: <span className="text-white">{info.rendering.fps}</span></div>
      </div>

      {/* WORLD PANEL */}
      <div className="w-80 bg-black/70 border-l-2 border-yellow-500 p-3 text-yellow-200">
        <h3 className="font-bold text-yellow-400 mb-1 border-b border-yellow-500/30 pb-1">WORLD</h3>
        <div>Position: <span className="text-white">{info.world.pos[0].toFixed(3)}, {info.world.pos[1].toFixed(3)}, {info.world.pos[2].toFixed(3)}</span></div>
        <div>Chunk: <span className="text-white">({info.world.chunk[0]}, {info.world.chunk[1]}, {info.world.chunk[2]})</span></div>
        <div>Biome: <span className="text-white uppercase">{info.world.biome}</span></div>
        <div>Time: <span className="text-white">{info.world.time}</span></div>
        <div>Light: <span className="text-white">{info.world.light}</span></div>
        <div>State: <span className="text-white uppercase">{info.world.state}</span></div>
      </div>

    </div>
  );
};
