
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameEngine } from '../engine/GameEngine';
import { WorldData, MapMarker } from '../types';

interface MapOverlayProps {
  worldData: WorldData;
  engine: GameEngine;
  onClose: () => void;
  onUpdateMarkers: (markers: MapMarker[]) => void;
}

export const MapOverlay: React.FC<MapOverlayProps> = ({ worldData, engine, onClose, onUpdateMarkers }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(2); 
  const [offset, setOffset] = useState({ x: 0, z: 0 });
  const [markers, setMarkers] = useState<MapMarker[]>(worldData.markers || []);
  const [activeTab, setActiveTab] = useState('MAPA');

  const playerPos = engine.camera.position;
  const revealedChunks = engine.getRevealedChunks();

  useEffect(() => {
    setOffset({ 
      x: -playerPos[0] * zoom, 
      z: -playerPos[2] * zoom 
    });
  }, []);

  const getBiomeColor = (cx: number, cz: number) => {
    const val = Math.abs(Math.sin(cx * 0.13 + worldData.seed) + Math.cos(cz * 0.17 + worldData.seed));
    if (val > 1.4) return { fill: '#1b4332', edge: '#081c15' }; 
    if (val > 1.1) return { fill: '#2d6a4f', edge: '#1b4332' }; 
    if (val > 0.7) return { fill: '#74c69d', edge: '#40916c' }; 
    if (val > 0.4) return { fill: '#ffddd2', edge: '#e29578' }; 
    return { fill: '#0077b6', edge: '#023e8a' }; 
  };

  const drawMap = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false })!;
    const { width, height } = canvas;
    const centerX = width / 2;
    const centerZ = height / 2;

    ctx.fillStyle = '#08090b';
    ctx.fillRect(0, 0, width, height);

    const CHUNK_SIZE = 16;
    const chunkSizePx = CHUNK_SIZE * zoom;

    revealedChunks.forEach(key => {
      const [cx, cz] = key.split(',').map(Number);
      const wx = cx * CHUNK_SIZE;
      const wz = cz * CHUNK_SIZE;

      const drawX = centerX + offset.x + wx * zoom;
      const drawZ = centerZ + offset.z + wz * zoom;

      if (drawX + chunkSizePx < 0 || drawX > width || drawZ + chunkSizePx < 0 || drawZ > height) return;

      const colors = getBiomeColor(cx, cz);
      ctx.fillStyle = colors.fill;
      ctx.fillRect(drawX, drawZ, chunkSizePx, chunkSizePx);
      ctx.strokeStyle = colors.edge;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(drawX, drawZ, chunkSizePx, chunkSizePx);
    });

    markers.forEach(marker => {
      const mx = centerX + offset.x + marker.x * zoom;
      const mz = centerZ + offset.z + marker.z * zoom;
      if (marker.type === 'custom') {
        ctx.fillStyle = marker.color || '#fbbf24';
        ctx.beginPath(); ctx.arc(mx, mz, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'white'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.fillStyle = 'white'; ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillText(marker.label, mx, mz + 18);
    });

    const px = centerX + offset.x + playerPos[0] * zoom;
    const pz = centerZ + offset.z + playerPos[2] * zoom;
    const yaw = engine.camera.rotation[1];
    ctx.save(); ctx.translate(px, pz); ctx.rotate(yaw);
    ctx.fillStyle = '#3b82f6'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(9, 9); ctx.lineTo(0, 4); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'white'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();

  }, [zoom, offset, markers, playerPos, revealedChunks, engine, worldData]);

  useEffect(() => {
    drawMap();
    const handleResize = () => { if (canvasRef.current) { canvasRef.current.width = window.innerWidth; canvasRef.current.height = window.innerHeight; drawMap(); } };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, [drawMap]);

  const handleWheel = (e: React.WheelEvent) => {
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(z => Math.max(0.2, Math.min(20, z * delta)));
  };

  return (
    <div className="absolute inset-0 z-[60] flex flex-col bg-[#0a0b0d]/95 animate-in fade-in duration-500 overflow-hidden mc-font">
      <div className="w-full flex items-center justify-between px-16 py-8 border-b border-white/5 bg-[#121418]">
        <div className="flex gap-16">
            <TabButton active={activeTab === 'MAPA'} onClick={() => setActiveTab('MAPA')} label="MAPA" keyHint="M" />
        </div>
        <button onClick={onClose} className="bg-white/5 hover:bg-white/10 px-6 py-2 rounded-lg border border-white/10 transition-all text-xs font-bold uppercase tracking-widest">Atrás (ESC)</button>
      </div>
      <div className="flex-1 relative overflow-hidden cursor-move">
        <canvas 
          ref={canvasRef} 
          onWheel={handleWheel} 
          onMouseDown={e => {
            const lastX = e.clientX;
            const lastY = e.clientY;
            const onMove = (me: MouseEvent) => {
              setOffset(prev => ({ x: prev.x + (me.clientX - lastX), z: prev.z + (me.clientY - lastY) }));
              // Nota: Esta es una simplificación, para un pan perfecto se requiere un ref para el estado anterior
            };
            const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
          }}
          className="w-full h-full" 
        />
      </div>
    </div>
  );
};

const TabButton: React.FC<{ active: boolean; onClick: () => void; label: string; keyHint: string }> = ({ active, onClick, label, keyHint }) => (
  <button onClick={onClick} className={`flex items-center gap-4 pb-4 transition-all border-b-2 relative group ${active ? 'border-yellow-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}>
    <span className={`text-xs font-black tracking-[0.2em] uppercase transition-colors ${active ? 'text-white' : 'text-gray-500'}`}>{label}</span>
    <span className="bg-[#2d323e] text-[9px] px-2 py-0.5 rounded text-gray-400 font-mono font-bold">{keyHint}</span>
  </button>
);
