import { useEffect, useState, useRef } from "react";
import Cookies from "js-cookie";

/**
 * Custom hook that owns ALL useState and useRef for Profile page.
 * The page component receives everything through returned values — zero useState live on it.
 */

// --- UPI Constants ---
const UPI_BANK_HANDLES = new Set([
  "ybl", "paytm", "phonepe", "gpay", "bhim", "upi",
  "ptaxis", "ptyes", "ptsbi", "ptfbl", "ptkbl", "ptkvb", "ptcan", "ptcbl", "ptnbl",
  "ptiob", "ptvbl", "ptbob", "ptpn", "ptind", "ptall", "ptsynd", "ptcorp", "ptvij",
  "ptmah", "ptdcb", "ptrbl", "ptbandhan", "ptidbi", "ptindus", "ptsib", "ptcity",
  "pttmb", "ptesaf", "ptfino", "ptequitas", "ptutkarsh", "ptujjivan", "ptsuryoday",
  "ptjio", "ptairtel", "ptpost", "ptlbb", "ptdhan", "ptkotak", "pthdfc", "pticici",
  "ptfederal", "ppybl", "ppbl", "ppaxis", "ppkbl", "ppkvb", "ppicici", "ppkotak",
  "pplnb", "ppsbi", "pphdfc", "ppfbl", "ppbob", "ppnbl", "ppvbl", "ppidbi", "ppindus",
  "ppyes", "ppcan", "ppdcb", "ppbandhan", "ppcity", "pptmb", "ppesaf", "ppfino",
  "ppequitas", "pputkarsh", "ppujjivan", "ppsuryoday", "ppjio", "ppairtel", "pppost",
  "pplbb", "ppdhan", "ppfederal", "fbl", "federal", "axis", "kotak", "sbi", "oksbi",
  "icici", "okicici", "okaxis", "okhdfc", "okkotak", "hdfc", "hdfcbank", "idbi",
  "boi", "pnb", "can", "canarabank", "sib", "south", "indus", "indusind",
  "kotakmahindra", "rbl", "rblbank", "bandhan", "bandhanbank", "dcb", "dcbbank",
  "idfc", "idfcfirst", "yes", "yesbank", "ubi", "unionbank", "iob", "iobank",
  "central", "centralbank", "indian", "indianbank", "bob", "bankofbaroda",
  "pnbindia", "mah", "maharashtra", "syn", "syndicate", "vij", "vijaya",
  "corp", "corporation", "andhra", "andhrabank", "all", "allahabad", "kbl",
  "karnataka", "kvb", "karur", "city", "cityunion", "tmb", "tamilnad", "lbb",
  "lvs", "dhan", "dhanlaxmi", "fino", "finv", "equitas", "esaf", "esafbank",
  "janabank", "utkarsh", "ujjivan", "suryoday", "north", "fincare", "airtel",
  "airtelbank", "jio", "jiobank", "post", "ippb", "freecharge", "mobikwik",
  "amazon", "amazonpay", "flipkart", "juspay", "bharatpe", "bharatpepay",
  "cred", "payu", "billdesk", "razorpay", "cashfree", "jpmc", "sc", "scb",
  "hsbc", "citi", "db", "bnp", "barclays", "sbm", "iciciindia", "sbiupi",
  "hdfcupi", "axisupi", "kotakupi", "pnbupi", "bobupi", "canupi", "unionupi",
  "indianupi", "centralupi", "mahaupi", "idbiupe", "rblupi", "federalupi",
  "bandhanupi", "dcbupi", "idfcupi", "yesupi", "kvbupi", "cityupi", "tmbupi",
  "esafupi", "utkarshupi", "ujjivanupi", "suryodayupi",
]);

const UPI_REGEX = /^[a-zA-Z0-9._-]{2,50}@[a-zA-Z0-9]{2,10}$/;

const isValidUpi = (vpa) => {
  if (!vpa) return false;
  if (!UPI_REGEX.test(vpa)) return false;
  const handle = vpa.split("@")[1].toLowerCase();
  return UPI_BANK_HANDLES.has(handle);
};

// --- useUserId ---
export const useUserId = () => {
  const [userId, setUserId] = useState(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return parsed._id || parsed.id || null;
      } catch {
        return null;
      }
    }
    return null;
  });

  useEffect(() => {
    const currentUserId = Cookies.get("id");
    if (currentUserId) {
      setUserId(currentUserId);
    }
  }, []);

  return { userId, setUserId };
};

// --- useProfile ---
export const useProfile = (initialProfile = {}) => {
  const [profile, setProfile] = useState({
    username: "",
    email: "",
    upiId: "",
    gender: "",
    ...initialProfile,
  });
  const [username, setUsername] = useState("");

  return {
    profile,
    setProfile,
    username,
    setUsername,
  };
};

// --- useUsernameValidation ---
export const useUsernameValidation = () => {
  const [isUsernameAvailable, setIsUsernameAvailable] = useState(true);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const controllerRef = useRef(null);

  return {
    isUsernameAvailable,
    setIsUsernameAvailable,
    checkingUsername,
    setCheckingUsername,
    debouncedQuery,
    setDebouncedQuery,
    controllerRef,
  };
};

// --- useFileUpload ---
export const useFileUpload = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [selectedAvatarPath, setSelectedAvatarPath] = useState(null);
  const [isHoveringPhoto, setIsHoveringPhoto] = useState(false);

  return {
    file,
    setFile,
    preview,
    setPreview,
    uploading,
    setUploading,
    selectedAvatarPath,
    setSelectedAvatarPath,
    isHoveringPhoto,
    setIsHoveringPhoto,
  };
};

// --- useUpiError ---
export const useUpiError = () => {
  const [upiError, setUpiError] = useState("");

  return {
    upiError,
    setUpiError,
  };
};

// --- useSignOutConfirm ---
export const useSignOutConfirm = () => {
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  return {
    showSignOutConfirm,
    setShowSignOutConfirm,
  };
};

// --- useUser ---
export const useUser = () => {
  const [user, setUser] = useState(null);

  return {
    user,
    setUser,
  };
};

// --- Combined hook ---
export const useProfileStates = () => {
  const userIdState = useUserId();
  const profileState = useProfile();
  const usernameValidationState = useUsernameValidation();
  const fileUploadState = useFileUpload();
  const upiErrorState = useUpiError();
  const signOutConfirmState = useSignOutConfirm();
  const userState = useUser();

  return {
    // User ID
    useUserId: userIdState,
    // Profile
    useProfile: profileState,
    // Username validation
    useUsernameValidation: usernameValidationState,
    // File upload
    useFileUpload: fileUploadState,
    // UPI error
    useUpiError: upiErrorState,
    // Sign out confirm
    useSignOutConfirm: signOutConfirmState,
    // User
    useUser: userState,
  };
};

export { isValidUpi };