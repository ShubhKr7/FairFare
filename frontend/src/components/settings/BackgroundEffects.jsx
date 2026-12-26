// --- BACKGROUND FX (matches profile / change-password) ---
const BackgroundEffects = () => (
  <div className="absolute inset-0 z-0 pointer-events-none">
    <div className="absolute top:[-10%] right:[20%] w-[500px] h-[500px] bg-indigo-900/10 rounded-full blur-[120px]"></div>
    <div className="absolute bottom:[-10%] left:[-10%] w-[400px] h-[400px] bg-fuchsia-900/10 rounded-full blur-[100px]"></div>
    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03]"></div>
  </div>
);

export default BackgroundEffects;
