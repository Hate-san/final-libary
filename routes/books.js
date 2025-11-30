const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Book = require('../models/Book');
const { protect, adminOnly } = require('../middleware/auth');

// @route   GET /api/books
// @desc    Get all books with search
// @access  Public
router.get('/', async (req, res, next) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const query = {};

    // Text search
    if (q) {
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { author: { $regex: q, $options: 'i' } },
        { isbn: { $regex: q, $options: 'i' } }
      ];
    }

    const books = await Book.find(query)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const count = await Book.countDocuments(query);

    res.json({
      success: true,
      books,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/books/:id
// @desc    Get single book
// @access  Public
router.get('/:id', async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json({ success: true, book });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/books
// @desc    Add new book (admin only)
// @access  Private/Admin
router.post('/', protect, adminOnly, [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('author').trim().notEmpty().withMessage('Author is required'),
  body('totalCopies').isInt({ min: 1 }).withMessage('Total copies must be at least 1')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, author, isbn, description, totalCopies } = req.body;

    const book = await Book.create({
      title,
      author,
      isbn,
      description,
      totalCopies,
      copies: totalCopies
    });

    res.status(201).json({ success: true, book });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/books/:id
// @desc    Update book (admin only)
// @access  Private/Admin
router.put('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const { title, author, isbn, description, totalCopies } = req.body;
    
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    // Calculate copies difference if totalCopies changed
    if (totalCopies !== undefined && totalCopies !== book.totalCopies) {
      const difference = totalCopies - book.totalCopies;
      book.copies = Math.max(0, book.copies + difference);
      book.totalCopies = totalCopies;
    }

    if (title) book.title = title;
    if (author) book.author = author;
    if (isbn !== undefined) book.isbn = isbn;
    if (description !== undefined) book.description = description;

    await book.save();

    res.json({ success: true, book });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/books/:id
// @desc    Delete book (admin only)
// @access  Private/Admin
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }

    await book.deleteOne();

    res.json({ success: true, message: 'Book deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
