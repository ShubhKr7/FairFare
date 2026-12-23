import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Navigates to the group add-expense page for a selected group, first
 * storing full group metadata in localStorage for downstream consumers.
 */
export const useGroupSelect = ({
    description,
    amount,
    onClose,
    navigate,
}) => {
    const handleGroupSelect = async (group) => {
        try {
            // Fetch full group metadata to ensure all members and details are present
            const response = await api.get(`${API_BASE}/group/get-group/${group?._id}`);
            if (response.status === 200) {
                localStorage.setItem("currentGroup", JSON.stringify(response.data));

                // Also set tripMembers for consistency if other components use it
                const groupMembers = (response.data.members || []).map((m) => ({
                    _id: m?._id,
                    username: m.username,
                }));
                localStorage.setItem("tripMembers", JSON.stringify(groupMembers));
            }
        } catch (error) {
            console.error("Failed to fetch group metadata:", error);
            // Fallback to storing the group object if fetch fails
            localStorage.setItem("currentGroup", JSON.stringify(group));
        }

        onClose();
        navigate("/add-expense", {
            state: {
                propGroupId: group?._id,
                prefillTitle: description,
                prefillAmount: amount
            }
        });
    };

    return { handleGroupSelect };
};
