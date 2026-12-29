import { Link } from "react-router-dom";

/**
 * Footer: "Already have an account? Log In" link. Purely presentational.
 */
export const AuthFooter = () => (
  <div className="text-center pt-2">
    <span className="text-white/40 text-sm">
      Already have an account?{" "}
    </span>
    <Link
      to="/log-in"
      className="text-white font-medium hover:underline decoration-white/30 underline-offset-4"
    >
      Log In
    </Link>
  </div>
);
