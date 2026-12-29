import api from "../../utils/api";
import Cookies from "js-cookie";
import toast from "react-hot-toast";

// Convert a base64 data URL back into a File so it can be attached to a
// FormData POST alongside the expense fields.
const dataUrlToFile = (dataUrl, fileName = "expense-image") => {
    const [header, base64Data] = dataUrl.split(",");
    const mime = header.match(/data:(.*?);/)?.[1] || "application/octet-stream";
    const bytes = atob(base64Data);
    const byteArray = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i += 1) {
        byteArray[i] = bytes.charCodeAt(i);
    }
    return new File([byteArray], fileName, { type: mime });
};

/**
 * Validates and submits the expense (personal or friends split), showing
 * the success celebration on 200/201 and navigating to the right page.
 */
export const useSubmitExpense = ({
    mode,
    description,
    amount,
    paidBy,
    selectedFriends,
    includeMe,
    splitMode,
    customAmounts,
    prefillImageRef,
    setLoading,
    setSuccessOverlay,
    onClose,
    navigate,
}) => {
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!description || !amount) {
            toast.error("Please fill description and amount");
            return;
        }

        if (Number(amount) <= 0) {
            toast.error("Amount must be greater than zero");
            return;
        }

        if (mode === "friends") {
            if (!paidBy) {
                toast.error("Please select who paid for this expense");
                return;
            }
            if (selectedFriends.length === 0) {
                toast.error("Please select at least one friend to split with");
                return;
            }

            // Circular Expense Check: Ensure someone other than the payer owes money
            const userId = Cookies.get("id");
            const involvedMembers = includeMe ? [userId, ...selectedFriends] : selectedFriends;
            const otherDebtors = involvedMembers.filter(id => id !== paidBy);

            if (otherDebtors.length === 0) {
                toast.error("You cannot create an expense where only the payer owes money!");
                return;
            }

            // User Involvement Validation: User must be either the payer or a debtor
            const isUserInvolved = (paidBy === userId) || includeMe;
            if (!isUserInvolved) {
                toast.error("You must be involved in the expense (either you paid, or you owe).");
                return;
            }
        }

        try {
            setLoading(true);
            const userId = Cookies.get("id");

            let payload;
            let endpoint;

            if (mode === "personal") {
                endpoint = "/expenses/personal";
                payload = {
                    description: description,
                    amount: Number(Number(amount).toFixed(2)),
                    date: new Date(),
                };
            } else if (mode === "friends") {
                endpoint = "/group/add-expense";
                // Add current user to involved members only if includeMe is true
                const involvedMembers = includeMe ? [userId, ...selectedFriends] : selectedFriends;

                const expenseFields = {
                    title: description,
                    amount: Number(Number(amount).toFixed(2)),
                    paidBy: paidBy || userId,
                    groupId: null, // No group
                    splitMode: splitMode,
                    involvedMembers: involvedMembers,
                    customAmounts: splitMode === "unequally" ? customAmounts : {},
                };

                // If a UPI screenshot was handed off, post the expense fields as
                // a single PLAIN (non-file, no filename) "data" form field plus
                // the raw image file so the backend can upload it to Cloudinary
                // at submit time (the data URL itself is never stored in the DB).
                // A Blob-with-filename part is a file part and multer
                // single('image') rejects it with "Unexpected field".
                if (prefillImageRef.current) {
                    payload = new FormData();
                    payload.append(
                        "data",
                        JSON.stringify(expenseFields)
                    );
                    payload.append("image", dataUrlToFile(prefillImageRef.current));
                } else {
                    payload = expenseFields;
                }

                // Validate unequal split
                if (splitMode === "unequally") {
                    const totalCustom = Object.values(customAmounts).reduce((sum, val) => sum + Number(val || 0), 0);
                    if (Math.abs(totalCustom - Number(amount)) > 0.01) {
                        toast.error(`Total doesn't match! Your splits add up to ₹${totalCustom.toFixed(2)} but total is ₹${Number(amount).toFixed(2)}`);
                        setLoading(false);
                        return;
                    }
                }
            }

            const response = await api.post(
                endpoint,
                payload,
                payload instanceof FormData
                    ? { headers: { "Content-Type": "multipart/form-data" } }
                    : undefined
            );

            if (response.status === 201 || response.status === 200) {
                setSuccessOverlay({ amount: Number(amount), description });
                // Auto-close after celebration
                setTimeout(() => {
                    setSuccessOverlay(null);
                    onClose();
                    navigate(mode === "personal" ? "/personal-expenses" : "/dashboard");
                }, 2500);
            }
        } catch (error) {
            console.error("Error creating expense:", error);
            toast.error(error.response?.data?.message || "Failed to add expense");
        } finally {
            setLoading(false);
        }
    };

    return { handleSubmit };
};
