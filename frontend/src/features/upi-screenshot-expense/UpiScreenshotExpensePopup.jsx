/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  CheckCircle,
  ImagePlus,
  Loader2,
  ScanLine,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import api from "../../utils/api";
import toast from "react-hot-toast";
import Cookies from "js-cookie";

// Phase 1: UPI screenshot quick-expense popup (frontend only).
// Flow: pick a screenshot -> AI parses amount/title immediately -> review/edit if needed
// -> choose type (personal / group / friend) -> hand off to existing screens/endpoints.
// AI-powered extraction first, manual input as fallback if AI can't parse.
// Cloudinary upload + Phase 2 AI metadata improvements arrive later.
const UpiScreenshotExpensePopup = ({ isOpen, onClose, initialFile }) => {
  const navigate = useNavigate();
  const API_BASE = import.meta.env.VITE_API_BASE_URL;

  // AI parsing state. The parse-image step now returns ONLY { amount, title };
  // the Cloudinary upload happens later, at submit time, from the raw file.
  const [aiParsing, setAIParsing] = useState(false);
  const [aiResult, setAIResult] = useState({ amount: null, title: null });

  // base64 data URL of the picked screenshot, produced on demand for the
  // group / friend handoffs (a File cannot be serialized into sessionStorage
  // or history state). Never stored in the DB — only the Cloudinary URL is.
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageSrc, setImageSrc] = useState(null);
  const [imageDataUrl, setImageDataUrl] = useState(null);

  // Details to review/edit (filled manually or by AI)
  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState("");

  // Expense type: personal | group | friend
  const [expenseType, setExpenseType] = useState("personal");

  // Groups
  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);

  // Friends (multi-select)
  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(false);
  const [selectedFriends, setSelectedFriends] = useState([]);

  const [loading, setLoading] = useState(false);
  // Separate inputs so the user can explicitly open the camera or the gallery.
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  // Lazy-load groups/friends when their type is selected
  useEffect(() => {
    const userId = Cookies.get("id");
    if (!userId || !isOpen) return;

    if (expenseType === "group" && groups.length === 0) {
      (async () => {
        try {
          setGroupsLoading(true);
          const response = await api.get(`/group/user-groups/${userId}`);
          if (response.status === 200 && Array.isArray(response.data)) {
            setGroups(response.data.filter((g) => g && g.name));
          }
        } catch (error) {
          console.error("Failed to load groups:", error);
        } finally {
          setGroupsLoading(false);
        }
      })();
    } else if (expenseType === "friend" && friends.length === 0) {
      (async () => {
        try {
          setFriendsLoading(true);
          const response = await api.get(`/user/${userId}`);
          if (response.status === 200 && response.data.user) {
            setFriends(response.data.user.friends || []);
          }
        } catch (error) {
          console.error("Failed to load friends:", error);
        } finally {
          setFriendsLoading(false);
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenseType, isOpen]);

  // Auto-fill amount/title the moment AI parsing completes, without
  // clobbering values the user has already typed.
  useEffect(() => {
    if (!selectedFile) return;
    if (aiResult.amount != null) setAmount((prev) => prev || aiResult.amount.toString());
    if (aiResult.title != null) setTitle((prev) => prev || aiResult.title);
  }, [aiResult, selectedFile]);

  // Shared by the manual <input> path and an externally supplied file
  // (e.g. a screenshot shared into FairFare from Android's native share menu).
  // Both converge on the same preview + AI parse flow below.
  const applySelectedFile = (file) => {
    if (!file) return;
    if (imageSrc) URL.revokeObjectURL(imageSrc);
    setSelectedFile(file);
    setImageSrc(URL.createObjectURL(file));
    setImageDataUrl(null);

    // Convert the file to a base64 data URL once, for the group / friend
    // handoffs below (sessionStorage/history can't hold a File object).
    // This is in-transit only — it is never posted to the backend.
    const reader = new FileReader();
    reader.onload = () => setImageDataUrl(reader.result || null);
    reader.readAsDataURL(file);

    // Start AI parsing immediately after image is selected. The backend only
    // returns { amount, title } here — no image, no Cloudinary URL.
    setAIParsing(true);
    setAIResult({ amount: null, title: null });
    (async () => {
      try {
        const formData = new FormData();
        formData.append("image", file);
        formData.append("userId", Cookies.get("id") || "");

        const response = await api.post("/expenses/personal/parse-image", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setAIResult({
          amount: response.data.amount ?? null,
          title: response.data.title ?? null,
        });
        setAmount(response.data.amount?.toString() ?? "");
        setTitle(response.data.title ?? "");
      } catch (err) {
        console.error("AI parsing failed, will use manual input:", err);
        setAIResult({ amount: null, title: null });
      } finally {
        setAIParsing(false);
      }
    })();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    applySelectedFile(file);
    event.target.value = "";
  };

  // An image shared from Android's native share menu arrives as a File prop
  // (the service worker stashed it in IndexedDB; the dashboard reads it out).
  // Run it through the exact same workflow as a manually picked file.
  useEffect(() => {
    if (isOpen && initialFile) applySelectedFile(initialFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialFile]);

  const clearImage = () => {
    if (imageSrc) URL.revokeObjectURL(imageSrc);
    setSelectedFile(null);
    setImageSrc(null);
    setImageDataUrl(null);
  };

  // Personal: create directly, then head to the personal expenses list.
  // The screenshot is uploaded to Cloudinary here, at submit time, so the
  // request is multipart carrying the raw File in the "image" field.
  const submitPersonal = async () => {
    const formData = new FormData();
    formData.append("description", title.trim());
    formData.append("amount", Number(Number(amount).toFixed(2)).toString());
    formData.append("date", new Date().toISOString());
    if (selectedFile) formData.append("image", selectedFile);

    await api.post("/expenses/personal", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    toast.success(`₹${Number(amount).toFixed(2)} added as a personal expense`);
    onClose();
    navigate("/personal-expenses");
  };

  // Group: mirror the existing quick-add handoff — store full group metadata,
  // then open the group Add Expense screen prefilled with amount & title. The
  // screenshot travels as a base64 data URL in history state (a File can't
  // be serialized); the add-expense screen reconstructs it into a File and
  // posts it via multipart so the backend uploads at submit time.
  const submitGroup = async () => {
    if (!selectedGroup) {
      toast.error("Pick a group for this expense");
      return;
    }
    try {
      const response = await api.get(`${API_BASE}/group/get-group/${selectedGroup._id}`);
      if (response.status === 200) {
        localStorage.setItem("currentGroup", JSON.stringify(response.data));
        const groupMembers = (response.data.members || []).map((m) => ({
          _id: m?._id,
          username: m?.username,
        }));
        localStorage.setItem("tripMembers", JSON.stringify(groupMembers));
      }
    } catch (error) {
      console.error("Failed to fetch group metadata:", error);
      localStorage.setItem("currentGroup", JSON.stringify(selectedGroup));
    }
    onClose();
    navigate("/add-expense", {
      state: {
        propGroupId: selectedGroup._id,
        prefillTitle: title.trim(),
        prefillAmount: amount,
        // Base64 data URL of the screenshot (in transit only, never stored).
        prefillImage: imageDataUrl,
      },
    });
  };

  // Friend: do NOT post directly. Hand the screenshot details + the multi
  // selection to the existing quick-add modal's "Split with Friends" section,
  // mirroring how the quick-add screen already handles shared expenses. The
  // image rides in sessionStorage as a base64 data URL (a File can't be
  // serialized); the modal reconstructs it into a File for the multipart
  // submit so the backend uploads at submit time.
  const handleFriendHandoff = async () => {
    if (selectedFriends.length === 0) {
      toast.error("Pick at least one friend to split with");
      return;
    }

    try {
      sessionStorage.setItem(
        "quickAddPrefill",
        JSON.stringify({
          mode: "friends",
          description: title.trim(),
          amount,
          friends: selectedFriends,
          // Base64 data URL of the screenshot (in transit only, never stored).
          image: imageDataUrl || null,
        })
      );
    } catch (error) {
      toast.error("Could not save your details. Please try again.");
      // proceed with navigation but without prefill
    }

    onClose();
    navigate("/dashboard?quickAdd=true");
  };

  const handleSubmit = async () => {
    const numericAmount = Number(amount);
    if (!selectedFile) {
      toast.error("Pick a screenshot first");
      return;
    }

    // The amount/title fields are already filled (by AI auto-fill or by the
    // user typing) by the time we get here — just validate whatever is present.
    if (!amount.trim()) {
      toast.error("Amount is required");
      return;
    }
    if (isNaN(numericAmount) || numericAmount <= 0) {
      toast.error("Amount must be greater than zero");
      return;
    }
    if (!title.trim()) {
      toast.error("Add a title or payee name");
      return;
    }

    // Friend path hands off to the quick-add modal (no network here).
    if (expenseType === "friend") {
      await handleFriendHandoff();
      return;
    }

    setLoading(true);
    try {
      if (expenseType === "personal") await submitPersonal();
      else if (expenseType === "group") await submitGroup();
    } catch (error) {
      console.error("Failed to create expense:", error);
      toast.error(error.response?.data?.message || "Failed to add expense");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    clearImage();
    setAmount("");
    setTitle("");
    setExpenseType("personal");
    setGroups([]);
    setFriends([]);
    setSelectedGroup(null);
    setSelectedFriends([]);
    onClose();
  };

  if (!isOpen) return null;

  const typeButtons = [
    { key: "personal", label: "Personal", icon: Wallet, color: "emerald" },
    { key: "group", label: "Group", icon: Users, color: "indigo" },
    { key: "friend", label: "Friend", icon: User, color: "amber" },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-white/5 flex items-center justify-between bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Scan UPI Screenshot</h2>
              <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">
                Snap or pick a payment screenshot
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors text-zinc-500"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4 overflow-y-auto scrollbar-hide">
          {/* Screenshot picker: separate camera capture and gallery inputs */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          {imageSrc ? (
            <div className="relative">
              <img
                src={imageSrc}
                alt="UPI screenshot"
                className="w-full h-52 object-contain bg-zinc-950 rounded-xl border border-white/5"
              />
              {aiParsing && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-950/70 backdrop-blur-[1px] rounded-xl pointer-events-none">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
                  <p className="text-xs font-semibold text-indigo-200">Scanning screenshot…</p>
                </div>
              )}
              <div className="absolute top-2 right-2 flex gap-2">
                <button
                  onClick={() => galleryInputRef.current?.click()}
                  className="bg-zinc-900/80 border border-white/10 rounded-lg p-2 hover:bg-zinc-800 transition-colors text-zinc-300"
                  aria-label="Change screenshot"
                >
                  <ImagePlus className="w-4 h-4" />
                </button>
                <button
                  onClick={clearImage}
                  className="bg-zinc-900/80 border border-white/10 rounded-lg p-2 hover:bg-zinc-800 transition-colors text-zinc-300"
                  aria-label="Remove screenshot"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <button
                onClick={() => cameraInputRef.current?.click()}
                className="w-full h-36 border-2 border-dashed border-zinc-700 rounded-2xl flex flex-col items-center justify-center gap-2 text-zinc-500 hover:border-indigo-500 hover:text-indigo-300 transition-colors"
              >
                <div className="w-12 h-12 rounded-full bg-indigo-600/10 text-indigo-400 flex items-center justify-center">
                  <Camera className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium">Take a photo</p>
                <p className="text-xs text-zinc-600">Open the camera</p>
              </button>
              <button
                onClick={() => galleryInputRef.current?.click()}
                className="w-full h-16 border border-white/10 rounded-2xl flex items-center justify-center gap-2 text-sm font-medium text-zinc-300 bg-zinc-950/50 hover:bg-zinc-800 hover:border-indigo-500/40 transition-colors"
              >
                <ImagePlus className="w-4 h-4 text-zinc-500" />
                Or pick from gallery
              </button>
            </div>
          )}

          {/* Review & edit details */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                Review Details
              </span>
              {aiParsing ? (
                <span className="flex items-center gap-1.5 text-[10px] font-medium text-indigo-300">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  AI is reading your screenshot…
                </span>
              ) : imageSrc ? (
                aiResult.amount || aiResult.title ? (
                  <span className="text-[10px] font-medium text-emerald-400/80 italic">
                    Auto-filled from AI — verify below
                  </span>
                ) : (
                  <span className="text-[10px] text-zinc-600 italic">
                    Couldn't auto-read this one — type it below
                  </span>
                )
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-1 block">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full bg-zinc-950 border border-white/10 rounded-xl p-3 text-lg font-bold text-white text-center focus:outline-none focus:border-indigo-500/50 transition-colors"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-1 block">
                  Title / Payee
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Coffee, Swiggy"
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl p-3 pr-9 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-colors"
                  />
                  {title && (
                    <button
                      onClick={() => setTitle("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white flex items-center justify-center transition-colors"
                      aria-label="Clear title"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Expense type */}
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-2">
              Save As
            </span>
            <div className="grid grid-cols-3 gap-2">
              {typeButtons.map(({ key, label, icon: Icon, color }) => (
                <button
                  key={key}
                  onClick={() => {
                    setExpenseType(key);
                    setSelectedGroup(null);
                    setSelectedFriends([]);
                  }}
                  className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border transition-all ${
                    expenseType === key
                      ? `bg-${color}-500/10 border-${color}-500/40 text-${color}-300`
                      : "bg-zinc-950 border-white/5 text-zinc-500 hover:border-white/20"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] font-bold uppercase">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Group picker */}
          {expenseType === "group" && (
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                Pick a Group
              </span>
              {groupsLoading ? (
                <div className="flex items-center justify-center py-6 text-zinc-500">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : groups.length > 0 ? (
                <div className="space-y-2 max-h-44 overflow-y-auto scrollbar-hide pr-1">
                  {groups.map((group) => (
                    <button
                      key={group._id}
                      onClick={() => setSelectedGroup(group)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl bg-zinc-950/60 border transition-all text-left ${
                        selectedGroup?._id === group._id
                          ? "border-indigo-500/50 bg-indigo-500/10"
                          : "border-white/5 hover:border-white/15"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center flex-shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{group.name}</p>
                          <p className="text-[10px] text-zinc-500">
                            {group.members?.length || 0} members
                          </p>
                        </div>
                      </div>
                      {selectedGroup?._id === group._id && (
                        <CheckCircle className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 py-3 text-center">
                  No groups yet — create one from the +Group button.
                </p>
              )}
            </div>
          )}

          {/* Friend picker (multi-select) */}
          {expenseType === "friend" && (
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                Split With
                {selectedFriends.length > 0 && (
                  <span className="ml-2 text-amber-400">
                    ({selectedFriends.length} selected)
                  </span>
                )}
              </span>
              {friendsLoading ? (
                <div className="flex items-center justify-center py-6 text-zinc-500">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : friends.length > 0 ? (
                <div className="space-y-2 max-h-44 overflow-y-auto scrollbar-hide pr-1">
                  {friends.map((entry) => {
                    const friend = entry.friend;
                    if (!friend) return null;
                    const isSelected = selectedFriends.includes(friend._id);
                    return (
                      <button
                        key={friend._id}
                        onClick={() =>
                          setSelectedFriends((prev) =>
                            prev.includes(friend._id)
                              ? prev.filter((id) => id !== friend._id)
                              : [...prev, friend._id]
                          )
                        }
                        className={`w-full flex items-center justify-between p-3 rounded-xl bg-zinc-950/60 border transition-all text-left ${
                          isSelected
                            ? "border-amber-500/50 bg-amber-500/10"
                            : "border-white/5 hover:border-white/15"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full overflow-hidden bg-amber-500/10 text-amber-400 flex items-center justify-center text-xs font-bold flex-shrink-0">
                            {friend.profilePhotoUrl ? (
                              <img src={friend.profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              friend.username?.[0]?.toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{friend.username}</p>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 transition-all ${
                            isSelected ? "bg-amber-500 border-amber-500" : "border-zinc-700"
                          }`}
                        >
                          {isSelected && <CheckCircle className="w-3 h-3 text-white" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 py-3 text-center">
                  No friends yet — add one from the +Friend button.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/5 bg-zinc-900/50 flex gap-3">
          <button
            onClick={handleClose}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-zinc-800 text-zinc-300 transition-all hover:bg-zinc-700"
          >
            <X className="w-4 h-4" />
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 text-white font-bold transition-all hover:bg-indigo-500 disabled:opacity-50 shadow-lg shadow-indigo-600/20"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4" />
            )}
            {expenseType === "personal"
              ? "Add Personal"
              : expenseType === "group"
                ? "Add to Group"
                : "Split with Friend"}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default UpiScreenshotExpensePopup;
