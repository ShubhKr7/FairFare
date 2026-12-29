import { useNavigate, useLocation } from "react-router-dom";
import { Helmet } from "react-helmet";

import { useLoginStates, useLoginRedirectState } from "../hooks/login/useLoginStates";
import {
  useHandleScrollTop,
  useLoginMount,
  useHandleLoginSubmit,
  useHandleGoogleAuth,
} from "../controllers/login";
import {
  AuroraBackground,
  BackButton,
  LoginCard,
} from "../components/login";

/**
 * Login page — wiring only.
 * All state lives in hooks/log-in, all behaviour in controllers/log-in,
 * all UI in components/log-in.
 */
const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword,
    loading,
    setLoading,
  } = useLoginStates();

  const { redirectPath } = useLoginRedirectState(location);

  const { handleScrollTop } = useHandleScrollTop();

  useLoginMount(navigate, handleScrollTop);

  const { handleSubmit } = useHandleLoginSubmit(
    email,
    password,
    navigate,
    redirectPath,
    setLoading
  );

  const { handleGoogleAuth } = useHandleGoogleAuth(
    navigate,
    redirectPath,
    setLoading
  );

  return (
    <div className="relative min-h-screen w-full bg-[#0a0a0a] overflow-hidden flex items-center justify-center selection:bg-purple-500/30 selection:text-purple-200">
      <Helmet>
        <title>FairFare | Login</title>
        <meta name="description" content="Log in to FairFare to manage your group expenses and split bills with friends" />
        <link rel="canonical" href="https://fairfare-beta.vercel.app/log-in" />
      </Helmet>
      {/* --- BACKGROUND: The Digital Aurora --- */}
      <AuroraBackground />

      {/* --- NAVIGATION: Floating Home Button --- */}
      <BackButton />

      {/* --- MAIN CARD: The Portal --- */}
      <LoginCard
        formProps={{
          onSubmit: handleSubmit,
          email,
          setEmail,
          password,
          setPassword,
          showPassword,
          onToggleShowPassword: toggleShowPassword,
          loading,
          onGoogleAuth: handleGoogleAuth,
        }}
      />
    </div>
  );
};

export default Login;
