import logo from "../../../public/newIconV3-192x192.png";

/**
 * Card header: logo, title, and tagline. Purely presentational.
 */
export const SignUpHeader = () => (
  <div className="text-center mb-8">
    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-tr from-white/10 to-transparent border border-white/10 mb-4 shadow-lg">
      <img src={logo} alt="FairFare" className="w-6 h-6 object-contain" />
    </div>
    <h1 className="text-3xl font-bold text-white tracking-tight">
      Create Account
    </h1>
    <p className="text-white/40 text-sm mt-2">
      Join the future of social finance.
    </p>
  </div>
);
