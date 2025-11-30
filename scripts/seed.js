require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Book = require('../models/Book');
const connectDB = require('../config/database');

const sampleBooks = [
  {
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    isbn: '978-0061120084',
    description: 'A gripping tale of racial inequality and childhood innocence in the American South.',
    totalCopies: 5,
    copies: 5
  },
  {
    title: '1984',
    author: 'George Orwell',
    isbn: '978-0451524935',
    description: 'A dystopian social science fiction novel and cautionary tale.',
    totalCopies: 3,
    copies: 3
  },
  {
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    isbn: '978-0141439518',
    description: 'A romantic novel of manners set in Georgian England.',
    totalCopies: 4,
    copies: 4
  },
  {
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    isbn: '978-0743273565',
    description: 'A novel about the American Dream in the Roaring Twenties.',
    totalCopies: 6,
    copies: 6
  },
  {
    title: 'Harry Potter and the Philosopher\'s Stone',
    author: 'J.K. Rowling',
    isbn: '978-0439708180',
    description: 'The first novel in the Harry Potter series.',
    totalCopies: 8,
    copies: 8
  },
  {
    title: 'The Catcher in the Rye',
    author: 'J.D. Salinger',
    isbn: '978-0316769174',
    description: 'A story about teenage rebellion and alienation.',
    totalCopies: 3,
    copies: 3
  },
  {
    title: 'The Hobbit',
    author: 'J.R.R. Tolkien',
    isbn: '978-0547928227',
    description: 'A fantasy novel and children\'s book about the quest of Bilbo Baggins.',
    totalCopies: 5,
    copies: 5
  },
  {
    title: 'Animal Farm',
    author: 'George Orwell',
    isbn: '978-0451526342',
    description: 'An allegorical novella about the Russian Revolution.',
    totalCopies: 4,
    copies: 4
  }
];

async function seedDatabase() {
  try {
    await connectDB();

    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Book.deleteMany({});

    console.log('👤 Creating admin user...');
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@library.com',
      password: 'admin123',
      role: 'admin'
    });
    console.log('✅ Admin created: admin@library.com / admin123');

    console.log('👤 Creating sample student...');
    const student = await User.create({
      name: 'John Doe',
      email: 'student@library.com',
      password: 'student123',
      role: 'student'
    });
    console.log('✅ Student created: student@library.com / student123');

    console.log('📚 Adding books...');
    const books = await Book.insertMany(sampleBooks);
    console.log(`✅ Added ${books.length} books to the library`);

    console.log('\n✨ Database seeded successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('   Admin: admin@library.com / admin123');
    console.log('   Student: student@library.com / student123');
    console.log('\n🚀 Start the server with: npm start');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();
