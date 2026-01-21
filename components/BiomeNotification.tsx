
import React, { useEffect, useState } from 'react';

interface BiomeNotificationProps {
  biomeName: string;
}

export const BiomeNotification: React.FC<BiomeNotificationProps> = ({ biomeName }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (biomeName) {
      setVisible(true);
      const timer = setTimeout(() => setVisible(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [biomeName]);

  return (
    <div 
      className={`absolute top-24 left-1/2 -translate-x-1/2 pointer-events-none z-[90] transition-all duration-700 ease-in-out ${
        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-4 scale-95'
      }`}
    >
      <div className="flex flex-col items-center">
        <div className="text-[10px] font-black tracking-[0.4em] text-yellow-500/60 uppercase mb-1 drop-shadow-md">Nuevo Bioma Descubierto</div>
        <div className="relative px-12 py-2">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-500/10 to-transparent" />
            <h2 className="text-3xl font-black text-white uppercase tracking-[0.2em] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] mc-font">
              {biomeName}
            </h2>
            <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-yellow-500 to-transparent opacity-50" />
        </div>
      </div>
    </div>
  );
};
