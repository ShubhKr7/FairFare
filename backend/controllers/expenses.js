import mongoose from "mongoose";
import { Expense, User, Notification } from "../models/schema.js";
import cloudinary from "../config/cloudinary.js";
import streamifier from "streamifier";
import { sendMultipleNotifications } from "../controllers/Notifications.js";
import { applyExpenseDelete } from "./snapshots.js";
import { invalidateAICache, genAI } from "./ai.js";
import { deleteCloudinaryImage } from "../utils/cloudinaryImage.js";

/**
 * AI-powered image parsing: send screenshot to Gemini Vision,
 * extract amount + title. Returns { amount, title } or { amount: null, title: null } on failure.
 */
// Upload a raw image buffer to Cloudinary and return its secure URL and public_id.
// Returns { secure_url, public_id } on success, null on failure so callers can continue without an image.
export const uploadToCloudinary = async (buffer, mimetype) => {
  try {
    return await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "fairfare/expenses",
          resource_type: "image",
          transformation: [{ width: 800, quality: 80 }, { fetch_format: "auto" }],
        },
        (error, result) => {
          if (error) return reject(error);
          resolve({ secure_url: result.secure_url, public_id: result.public_id });
        }
      );
      // streamifier converts Buffer to stream for Cloudinary upload stream
      streamifier.createReadStream(buffer).pipe(uploadStream);
    });
  } catch (error) {
    console.error("Cloudinary upload failed:", error);
    return null;
  }
};

