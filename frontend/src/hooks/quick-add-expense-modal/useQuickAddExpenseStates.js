import { useState, useRef } from "react";

/**
 * Custom hook that owns ALL useState and useRef for the QuickAddExpenseModal page.
 * The page component receives everything through returned values — zero useState live on it.
 *
 * useQuickAddExpenseStates({ initialMode }) returns a flat object with:
 *   - mode: "personal" (default) | "group" | "friends"
 *   - personal expense fields (description, amount, loading)
 *   - group selection (trips, searchQuery, tripsLoading)
 *   - friends / split state (friends, selectedFriends, splitMode, customAmounts, paidBy, ...)
 *   - AI magic fields (magicPrompt, isMagicLoading, isListening, ...)
 *   - refs (recognitionRef, prefillImageRef)
 *   - successOverlay
 */
export const useQuickAddExpenseStates = ({ initialMode }) => {
  // Mode: "personal" (default), "group", or "friends"
  // initialMode + prefill let other flows (e.g. UPI screenshot handoff) open
  // the modal already inside the friends section with details filled in
  const [mode, setMode] = useState(initialMode || "personal");

  // Personal expense fields
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  // Group selection
  const [trips, setTrips] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [tripsLoading, setTripsLoading] = useState(false);

  const [friends, setFriends] = useState([]);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [splitMode, setSplitMode] = useState("equally");
  const [customAmounts, setCustomAmounts] = useState({});
  const [paidBy, setPaidBy] = useState("");
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [isFriendsFormOpen, setIsFriendsFormOpen] = useState(false);
  const [includeMe, setIncludeMe] = useState(true);

  // AI magic fields
  const [magicPrompt, setMagicPrompt] = useState("");
  const [isMagicLoading, setIsMagicLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [highlightFields, setHighlightFields] = useState(false);
  const recognitionRef = useRef(null);

  // Success overlay
  const [successOverlay, setSuccessOverlay] = useState(null); // { amount, description }

  // Base64 data URL of a UPI screenshot handed off from the scan popup
  // (sessionStorage can't carry File objects); rebuilt into a File at
  // submit time. In-transit only — the backend stores just the Cloudinary URL.
  const prefillImageRef = useRef(null);

  return {
    mode, setMode,
    description, setDescription,
    amount, setAmount,
    loading, setLoading,
    trips, setTrips,
    searchQuery, setSearchQuery,
    tripsLoading, setTripsLoading,
    friends, setFriends,
    selectedFriends, setSelectedFriends,
    splitMode, setSplitMode,
    customAmounts, setCustomAmounts,
    paidBy, setPaidBy,
    friendsLoading, setFriendsLoading,
    isFriendsFormOpen, setIsFriendsFormOpen,
    includeMe, setIncludeMe,
    magicPrompt, setMagicPrompt,
    isMagicLoading, setIsMagicLoading,
    isListening, setIsListening,
    showManual, setShowManual,
    highlightFields, setHighlightFields,
    recognitionRef,
    successOverlay, setSuccessOverlay,
    prefillImageRef,
  };
};
