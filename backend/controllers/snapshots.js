import { User, Group, Expense } from "../models/schema.js";
import { UserFinancialSnapshot } from "../models/schema.js";
import { invalidateAICache } from "./ai.js";

export async function createSnapshot(userId) {
  const user = await User.findById(userId).lean();
  if (!user) throw new Error("User not found");

  const snapshot = new UserFinancialSnapshot({
    userId,
    profile: {
      username: user.username,
      groupsCount: user.groups.length,
      upiLinked: Boolean(user.upiId)
    }
  });

  // FULL BUILD USING AGGREGATIONS
  await buildFullSnapshot(snapshot, userId);


  return snapshot.save();
}


export async function buildFullSnapshot(snapshot, userId) {

  /* ---------- CATEGORY SPEND ---------- */
  const categorySpend = await Expense.aggregate([
    { $match: { paidBy: userId } },
    {
      $group: {
        _id: "$category",
        total: { $sum: "$amount" }
      }
    }
  ]);

  snapshot.spending.totalSpend = categorySpend.reduce(
    (sum, c) => sum + c.total, 0
  );

  categorySpend.forEach(c => {
    snapshot.spending.categoryTotals.set(
      c._id || "Uncategorized",
      c.total
    );
  });

  /* ---------- GROUP SPEND ---------- */
  const groups = await Group.find({ members: userId }).lean();

  if (groups.length === 0) {
    snapshot.groups = [];
  } else {
    const groupIds = groups.map(g => g._id);

    /* Per-user spend per group (only what user paid) */
    const userGroupSpending = await Expense.aggregate([
      { $match: { group: { $in: groupIds }, paidBy: userId } },
      {
        $group: {
          _id: "$group",
          yourTotalSpend: { $sum: "$amount" },
          groupTotal: { $sum: "$amount" }
        }
      }
    ]);

    /* Group total (ALL members) per group */
    const allGroupSpending = await Expense.aggregate([
      { $match: { group: { $in: groupIds } } },
      {
        $group: {
          _id: "$group",
          total: { $sum: "$amount" }
        }
      }
    ]);

    const yourSpendMap = {};
    userGroupSpending.forEach(item => {
      yourSpendMap[item._id.toString()] = item.yourTotalSpend || 0;
    });

    const groupTotalMap = {};
    allGroupSpending.forEach(item => {
      groupTotalMap[item._id.toString()] = item.total || 0;
    });

    /* Per-group category totals across ALL group expenses (single query).
       Groups by (group, category); the group total above already covers the
       all-members total, so no per-group round trip is needed. */
    const groupCategoryTotals = await Expense.aggregate([
      { $match: { group: { $in: groupIds } } },
      {
        $group: {
          _id: { group: "$group", category: "$category" },
          total: { $sum: "$amount" }
        }
      }
    ]);

    /* Map results back to snapshot groups. categoryTotals is a Map to match
       the schema declaration (Map of Number), consistent with spending. */
    snapshot.groups = groups.map(g => {
      const catTotals = new Map();
      for (const item of groupCategoryTotals) {
        if (item._id.group.toString() !== g._id.toString()) continue;
        const categoryKey = item._id.category || "Uncategorized";
        catTotals.set(
          categoryKey,
          (catTotals.get(categoryKey) || 0) + item.total
        );
      }
      let topCategory = null;
      let topValue = -1;
      for (const [cat, val] of catTotals) {
        if (val > topValue) { topValue = val; topCategory = cat; }
      }
      return {
        groupId: g._id,
        yourTotalSpend: yourSpendMap[g._id.toString()] || 0,
        groupTotal: groupTotalMap[g._id.toString()] || 0,
        groupName: g.name,
        topCategory,
        categoryTotals: catTotals
      };
    });
  }

  /* ---------- TRENDS (30-day windows) ---------- */
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const monthlyExpenses = await Expense.aggregate([
    { $match: { paidBy: userId, createdAt: { $gte: thirtyDaysAgo } } },
    {
      $group: {
        _id: null,
        monthlyTotal: { $sum: "$amount" }
      }
    }
  ]);

  const lastMonthExpenses = await Expense.aggregate([
    { $match: { paidBy: userId, createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } } },
    {
      $group: {
        _id: null,
        lastMonthTotal: { $sum: "$amount" }
      }
    }
  ]);

  snapshot.trends = {
    monthlyTotal: monthlyExpenses.length > 0 ? monthlyExpenses[0].monthlyTotal : 0,
    lastMonthTotal: lastMonthExpenses.length > 0 ? lastMonthExpenses[0].lastMonthTotal : 0
  };

  /* ---------- SPENDING ANALYSIS (per-category, 30-day windows) ---------- */
  /* Per-category recent total + count (last 30 days). */
  const recentByCategory = await Expense.aggregate([
    { $match: { paidBy: userId, createdAt: { $gte: thirtyDaysAgo } } },
    {
      $group: {
        _id: "$category",
        recent: { $sum: "$amount" },
        count: { $sum: 1 }
      }
    }
  ]);

  /* Per-category previous total (30-60 days ago) for the delta. */
  const previousByCategory = await Expense.aggregate([
    {
      $match: {
        paidBy: userId,
        createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }
      }
    },
    {
      $group: {
        _id: "$category",
        previous: { $sum: "$amount" }
      }
    }
  ]);

  /* Largest one-off spends in the recent window — the cuts to name. */
  const topExpenses = await Expense.aggregate([
    { $match: { paidBy: userId, createdAt: { $gte: thirtyDaysAgo } } },
    { $sort: { amount: -1 } },
    { $limit: 10 },
    {
      $project: {
        title: 1,
        amount: 1,
        category: 1,
        date: "$createdAt"
      }
    }
  ]);

  const previousMap = {};
  previousByCategory.forEach(c => {
    previousMap[(c._id || "Uncategorized")] = c.previous;
  });

  /* Union of recent + previous categories, sorted by recent desc. */
  const catKeys = new Set([
    ...recentByCategory.map(c => c._id || "Uncategorized"),
    ...Object.keys(previousMap)
  ]);

  const analysisCategories = [...catKeys]
    .map(name => {
      const recentEntry = recentByCategory.find(
        c => (c._id || "Uncategorized") === name
      );
      const recent = recentEntry?.recent || 0;
      const count = recentEntry?.count || 0;
      const previous = previousMap[name] || 0;
      return {
        name,
        recent,
        previous,
        count,
        /* deltaPct: % change recent vs previous; null when no prior spend,
           so the AI reads "new category" instead of a misleading +Infinity. */
        deltaPct: previous > 0
          ? Number((((recent - previous) / previous) * 100).toFixed(1))
          : (recent > 0 ? null : 0)
      };
    })
    .sort((a, b) => b.recent - a.recent);

  const monthTotal = monthlyExpenses.length > 0 ? monthlyExpenses[0].monthlyTotal : 0;

  snapshot.spendingAnalysis = {
    periodDays: 30,
    avgDailySpend: Number((monthTotal / 30).toFixed(2)),
    categories: analysisCategories,
    topExpenses: topExpenses.map(e => ({
      title: e.title,
      amount: e.amount,
      category: e.category || "Uncategorized",
      date: e.date
    }))
  };

  /* ---------- FRIEND BALANCES ---------- */
  /* ---------- FRIEND BALANCES (SOURCE OF TRUTH: USER MODEL) ---------- */

  const user = await User.findById(userId)
    .populate("friends.friend", "username")
    .lean();

  snapshot.friends = (user.friends || [])
    .filter(f => String(f.friend?._id) !== String(userId)) // 🚫 safety: no self
    .map(f => ({
      friendId: f.friend?._id,
      friendName: f.friend?.username,
      netBalance: f.balance
    }));
}



