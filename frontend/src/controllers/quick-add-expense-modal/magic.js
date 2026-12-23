import { useEffect } from "react";
import api from "../../utils/api";
import Cookies from "js-cookie";
import toast from "react-hot-toast";

/**
 * AI magic: parses a natural-language prompt into expense fields and
 * (in friends mode) split details, then applies them to the form state.
 */
export const useMagicAdd = ({
  magicPrompt,
  setAmount,
  setDescription,
  mode,
  friends,
  selectedFriends,
  setSelectedFriends,
  setSplitMode,
  setPaidBy,
  setIsFriendsFormOpen,
  setCustomAmounts,
  setShowManual,
  setHighlightFields,
  setIsMagicLoading,
}) => {
  const handleMagicAdd = async (passedPrompt) => {
    const query = passedPrompt || magicPrompt;
    if (!query.trim()) {
      toast.error("Tell me what you paid for first!");
      return;
    }

    try {
      setIsMagicLoading(true);
      const userId = Cookies.get("id");

      // Use group_detailed context if in friends mode to get split details
      const response = await api.post("/ai/parse-expense", {
        prompt: query,
        userId: userId,
        context: mode === "friends" ? "group_detailed" : "personal",
        memberNames: mode === "friends" ? friends.filter(f => f.friend).map(f => f.friend.username) : []
      });

      if (response.status === 200) {
        const { amount: aiAmount, title: aiTitle, splitMode: aiSplitMode, splitWith: aiSplitWith, splitDetails: aiSplitDetails } = response.data;

        if (aiAmount) setAmount(aiAmount.toString());
        if (aiTitle) setDescription(aiTitle);

        if (mode === "friends") {
          if (aiSplitMode) setSplitMode(aiSplitMode);

          if (response.data.paidBy) {
            if (response.data.paidBy === "current_user") {
              setPaidBy(userId);
            } else {
              const foundPayer = friends.find(f => f.friend?.username?.toLowerCase().includes(response.data.paidBy.toLowerCase()));
              if (foundPayer) setPaidBy(foundPayer.friend?._id);
            }
          }

          if (aiSplitWith) {
            setIsFriendsFormOpen(true);
            if (aiSplitWith.includes("ALL") || aiSplitWith.includes("everyone")) {
              setSelectedFriends(friends.map(f => f.friend?._id));
            } else {
              const newSelected = friends
                .filter(f => f.friend && aiSplitWith.some(name => f.friend.username.toLowerCase().includes(name.toLowerCase())))
                .map(f => f.friend?._id);
              setSelectedFriends(newSelected);
            }
          }

          if (aiSplitDetails && Array.isArray(aiSplitDetails)) {
            setIsFriendsFormOpen(true);
            const newAmounts = {};
            const newSelected = [...selectedFriends];

            aiSplitDetails.forEach(detail => {
              const f = friends.find(fr => fr.friend?.username?.toLowerCase().includes(detail.name.toLowerCase()));
              if (f) {
                newAmounts[f.friend?._id] = detail.amount.toString();
                if (!newSelected.includes(f.friend?._id)) newSelected.push(f.friend?._id);
              }
            });

            setCustomAmounts(newAmounts);
            setSelectedFriends(newSelected);
          }
        }

        if (aiAmount || aiTitle || (mode === "friends" && (aiSplitWith || aiSplitDetails))) {
          setShowManual(true);
        }

        toast.success("Magic applied! Fields updated.");
        setHighlightFields(true);
        setTimeout(() => setHighlightFields(false), 2000);
      }
    } catch (error) {
      console.error("Magic Add Error:", error);
      toast.error("AI is currently sleepy. Please enter manually.");
      setShowManual(true);
    } finally {
      setIsMagicLoading(false);
    }
  };

  return { handleMagicAdd };
};

/**
 * Starts the voice recognition flow shortly after the modal opens when
 * autoStartVoice is requested (e.g. from a global mic button).
 */
export const useAutoStartVoice = ({ autoStartVoice, isOpen, isListening, startListening }) => {
  useEffect(() => {
    if (autoStartVoice && isOpen && !isListening) {
      // Small delay to ensure modal animation finishes before starting mic
      setTimeout(() => {
        startListening();
      }, 500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartVoice, isOpen]);

  return {};
};
