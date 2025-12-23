
import React, { useState } from 'react';

interface CharacterDisplayProps {
  charImage: string | null;
  charName: string;
  userImage: string | null;
  userName: string;
  dialogue: string;
  onTap: () => void;
  isTalking: boolean;
  statusText: string;
}

const CharacterDisplay: React.FC<CharacterDisplayProps> = ({
  charImage,
  charName,
  userImage,
  userName,
  dialogue,
  onTap,
  isTalking,
  statusText
}) => {
  const [clickAnim, setClickAnim] = useState(false);

  const handleTap = () => {
    setClickAnim(true);
    onTap();
    setTimeout(() => setClickAnim(false), 500);
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-end md:justify-center relative p-2 pb-6">
      
      {/* --- SPEECH BUBBLE --- */}
      <div 
        className={`
          absolute top-2 md:top-8 z-30 w-auto max-w-[90%] text-center pointer-events-none transition-all duration-500
          ${isTalking ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95'}
        `}
      >
        <div className="bg-white/95 backdrop-blur-xl border border-theme-200 px-6 py-3 rounded-2xl shadow-xl relative inline-block">
             <p className="text-sm md:text-base font-bold text-theme-800 leading-relaxed">
               {dialogue}
             </p>
             {/* Tail pointing down */}
             <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-b border-r border-theme-200 transform rotate-45"></div>
        </div>
      </div>

      {/* --- AVATAR CONNECTION AREA --- */}
      <div className="flex items-center justify-center w-full relative mt-8">
        
        {/* Connection Wave (SVG) - Electric / Signal Style */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] h-32 z-0 flex items-center justify-center pointer-events-none opacity-80">
            <svg width="100%" height="100%" viewBox="0 0 300 100" preserveAspectRatio="none" className="overflow-visible">
                <defs>
                    <linearGradient id="electricGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="var(--theme-300)" stopOpacity="0" />
                        <stop offset="20%" stopColor="var(--theme-400)" stopOpacity="0.8" />
                        <stop offset="50%" stopColor="var(--theme-500)" stopOpacity="1" />
                        <stop offset="80%" stopColor="var(--theme-400)" stopOpacity="0.8" />
                        <stop offset="100%" stopColor="var(--theme-300)" stopOpacity="0" />
                    </linearGradient>
                    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                        <feMerge>
                            <feMergeNode in="coloredBlur"/>
                            <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                    </filter>
                </defs>
                
                {/* The Electric Path - Jagged and Active */}
                <path 
                  d="M 0,50 L 80,50 L 90,20 L 100,80 L 110,30 L 120,70 L 130,50 L 170,50 L 180,10 L 190,90 L 200,40 L 210,60 L 220,50 L 300,50" 
                  fill="none" 
                  stroke="url(#electricGradient)" 
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#neonGlow)"
                  className="animate-pulse"
                />
                
                {/* Secondary Ghost Path for vibration effect */}
                 <path 
                  d="M 0,50 L 80,50 L 90,20 L 100,80 L 110,30 L 120,70 L 130,50 L 170,50 L 180,10 L 190,90 L 200,40 L 210,60 L 220,50 L 300,50" 
                  fill="none" 
                  stroke="white" 
                  strokeWidth="1"
                  strokeOpacity="0.5"
                  className="translate-x-[1px] translate-y-[1px]"
                />

                {/* Moving Signal Particle */}
                <circle r="4" fill="white" className="drop-shadow-[0_0_8px_rgba(255,255,255,1)]">
                    <animateMotion 
                        dur="2s" 
                        repeatCount="indefinite" 
                        path="M 0,50 L 80,50 L 90,20 L 100,80 L 110,30 L 120,70 L 130,50 L 170,50 L 180,10 L 190,90 L 200,40 L 210,60 L 220,50 L 300,50"
                        calcMode="linear"
                    />
                </circle>
            </svg>
        </div>

        {/* --- LEFT: USER AVATAR --- */}
        <div className="relative z-10 flex flex-col items-center gap-2 transition-transform hover:scale-105 duration-300 mr-12 md:mr-20">
            <div className="relative w-32 h-32 md:w-52 md:h-52 rounded-full border-[4px] border-white shadow-xl shadow-theme-100 overflow-hidden bg-gray-50">
                {userImage ? (
                    <img src={userImage} alt="User" className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-theme-50 text-theme-300">
                        <span className="text-sm font-bold">Me</span>
                    </div>
                )}
            </div>
            <div className="px-4 py-1 rounded-full bg-white/60 border border-white/40 backdrop-blur-sm shadow-sm">
                <span className="text-xs md:text-sm font-bold text-gray-600">
                    {userName}
                </span>
            </div>
        </div>

        {/* --- RIGHT: CHARACTER AVATAR --- */}
        <div 
            className="relative z-10 flex flex-col items-center gap-2 cursor-pointer group ml-12 md:ml-20" 
            onClick={handleTap}
        >
            {/* Click Feedback Ripple */}
            {clickAnim && (
                <div className="absolute inset-0 rounded-full border-4 border-theme-300 animate-ping opacity-50"></div>
            )}
            
            <div className={`relative w-32 h-32 md:w-52 md:h-52 rounded-full border-[4px] border-white shadow-2xl shadow-theme-300/40 overflow-hidden bg-white transition-transform duration-200 ${clickAnim ? 'scale-90' : 'group-hover:scale-105'}`}>
                 {charImage ? (
                    <img src={charImage} alt={charName} className="w-full h-full object-cover" />
                 ) : (
                     /* CHANGED: Point to root assets folder */
                     <img 
                      src="assets/default_char.png" 
                      alt="Default" 
                      className="w-full h-full object-cover opacity-95"
                    />
                 )}
            </div>
            
            <div className="px-4 py-1 rounded-full bg-white/80 border border-white backdrop-blur-sm shadow-sm flex items-center gap-1.5">
                <span className="text-xs md:text-sm font-bold text-theme-600">{charName}</span>
                <div className={`w-2 h-2 rounded-full ${isTalking ? 'bg-green-400 animate-pulse' : 'bg-gray-300'}`}></div>
            </div>
        </div>
      </div>
      
    </div>
  );
};

export default CharacterDisplay;