// export async function applyExpenseCreate(expense) {
//   const affectedUsers = new Set([
//     expense.paidBy.toString(),
//     ...expense.owedBy.map(o => o.user.toString())
//   ]);
//   console.log("affectedUsers", affectedUsers);

//   for (const userId of affectedUsers) {
//     console.log("userId", userId);
//     let snapshot = await UserFinancialSnapshot.findOne({ userId });

//     if (!snapshot) {
//       snapshot = await createSnapshot(userId);
//     }


//     if (String(expense.paidBy) === String(userId)) {
//       // Spending
//       const categoryKey = typeof expense.category === "string" && expense.category.trim()
//     ? expense.category
//     : "Uncategorized";

// snapshot.spending.categoryTotals.set(
//   categoryKey,
//   (snapshot.spending.categoryTotals.get(categoryKey) || 0) +
//     expense.amount
// );
//       // Group
//       if (expense.group) {
//         let group = snapshot.groups.find(
//           g => String(g.groupId) === String(expense.group)
//         );

//         if (!group) {
//           snapshot.groups.push({
//             groupId: expense.group,
//             yourTotalSpend: expense.amount,
//             groupTotal: expense.amount,
//             categoryTotals: { [expense.category]: expense.amount },
//             topCategory: expense.category
//           });
//         } else {
//           group.yourTotalSpend += expense.amount;
//           group.groupTotal += expense.amount;

//           group.categoryTotals[expense.category] =
//             (group.categoryTotals[expense.category] || 0) + expense.amount;

//           group.topCategory = Object.entries(group.categoryTotals)
//             .sort((a, b) => b[1] - a[1])[0][0];
//         }
//       }
//     }

//     // Friend balances
//     for (const o of expense.owedBy) {
//       if (String(o.user) !== String(userId)) continue;

//       let friend = snapshot.friends.find(
//         f => String(f.friendId) === String(expense.paidBy)
//       );

//       if (!friend) {
//         snapshot.friends.push({
//           friendId: expense.paidBy,
//           netBalance: -o.amount
//         });
//       } else {
//         friend.netBalance -= o.amount;
//       }
//     }

//     snapshot.version += 1;
//     snapshot.lastUpdated = new Date();
//     await snapshot.save();
//   }
// }




// export async function applyExpenseDelete(expense) {
//   const affectedUsers = new Set([
//     expense.paidBy.toString(),
//     ...expense.owedBy.map(o => o.user.toString())
//   ]);

//   for (const userId of affectedUsers) {
//     let snapshot = await UserFinancialSnapshot.findOne({ userId });

