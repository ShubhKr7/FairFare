import express from 'express';
import upload from '../middleware/multer.js'; // 5MB limit, image filter
import {
    getUserFriendExpenses,
    getRecentExpensesForAllFriends,
    createPersonalExpense,
    parseExpenseImage,
    getPersonalExpenses,
    deletePersonalExpense,
    updatePersonalExpense,
    deleteExpense
} from '../controllers/expenses.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

// Personal Expense Routes (supports multipart/form-data with optional image)
router.post('/personal', auth, upload.single('image'), createPersonalExpense);
router.post('/personal/parse-image', auth, upload.single('image'), parseExpenseImage);
router.get('/personal', auth, getPersonalExpenses);
router.get('/friends/recent', auth, getRecentExpensesForAllFriends);
router.delete('/personal/:id', auth, deletePersonalExpense);
router.put('/personal/:id', auth, updatePersonalExpense);

// Generic Expense Delete Route (matches frontend DELETE /expenses/:id)
router.delete('/:id', auth, deleteExpense);

// Friend Expense Routes
router.get('/:currentUserId/:friendId', auth, getUserFriendExpenses);

export default router;
