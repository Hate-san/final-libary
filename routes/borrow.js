const express = require('express');
const router = express.Router();
const Borrow = require('../models/Borrow');
const Book = require('../models/Book');
const { protect, adminOnly } = require('../middleware/auth');
const { FINE_PER_DAY, DEFAULT_BORROW_DAYS } = require('../config/constants');

// Helper function to calculate fine
const calculateFine = (dueDate, returnDate) => {
  const due = new Date(dueDate);
  const ret = new Date(returnDate);
  
  if (ret <= due) return 0;
  
  const diffTime = ret - due;
  const daysOverdue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return daysOverdue * FINE_PER_DAY;
};

// @route   POST /api/borrow
// @desc    Borrow a book
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    const { bookId, days = DEFAULT_BORROW_DAYS } = req.body;
    const userId = req.user._id;

    // Check if book exists and has copies
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    if (book.copies <= 0) {
      return res.status(400).json({ error: 'No copies available' });
    }

    // Check if user already has this book borrowed
    const existingBorrow = await Borrow.findOne({
      userId,
      bookId,
      status: { $in: ['borrowed', 'overdue'] }
    });

    if (existingBorrow) {
      return res.status(400).json({ error: 'You already have this book borrowed' });
    }

    // Create borrow record
    const borrowDate = new Date();
    const dueDate = new Date(borrowDate);
    dueDate.setDate(dueDate.getDate() + parseInt(days));

    const borrow = await Borrow.create({
      userId,
      bookId,
      borrowDate,
      dueDate,
      status: 'borrowed'
    });

    // Decrease available copies
    book.copies -= 1;
    await book.save();

    // Populate book and user details
    await borrow.populate('bookId', 'title author isbn');
    await borrow.populate('userId', 'name email');

    res.status(201).json({
      success: true,
      borrow,
      message: `Book borrowed successfully. Due date: ${dueDate.toLocaleDateString()}`
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/borrow/return/:borrowId
// @desc    Return a borrowed book
// @access  Private
router.post('/return/:borrowId', protect, async (req, res, next) => {
  try {
    const { borrowId } = req.params;
    const { returnDate = new Date() } = req.body;

    const borrow = await Borrow.findById(borrowId);
    
    if (!borrow) {
      return res.status(404).json({ error: 'Borrow record not found' });
    }

    // Check if user owns this borrow or is admin
    if (borrow.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (borrow.status === 'returned') {
      return res.status(400).json({ error: 'Book already returned' });
    }

    // Calculate fine
    const fine = calculateFine(borrow.dueDate, returnDate);
    
    // Update borrow record
    borrow.returnDate = returnDate;
    borrow.fine = fine;
    borrow.status = fine > 0 ? 'overdue' : 'returned';
    await borrow.save();

    // Increase available copies
    const book = await Book.findById(borrow.bookId);
    if (book) {
      book.copies += 1;
      await book.save();
    }

    await borrow.populate('bookId', 'title author');

    res.json({
      success: true,
      borrow,
      message: fine > 0 
        ? `Book returned late. Fine: $${fine}` 
        : 'Book returned successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/borrow/user/:userId
// @desc    Get borrowing history for a user
// @access  Private
router.get('/user/:userId', protect, async (req, res, next) => {
  try {
    const { userId } = req.params;

    // Users can only view their own history unless admin
    if (userId !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const borrows = await Borrow.find({ userId })
      .populate('bookId', 'title author isbn')
      .sort({ borrowDate: -1 });

    res.json({ success: true, borrows });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/borrow/my-books
// @desc    Get current user's borrowed books
// @access  Private
router.get('/my-books', protect, async (req, res, next) => {
  try {
    const borrows = await Borrow.find({ 
      userId: req.user._id,
      status: { $in: ['borrowed', 'overdue'] }
    })
      .populate('bookId', 'title author isbn')
      .sort({ dueDate: 1 });

    res.json({ success: true, borrows });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/borrow/overdue
// @desc    Get all overdue books (admin only)
// @access  Private/Admin
router.get('/overdue', protect, adminOnly, async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueBorrows = await Borrow.find({
      dueDate: { $lt: today },
      status: { $in: ['borrowed', 'overdue'] }
    })
      .populate('userId', 'name email')
      .populate('bookId', 'title author isbn')
      .sort({ dueDate: 1 });

    res.json({ success: true, borrows: overdueBorrows });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/borrow/stats
// @desc    Get borrowing statistics (admin only)
// @access  Private/Admin
router.get('/stats', protect, adminOnly, async (req, res, next) => {
  try {
    const totalBorrows = await Borrow.countDocuments();
    const activeBorrows = await Borrow.countDocuments({ status: { $in: ['borrowed', 'overdue'] } });
    const overdueBorrows = await Borrow.countDocuments({ status: 'overdue' });
    const totalFines = await Borrow.aggregate([
      { $group: { _id: null, total: { $sum: '$fine' } } }
    ]);

    res.json({
      success: true,
      stats: {
        totalBorrows,
        activeBorrows,
        overdueBorrows,
        totalFines: totalFines.length > 0 ? totalFines[0].total : 0
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