//     // Safety fallback
//     if (!snapshot) {
//       snapshot = await createSnapshot(userId);
//       continue;
//     }

//     /* ------------------------------
//        PAID BY USER (REVERSE SPENDING)
//     ------------------------------ */
//     if (String(expense.paidBy) === String(userId)) {
//       // Reverse total spend
//       snapshot.spending.totalSpend -= expense.amount;

//       // Reverse category spend
//       const currentCategoryTotal =
//         snapshot.spending.categoryTotals.get(expense.category) || 0;

//       if (currentCategoryTotal <= expense.amount) {
//         snapshot.spending.categoryTotals.delete(expense.category);
//       } else {
//         snapshot.spending.categoryTotals.set(
//           expense.category,
//           currentCategoryTotal - expense.amount
//         );
//       }

//       /* -------- GROUP REVERSAL -------- */
//       if (expense.group) {
//         const group = snapshot.groups.find(
//           g => String(g.groupId) === String(expense.group)
//         );

//         if (group) {
//           group.yourTotalSpend -= expense.amount;
//           group.groupTotal -= expense.amount;

//           // Reverse group category
//           if (group.categoryTotals?.[expense.category] <= expense.amount) {
//             delete group.categoryTotals[expense.category];
//           } else {
//             group.categoryTotals[expense.category] -= expense.amount;
//           }

//           // Recompute top category safely
//           const entries = Object.entries(group.categoryTotals || {});
//           group.topCategory =
//             entries.length > 0
//               ? entries.sort((a, b) => b[1] - a[1])[0][0]
//               : null;

//           // Cleanup empty group
//           if (group.groupTotal <= 0) {
//             snapshot.groups = snapshot.groups.filter(
//               g => String(g.groupId) !== String(expense.group)
//             );
//           }
//         }
//       }
//     }

//     /* ------------------------------
//        OWED USERS (REVERSE BALANCES)
//     ------------------------------ */
//     for (const o of expense.owedBy) {
//       if (String(o.user) !== String(userId)) continue;

//       const friend = snapshot.friends.find(
//         f => String(f.friendId) === String(expense.paidBy)
//       );

//       if (friend) {
//         friend.netBalance += o.amount;

//         // Cleanup zero balances
//         if (friend.netBalance === 0) {
//           snapshot.friends = snapshot.friends.filter(
//             f => String(f.friendId) !== String(expense.paidBy)
//           );
//         }
//       }
//     }

//     snapshot.version += 1;
//     snapshot.lastUpdated = new Date();
//     await snapshot.save();
//   }
// }


export async function applyExpenseCreate(expense) {
  const affectedUsers = new Set([
    expense.paidBy.toString(),
    ...expense.owedBy.map(o => o.user.toString())
  ]);

  for (const userId of affectedUsers) {
    let snapshot = await UserFinancialSnapshot.findOne({ userId });

    if (!snapshot) {
      snapshot = await createSnapshot(userId);
      continue;
    }

    // 🔥 FULL REBUILD — SINGLE SOURCE OF TRUTH
    snapshot.groups = [];
    snapshot.friends = [];
    snapshot.spending.categoryTotals.clear();

    await buildFullSnapshot(snapshot, userId);

    snapshot.version += 1;
    snapshot.lastUpdated = new Date();
    await snapshot.save();
    invalidateAICache(userId);
  }
}

export async function applyExpenseDelete(expense) {
  const affectedUsers = new Set([
    expense.paidBy.toString(),
    ...expense.owedBy.map(o => o.user.toString())
  ]);

  for (const userId of affectedUsers) {
    let snapshot = await UserFinancialSnapshot.findOne({ userId });

    if (!snapshot) {
      snapshot = await createSnapshot(userId);
      continue;
    }

    snapshot.groups = [];
    snapshot.friends = [];
    snapshot.spending.categoryTotals.clear();

    await buildFullSnapshot(snapshot, userId);

    snapshot.version += 1;
    snapshot.lastUpdated = new Date();
    await snapshot.save();
    invalidateAICache(userId);
  }
}

export async function applyExpenseUpdate(oldExpense, newExpense) {
  const affectedUsers = new Set([
    (oldExpense.paidBy?._id || oldExpense.paidBy).toString(),
    ...oldExpense.owedBy.map(o => (o.user?._id || o.user).toString()),
    (newExpense.paidBy?._id || newExpense.paidBy).toString(),
    ...newExpense.owedBy.map(o => (o.user?._id || o.user).toString())
  ]);

  for (const userId of affectedUsers) {
    let snapshot = await UserFinancialSnapshot.findOne({ userId });

    if (!snapshot) {
      try {
        await createSnapshot(userId);
      } catch (e) {
        console.error("Error creating snapshot in applyExpenseUpdate:", e);
      }
      continue;
    }

    snapshot.groups = [];
    snapshot.friends = [];
    snapshot.spending.categoryTotals.clear();

    await buildFullSnapshot(snapshot, userId);

    snapshot.version += 1;
    snapshot.lastUpdated = new Date();
    await snapshot.save();
    invalidateAICache(userId);
  }
}