export const parseExpenseImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ amount: null, title: null, error: "No image uploaded" });
    }

    // Validate MIME type - only allow image files
    if (!req.file.mimetype?.startsWith('image/')) {
      return res.status(400).json({ amount: null, title: null, error: "Invalid file type. Only images are allowed." });
    }

    // Validate user ownership: userId from FormData must match authenticated user
    const formUserId = req.body.userId;
    if (!formUserId || formUserId !== req.user.id) {
      return res.status(403).json({ amount: null, title: null, error: "Unauthorized: userId does not match authenticated user" });
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash", // vision-capable, fast
    });

    const prompt = `You are an expense parser for a UPI screenshot splitter app.
Extract the following from this UPI transaction screenshot:
1. "amount" — the monetary amount (Number). If no clear amount found, set to null.
2. "title" — a short payee name or description (String). If no clear title found, set to null.
Return ONLY a valid JSON object — no markdown, no code fences, no explanation.
Example: {"amount": 450, "title": "Swiggy order"}
If nothing found: {"amount": null, "title": null}`.trim();

    // Correct @google/generative-ai inline image format:
    // { inlineData: { mimeType, data: <base64 string> } }
    const imageBase64 = req.file.buffer.toString("base64");
    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: req.file.mimetype || "image/jpeg",
          data: imageBase64, // base64 string, NOT a Buffer
        },
      },
      { text: prompt },
    ]);

    const responseText = result.response.text().trim();

    // Strip any code fences if model disobeyed
    let clean = responseText
      .replace(/```/g, "")
      .replace(/^JSON\s*/i, "")
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(clean);
    } catch {
      // Fallback: regex extraction
      const amountMatch = clean.match(/"amount"\s*:\s*(\d+(?:\.\d+)?)/);
      const titleMatch = clean.match(/"title"\s*:\s*"([^"]+)"/);
      parsed = {
        amount: amountMatch ? Number(amountMatch[1]) : null,
        title: titleMatch ? titleMatch[1] : null,
      };
    }

    // Ensure correct types
    parsed.amount = parsed.amount !== null ? Number(parsed.amount) : null;
    if (parsed.title !== null && typeof parsed.title !== "string") parsed.title = String(parsed.title);

    if (!parsed.amount && !parsed.title) {
      parsed = { amount: null, title: null };
    }

    return res.status(200).json(parsed);
  } catch (error) {
    console.error("AI image parsing error:", error);
    // Return nulls on failure so the frontend falls back to manual input
    return res.status(200).json({ amount: null, title: null });
  }
};

const getUserFriendExpenses = async (req, res) => {
  try {
    const { currentUserId, friendId } = req.params;
    const { limit, cursor } = req.query;

    if (!currentUserId || !friendId) {
      return res.status(400).json({
        status: "Missing currentUserId or friendId",
      });
    }

    if (currentUserId === friendId) {
      return res.status(400).json({
        status:
          "Invalid request: friendId and currentUserId cannot be the same",
      });
    }

    // Base filter: expenses between the two users
    const baseFilter = {
      $or: [
        {
          paidBy: currentUserId,
          "owedBy.user": friendId,
        },
        {
          paidBy: friendId,
          "owedBy.user": currentUserId,
        },
      ],
    };

    // If cursor is provided, only fetch items older than the cursor
    if (cursor) {
      baseFilter.createdAt = { $lt: new Date(cursor) };
    }

    const parsedLimit = limit ? parseInt(limit, 10) : null;

    let query = Expense.find(baseFilter)
      .populate("group", "name")
      .populate("paidBy", "username email")
      .populate("owedBy.user", "username email")
      .sort({ createdAt: -1 });

    // If limit is provided, fetch one extra to check if more exist
    if (parsedLimit) {
      query = query.limit(parsedLimit + 1);
    }

    const [expenses, friend] = await Promise.all([
      query.lean(),
      User.findById(friendId).select("lastActive updatedAt").lean(),
    ]);

    // Determine hasMore and trim the extra item
    let hasMore = false;
    let nextCursor = null;
    if (parsedLimit && expenses.length > parsedLimit) {
      hasMore = true;
      expenses.pop(); // remove the extra probe item
    }

    // nextCursor is the createdAt of the oldest item in this batch
    if (parsedLimit && expenses.length > 0) {
      nextCursor = expenses[expenses.length - 1].createdAt;
    }

    // Add a safe `groupName` field even if group doesn't exist
    const expensesWithGroupName = expenses.map((exp) => ({
      ...exp,
      groupName: exp.group?.name || null,
    }));

    // Fetch friend's activity status
    const friendActivity = {};
    if (friend) {
      if (friend.lastActive) {
        friendActivity.lastActive = friend.lastActive;
      } else if (friend.updatedAt) {
        friendActivity.updatedAt = friend.updatedAt;
      }
    }

    return res.status(200).json({
      status: "Success",
      count: expensesWithGroupName.length,
      expenses: expensesWithGroupName,
      hasMore,
      nextCursor,
      ...friendActivity,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: "Error",
      message: error.message,
    });
  }
};

export const getRecentExpensesForAllFriends = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const user = await User.findById(currentUserId)
      .select("friends")
      .populate("friends.friend", "username email profilePhotoUrl")
      .lean();

    if (!user) return res.status(404).json({ message: "User not found" });

    const friends = (user.friends || []).filter((entry) => entry.friend?._id);
    const results = await Promise.all(
      friends.map(async ({ friend, balance = 0 }) => {
        const transactions = await Expense.find({
          $or: [
            { paidBy: currentUserId, "owedBy.user": friend._id },
            { paidBy: friend._id, "owedBy.user": currentUserId },
          ],
        })
          .sort({ createdAt: -1 })
          .limit(10)
          .populate("group", "name")
          .populate("paidBy", "username email")
          .populate("owedBy.user", "username email")
          .lean();

        return {
          friendId: String(friend._id),
          friendName: friend,
          netBalance: balance,
          transactions: transactions.map((expense) => ({
            ...expense,
            groupName: expense.group?.name || null,
          })),
        };
      })
    );

    return res.status(200).json({ friends: results });
  } catch (error) {
    console.error("Error fetching recent friend expenses:", error);
    return res.status(500).json({ message: "Failed to fetch friend transactions" });
  }
};

const createPersonalExpense = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const { description, amount, date, imageUrl: bodyImageUrl } = req.body;
    const userId = req.user.id;

    if (!description || !amount) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const parsedAmount = parseFloat(amount);
    if (parsedAmount > 500000) {
      return res.status(400).json({ message: "Amount cannot exceed 5,00,000" });
    }
    // parseFloat of ""/non-numeric is NaN, which slips past the > check — require a positive finite number
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ message: "Amount must be a positive number" });
    }

    // Default to a body-provided URL (if any client still sends one);
    // the submit-time upload below overwrites it when a file is present.
    let imageUrl = bodyImageUrl || null;

    // The screenshot (if any) is uploaded to Cloudinary at submit time —
    // multer puts the raw file in req.file. The parse-image step never
    // uploads, so this is the only place the URL is produced.
    let imageId = null;
    if (req.file) {
      // Validate: discard if no amount or title
      if (!parsedAmount || parsedAmount <= 0 || !description?.trim()) {
        console.error("Discarding image — missing amount or title for expense");
      } else {
        const uploaded = await uploadToCloudinary(req.file.buffer, req.file.mimetype);
        if (uploaded) {
          imageUrl = uploaded.secure_url;
          imageId = uploaded.public_id;
          console.log("Image uploaded to Cloudinary:", imageUrl);
        }
      }
    }

    let newExpense;

    await session.withTransaction(async () => {
      newExpense = new Expense({
        title: description,
        amount: parseFloat(parsedAmount.toFixed(2)),
        date: date || Date.now(),
        paidBy: userId,
        imageUrl: imageUrl, // Cloudinary secure_url (or null)
        imageId: imageId   // Cloudinary public_id used for deletion (or null)
      });

      await newExpense.save({ session });
      await User.findByIdAndUpdate(userId, {
        $push: { recentExpense: newExpense._id }
      }, { session });
    });

    res.status(201).json(newExpense);
  } catch (error) {
    console.error("Error creating personal expense:", error);
    res.status(500).json({ message: "Server error" });
  } finally {
    session.endSession();
  }
};

const getPersonalExpenses = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit, cursor } = req.query;

    const baseFilter = {
      paidBy: userId,
      owedBy: { $size: 0 },
    };

    // If cursor is provided, only fetch items older than the cursor
    if (cursor) {
      baseFilter.date = { $lt: new Date(cursor) };
    }

    const parsedLimit = limit ? parseInt(limit, 10) : null;

    let query = Expense.find(baseFilter).sort({ date: -1 });

    if (parsedLimit) {
      query = query.limit(parsedLimit + 1);
    }

    const expenses = await query.lean();

    // Determine hasMore and trim the extra item
    let hasMore = false;
    let nextCursor = null;
    if (parsedLimit && expenses.length > parsedLimit) {
      hasMore = true;
      expenses.pop();
    }

    if (parsedLimit && expenses.length > 0) {
      nextCursor = expenses[expenses.length - 1].date;
    }

    // Compute total spending (across ALL personal expenses, not just this page)
    const totalAgg = await Expense.aggregate([
      { $match: { paidBy: new mongoose.Types.ObjectId(userId), owedBy: { $size: 0 } } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]);
    const totalSpending = totalAgg.length > 0 ? totalAgg[0].total : 0;
    const totalCount = totalAgg.length > 0 ? totalAgg[0].count : 0;

    // If limit was provided, return structured response
    if (parsedLimit) {
      return res.status(200).json({
        expenses,
        hasMore,
        nextCursor,
        totalSpending,
        totalCount,
      });
    }

    // Backward compatible: return plain array when no limit
    res.status(200).json(expenses);
  } catch (error) {
    console.error("Error fetching personal expenses:", error);
    res.status(500).json({ message: "Server error" });
  }
};


const deletePersonalExpense = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const expense = await Expense.findOne({ _id: id, paidBy: userId });

    if (!expense) {
      return res.status(404).json({ message: "Expense not found or unauthorized" });
    }

    await session.withTransaction(async () => {
      await Expense.findByIdAndDelete(id, { session });
      await User.findByIdAndUpdate(userId, {
        $pull: { recentExpense: id }
      }, { session });
    });

    // Delete the attached image from Cloudinary (fire-and-forget, never blocks)
    await deleteCloudinaryImage(expense, "personal expense");

    // create activity log for deletion
    try {
      await Notification.create({
        recipient: userId,
        sender: userId,
        type: "expense_deleted",
        message: "You deleted a personal expense",
        referenceId: id,
      });
    } catch (notifErr) {
      console.error("Error creating activity for personal expense deletion:", notifErr);
    }

    res.status(200).json({ message: "Expense deleted successfully" });
  } catch (error) {
    console.error("Error deleting personal expense:", error);
    res.status(500).json({ message: "Server error" });
  } finally {
    session.endSession();
  }
};

/**
 * Delete any expense (personal, friend-split, or group) by ID.
 * - Reverses friend balance updates (User.friends.$.balance + UserFinancialSnapshot.friends.$.netBalance)
 * - Removes from payer's recentExpense
 * - Removes from group if applicable (Group.expenses + tripTotal)
 * - Creates Notification activity logs
 * - Sends FCM push notifications (async)
 * - Rebuilds financial snapshots + invalidates AI cache (async)
 */
const deleteExpense = async (req, res) => {
  const session = await mongoose.startSession();
  const { id } = req.params;
  const userId = req.user.id;

  try {
    // ---- Tamper & Scope Guards (before any DB writes) ----
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid expense ID" });
    }

    const expense = await Expense.findById(id);
    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }

    // Reject group expenses — handled elsewhere
    if (expense.group) {
      return res.status(400).json({
        success: false,
        message: "Group expenses are handled elsewhere and cannot be deleted here",
      });
    }

    // Reject personal expenses (no owedBy entries, or only self-owed with no friend split)
    const hasFriendSplit = expense.owedBy.some(
      (o) => o.user.toString() !== expense.paidBy.toString()
    );
    if (expense.owedBy.length === 0 || !hasFriendSplit) {
      return res.status(400).json({
        success: false,
        message: "Personal expenses cannot be deleted via this endpoint",
      });
    }

    // Authorization: user must be the payer OR one of the owedBy users
    const isPayer = expense.paidBy.toString() === userId.toString();
    const isOwed = expense.owedBy.some((o) => o.user.toString() === userId.toString());
    if (!isPayer && !isOwed) {
      return res.status(403).json({ success: false, message: "Unauthorized to delete this expense" });
    }

    let deletedExpense = null;

    await session.withTransaction(async () => {
      // 1) Load the existing expense (within transaction)
      const txExpense = await Expense.findById(id).session(session);
      if (!txExpense) {
        return res.status(404).json({ success: false, message: "Expense not found" });
      }

      deletedExpense = txExpense.toObject();
      const { paidBy, owedBy, amount } = txExpense;

      // 2) Reverse each balance update
      for (const owed of owedBy) {
        const owedUserId = owed.user.toString();
        const payerId = paidBy.toString();
        const owedAmount = owed.amount;

        if (owedUserId === payerId) continue;

        await User.updateOne(
          { _id: paidBy, "friends.friend": owed.user },
          { $inc: { "friends.$.balance": -owedAmount } },
          { session }
        );
        await User.updateOne(
          { _id: owed.user, "friends.friend": paidBy },
          { $inc: { "friends.$.balance": owedAmount } },
          { session }
        );
      }

      // 3) Remove from payer's recentExpense
      await User.updateOne(
        { _id: paidBy },
        { $pull: { recentExpense: id } },
        { session }
      );

      // 4) Delete the Expense document itself
      await Expense.deleteOne({ _id: id }, { session });
    });

    if (!deletedExpense) {
      return; // Response already sent inside transaction
    }

    res.status(200).json({ success: true, message: "Expense deleted" });

    // 5) Async post-commit work: notifications, activity logs, snapshots, AI cache, Cloudinary cleanup
    setImmediate(async () => {
      try {
        const { paidBy, owedBy, amount, title } = deletedExpense;

        // Delete the attached image from Cloudinary (fire-and-forget, never blocks)
        await deleteCloudinaryImage(deletedExpense, "expense");

        // Notify involved users (friend-split expenses only) and create activity entries
        const [payerUser, owedUser] = await Promise.all([
          User.findById(paidBy, "fcmToken username"),
          User.findById(owedBy[0].user, "fcmToken username"),
        ]);

        const tokens = [payerUser?.fcmToken, owedUser?.fcmToken].filter(Boolean);
        if (tokens.length > 0) {
          const body = `${title} expense has been deleted. Amount: ₹${amount}`;
          sendMultipleNotifications(tokens, "Expense Deleted", body).catch(err =>
            console.error("Async FCM push notification error:", err)
          );
        }

        // Create activity notifications for both users so each sees it on their activity page
        // sender = the other person (friend), so clicking opens chat with them
        const friendId = owedBy[0].user;
        const activityLogs = [
          {
            recipient: paidBy,
            sender: friendId,
            type: "expense_deleted",
            message: `You deleted the expense "${title}" for ₹${amount}`,
            referenceId: deletedExpense._id,
          },
          {
            recipient: friendId,
            sender: paidBy,
            type: "expense_deleted",
            message: `${payerUser?.username || "Someone"} deleted the expense "${title}" for ₹${amount}`,
            referenceId: deletedExpense._id,
          },
        ];
        await Notification.insertMany(activityLogs);

        /* ================= SNAPSHOT: EXPENSE DELETE ================= */
        await applyExpenseDelete(deletedExpense);
        deletedExpense.owedBy.forEach(owed => invalidateAICache(owed.user));
        invalidateAICache(deletedExpense.paidBy);
        /* ============================================================ */
      } catch (postCommitErr) {
        console.error("Post-commit expense delete processing failed:", postCommitErr);
      }
    });

  } catch (error) {
    console.error("Error in deleteExpense:", error);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: error.message });
    }
  } finally {
    session.endSession();
  }
};

const updatePersonalExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { description, amount, date } = req.body;

    const expense = await Expense.findOne({ _id: id, paidBy: userId, owedBy: { $size: 0 } });

    if (!expense) {
      return res.status(404).json({ message: "Expense not found or unauthorized" });
    }

    if (description !== undefined) expense.title = description;
    if (amount !== undefined) {
      const parsedAmount = parseFloat(amount);
      if (parsedAmount > 500000) {
        return res.status(400).json({ message: "Amount cannot exceed 5,00,000" });
      }
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ message: "Amount must be a positive number" });
      }
      expense.amount = parseFloat(Number(parsedAmount).toFixed(2));
    }
    if (date !== undefined) expense.date = new Date(date);

    await expense.save();

    // log edit activity
    try {
      await Notification.create({
        recipient: userId,
        sender: userId,
        type: "expense_edited",
        message: "You edited a personal expense",
        referenceId: expense._id,
      });
    } catch (notifErr) {
      console.error("Error creating activity for personal expense edit:", notifErr);
    }

    res.status(200).json(expense);
  } catch (error) {
    console.error("Error updating personal expense:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export {
  getUserFriendExpenses,
  createPersonalExpense,
  getPersonalExpenses,
  deletePersonalExpense,
  updatePersonalExpense,
  deleteExpense
};
