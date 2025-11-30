const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Book title is required'],
    trim: true,
    maxlength: 255
  },
  author: {
    type: String,
    required: [true, 'Author is required'],
    trim: true,
    maxlength: 255
  },
  isbn: {
    type: String,
    trim: true,
    maxlength: 50,
    unique: true,
    sparse: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000
  },
  copies: {
    type: Number,
    required: true,
    min: 0,
    default: 1
  },
  totalCopies: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for search functionality
bookSchema.index({ title: 'text', author: 'text' });

module.exports = mongoose.model('Book', bookSchema);
