const COLLECTION_FIELDS = {
  expenses: ["title", "amount", "category", "subcategory", "date", "paidBy", "owedBy", "group", "createdAt", "updatedAt"],
  groups: ["name", "description", "from", "to", "members", "tripTotal", "expenses", "hiddenBy", "bannerUrl", "createdAt", "updatedAt"],
  users: ["username", "email", "authProvider", "friends", "requests", "groups", "recentExpense", "aiChatUsage", "profilePhotoUrl", "lastActive", "gender", "createdAt", "updatedAt"],
  notifications: ["recipient", "sender", "type", "message", "referenceId", "isRead", "createdAt", "updatedAt"],
};

export function sanitizeDocument(collection, document) {
  if (!document) return null;

  const fields = COLLECTION_FIELDS[collection];
  if (!fields) return {};

  return Object.fromEntries(
    fields
      .filter((field) => Object.prototype.hasOwnProperty.call(document, field))
      .map((field) => [field, document[field]])
  );
}
