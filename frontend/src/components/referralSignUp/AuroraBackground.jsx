/**
 * Background: The Digital Aurora — two blurred gradient orbs (indigo +
 * fuchsia) plus a subtle grain overlay. Purely decorative, no props.
 */
export const AuroraBackground = () => (
  <div className="absolute inset-0 z-0 pointer-events-none">
    <div className="absolute top-[-20%] right-[-10%] w-[70%] h-[70%] bg-indigo-900/20 rounded-full blur-[120px] animate-pulse-slow"></div>
    <div className="absolute bottom-[-20%] left-[-10%] w-[70%] h-[70%] bg-fuchsia-900/20 rounded-full blur-[120px] animate-pulse-slow delay-1000"></div>
    {/* Noise overlay */}
    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05]"></div>

    {/* Animation Styles */}
    <style>{`
      @keyframes pulse-slow {
        0%, 100% { opacity: 0.2; transform: scale(1); }
        50% { opacity: 0.3; transform: scale(1.1); }
      }
      .animate-pulse-slow {
        animation: pulse-slow 8s ease-in-out infinite;
      }
    `}</style>
  </div>
);
