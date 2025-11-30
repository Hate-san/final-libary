// API Base URL
const API_URL = '/api';

// State Management
const state = {
  user: null,
  token: null,
  books: [],
  borrows: [],
  currentPage: 'home'
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  loadUserFromStorage();
  initRouter();
  renderNavigation();
  navigateTo(window.location.hash || '#home');
});

// Storage Functions
function saveUserToStorage(user, token) {
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('token', token);
  state.user = user;
  state.token = token;
}

function loadUserFromStorage() {
  const user = localStorage.getItem('user');
  const token = localStorage.getItem('token');
  if (user && token) {
    state.user = JSON.parse(user);
    state.token = token;
  }
}

function logout() {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
  state.user = null;
  state.token = null;
  showToast('Logged out successfully');
  navigateTo('#login');
}

// API Helper
async function apiCall(endpoint, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(state.token && { 'Authorization': `Bearer ${state.token}` })
    },
    ...options
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  } catch (error) {
    showToast(error.message, 'danger');
    throw error;
  }
}

// Toast Notification
function showToast(message, type = 'success') {
  const toastEl = document.getElementById('toast');
  const toastBody = document.getElementById('toastMessage');
  toastBody.textContent = message;
  toastEl.className = `toast bg-${type} text-white`;
  const toast = new bootstrap.Toast(toastEl);
  toast.show();
}

// Router
function initRouter() {
  window.addEventListener('hashchange', () => {
    navigateTo(window.location.hash);
  });
}

function navigateTo(hash) {
  const route = hash.replace('#', '') || 'home';
  state.currentPage = route;
  renderNavigation();

  const routes = {
    'home': renderHome,
    'login': renderLogin,
    'register': renderRegister,
    'books': renderBooks,
    'my-books': renderMyBooks,
    'admin': renderAdmin,
    'history': renderHistory
  };

  const renderFunction = routes[route] || renderHome;
  renderFunction();
}

// Navigation
function renderNavigation() {
  const navMenu = document.getElementById('navMenu');
  
  if (!state.user) {
    navMenu.innerHTML = `
      <li class="nav-item"><a class="nav-link" href="#home">Home</a></li>
      <li class="nav-item"><a class="nav-link" href="#books">Books</a></li>
      <li class="nav-item"><a class="nav-link" href="#login">Login</a></li>
      <li class="nav-item"><a class="nav-link" href="#register">Register</a></li>
    `;
  } else {
    const adminMenu = state.user.role === 'admin' 
      ? '<li class="nav-item"><a class="nav-link" href="#admin">Admin</a></li>' 
      : '';
    
    navMenu.innerHTML = `
      <li class="nav-item"><a class="nav-link" href="#books">Books</a></li>
      <li class="nav-item"><a class="nav-link" href="#my-books">My Books</a></li>
      <li class="nav-item"><a class="nav-link" href="#history">History</a></li>
      ${adminMenu}
      <li class="nav-item"><span class="nav-link">👤 ${state.user.name}</span></li>
      <li class="nav-item"><button class="btn btn-sm btn-outline-light" onclick="logout()">Logout</button></li>
    `;
  }
}

// Pages
function renderHome() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="hero fade-in">
      <h1>📚 Student Library Management System</h1>
      <p>Borrow books, manage your reading, and never miss a due date</p>
      ${!state.user ? `
        <div class="mt-4">
          <a href="#login" class="btn btn-light btn-lg me-2">Login</a>
          <a href="#register" class="btn btn-outline-light btn-lg">Register</a>
        </div>
      ` : `
        <div class="mt-4">
          <a href="#books" class="btn btn-light btn-lg">Browse Books</a>
        </div>
      `}
    </div>
    
    <div class="row mt-4">
      <div class="col-md-4">
        <div class="card text-center">
          <div class="card-body">
            <h3>📖</h3>
            <h5>Browse Books</h5>
            <p>Explore our extensive collection of books</p>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card text-center">
          <div class="card-body">
            <h3>🔍</h3>
            <h5>Easy Search</h5>
            <p>Find books by title, author, or ISBN</p>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card text-center">
          <div class="card-body">
            <h3>⏰</h3>
            <h5>Track Due Dates</h5>
            <p>Get reminders and avoid late fees</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderLogin() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="row justify-content-center fade-in">
      <div class="col-md-6 col-lg-4">
        <div class="card">
          <div class="card-body p-4">
            <h2 class="text-center mb-4">Login</h2>
            <form id="loginForm">
              <div class="mb-3">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" id="email" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Password</label>
                <input type="password" class="form-control" id="password" required>
              </div>
              <button type="submit" class="btn btn-primary w-100">Login</button>
            </form>
            <p class="text-center mt-3">
              Don't have an account? <a href="#register">Register</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('loginForm').addEventListener('submit', handleLogin);
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    const data = await apiCall('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    saveUserToStorage(data.user, data.token);
    showToast('Login successful!');
    navigateTo('#books');
  } catch (error) {
    console.error('Login failed:', error);
  }
}

function renderRegister() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="row justify-content-center fade-in">
      <div class="col-md-6 col-lg-4">
        <div class="card">
          <div class="card-body p-4">
            <h2 class="text-center mb-4">Register</h2>
            <form id="registerForm">
              <div class="mb-3">
                <label class="form-label">Name</label>
                <input type="text" class="form-control" id="name" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" id="email" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Password</label>
                <input type="password" class="form-control" id="password" minlength="6" required>
              </div>
              <button type="submit" class="btn btn-primary w-100">Register</button>
            </form>
            <p class="text-center mt-3">
              Already have an account? <a href="#login">Login</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('registerForm').addEventListener('submit', handleRegister);
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    const data = await apiCall('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });

    saveUserToStorage(data.user, data.token);
    showToast('Registration successful!');
    navigateTo('#books');
  } catch (error) {
    console.error('Registration failed:', error);
  }
}

async function renderBooks() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="fade-in">
      <h2 class="mb-4">Book Catalog</h2>
      
      <div class="search-container">
        <input type="text" class="form-control search-input" id="searchInput" placeholder="Search by title, author, or ISBN...">
      </div>

      <div id="booksList" class="row">
        <div class="spinner-container"><div class="spinner-border text-primary"></div></div>
      </div>
    </div>
  `;

  loadBooks();

  document.getElementById('searchInput').addEventListener('input', (e) => {
    loadBooks(e.target.value);
  });
}

async function loadBooks(query = '') {
  try {
    const data = await apiCall(`/books?q=${encodeURIComponent(query)}`);
    displayBooks(data.books);
  } catch (error) {
    console.error('Failed to load books:', error);
  }
}

function displayBooks(books) {
  const booksList = document.getElementById('booksList');
  
  if (books.length === 0) {
    booksList.innerHTML = '<div class="empty-state"><h4>No books found</h4></div>';
    return;
  }

  booksList.innerHTML = books.map(book => `
    <div class="col-md-6 col-lg-4">
      <div class="card book-card">
        <div class="card-body">
          <h5 class="card-title">${book.title}</h5>
          <p class="card-text text-muted">by ${book.author}</p>
          ${book.description ? `<p class="card-text">${book.description.substring(0, 100)}...</p>` : ''}
          <div class="d-flex justify-content-between align-items-center">
            <span class="badge ${book.copies > 0 ? 'available' : 'unavailable'}">
              ${book.copies > 0 ? `${book.copies} available` : 'Not available'}
            </span>
            ${book.isbn ? `<small class="text-muted">ISBN: ${book.isbn}</small>` : ''}
          </div>
        </div>
        <div class="card-footer">
          ${state.user && book.copies > 0 ? 
            `<button class="btn btn-sm btn-primary w-100" onclick="borrowBook('${book._id}')">Borrow</button>` :
            book.copies === 0 ? '<small class="text-danger">Out of stock</small>' :
            '<small class="text-muted">Login to borrow</small>'
          }
        </div>
      </div>
    </div>
  `).join('');
}

async function borrowBook(bookId) {
  if (!state.user) {
    showToast('Please login to borrow books', 'warning');
    navigateTo('#login');
    return;
  }

  try {
    const data = await apiCall('/borrow', {
      method: 'POST',
      body: JSON.stringify({ bookId })
    });

    showToast(data.message);
    loadBooks();
    
  } catch (error) {
    console.error('Borrow failed:', error);
  }
}

async function renderMyBooks() {
  if (!state.user) {
    navigateTo('#login');
    return;
  }

  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="fade-in">
      <h2 class="mb-4">My Borrowed Books</h2>
      <div id="myBooksList">
        <div class="spinner-container"><div class="spinner-border text-primary"></div></div>
      </div>
    </div>
  `;

  try {
    const data = await apiCall('/borrow/my-books');
    displayMyBooks(data.borrows);
  } catch (error) {
    console.error('Failed to load borrowed books:', error);
  }
}

function displayMyBooks(borrows) {
  const myBooksList = document.getElementById('myBooksList');
  
  if (borrows.length === 0) {
    myBooksList.innerHTML = '<div class="empty-state"><h4>You have no borrowed books</h4><a href="#books" class="btn btn-primary">Browse Books</a></div>';
    return;
  }

  myBooksList.innerHTML = borrows.map(borrow => {
    const dueDate = new Date(borrow.dueDate);
    const today = new Date();
    const isOverdue = dueDate < today;
    
    return `
      <div class="card mb-3">
        <div class="card-body">
          <div class="row align-items-center">
            <div class="col-md-6">
              <h5>${borrow.bookId.title}</h5>
              <p class="text-muted mb-0">by ${borrow.bookId.author}</p>
            </div>
            <div class="col-md-3">
              <small class="text-muted">Due Date:</small>
              <p class="mb-0 ${isOverdue ? 'text-danger' : ''}">${dueDate.toLocaleDateString()}</p>
              <span class="badge ${borrow.status}">${borrow.status}</span>
            </div>
            <div class="col-md-3 text-end">
              ${borrow.fine > 0 ? `<p class="fine-amount">Fine: $${borrow.fine}</p>` : ''}
              <button class="btn btn-sm btn-success" onclick="returnBook('${borrow._id}')">Return Book</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function returnBook(borrowId) {
  try {
    const data = await apiCall(`/borrow/return/${borrowId}`, {
      method: 'POST',
      body: JSON.stringify({})
    });

    showToast(data.message);
    renderMyBooks();
  } catch (error) {
    console.error('Return failed:', error);
  }
}

async function renderHistory() {
  if (!state.user) {
    navigateTo('#login');
    return;
  }

  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="fade-in">
      <h2 class="mb-4">Borrowing History</h2>
      <div id="historyList">
        <div class="spinner-container"><div class="spinner-border text-primary"></div></div>
      </div>
    </div>
  `;

  try {
    const data = await apiCall(`/borrow/user/${state.user.id}`);
    displayHistory(data.borrows);
  } catch (error) {
    console.error('Failed to load history:', error);
  }
}

function displayHistory(borrows) {
  const historyList = document.getElementById('historyList');
  
  if (borrows.length === 0) {
    historyList.innerHTML = '<div class="empty-state"><h4>No borrowing history</h4></div>';
    return;
  }

  historyList.innerHTML = `
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th>Book</th>
            <th>Borrow Date</th>
            <th>Due Date</th>
            <th>Return Date</th>
            <th>Status</th>
            <th>Fine</th>
          </tr>
        </thead>
        <tbody>
          ${borrows.map(borrow => `
            <tr>
              <td>${borrow.bookId?.title || 'N/A'}</td>
              <td>${new Date(borrow.borrowDate).toLocaleDateString()}</td>
              <td>${new Date(borrow.dueDate).toLocaleDateString()}</td>
              <td>${borrow.returnDate ? new Date(borrow.returnDate).toLocaleDateString() : '-'}</td>
              <td><span class="badge ${borrow.status}">${borrow.status}</span></td>
              <td class="${borrow.fine > 0 ? 'fine-amount' : ''}">$${borrow.fine.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// Admin Dashboard
async function renderAdmin() {
  if (!state.user || state.user.role !== 'admin') {
    showToast('Access denied. Admin only.', 'danger');
    navigateTo('#home');
    return;
  }

  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="fade-in">
      <h2 class="mb-4">Admin Dashboard</h2>
      
      <div class="row mb-4" id="statsContainer">
        <div class="spinner-container"><div class="spinner-border text-primary"></div></div>
      </div>

      <ul class="nav nav-tabs mb-4" role="tablist">
        <li class="nav-item">
          <a class="nav-link active" data-bs-toggle="tab" href="#manageBooks">Manage Books</a>
        </li>
        <li class="nav-item">
          <a class="nav-link" data-bs-toggle="tab" href="#overdueBooks">Overdue Books</a>
        </li>
      </ul>

      <div class="tab-content">
        <div class="tab-pane fade show active" id="manageBooks">
          <button class="btn btn-primary mb-3" onclick="showAddBookModal()">+ Add New Book</button>
          <div id="adminBooksList">
            <div class="spinner-container"><div class="spinner-border text-primary"></div></div>
          </div>
        </div>
        
        <div class="tab-pane fade" id="overdueBooks">
          <div id="overdueList">
            <div class="spinner-container"><div class="spinner-border text-primary"></div></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Add/Edit Book Modal -->
    <div class="modal fade" id="bookModal" tabindex="-1">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="bookModalTitle">Add New Book</h5>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="bookForm">
              <input type="hidden" id="bookId">
              <div class="mb-3">
                <label class="form-label">Title *</label>
                <input type="text" class="form-control" id="bookTitle" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Author *</label>
                <input type="text" class="form-control" id="bookAuthor" required>
              </div>
              <div class="mb-3">
                <label class="form-label">ISBN</label>
                <input type="text" class="form-control" id="bookIsbn">
              </div>
              <div class="mb-3">
                <label class="form-label">Description</label>
                <textarea class="form-control" id="bookDescription" rows="3"></textarea>
              </div>
              <div class="mb-3">
                <label class="form-label">Total Copies *</label>
                <input type="number" class="form-control" id="bookCopies" min="1" required>
              </div>
              <button type="submit" class="btn btn-primary w-100">Save Book</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;

  loadAdminStats();
  loadAdminBooks();
  loadOverdueBooks();

  document.getElementById('bookForm').addEventListener('submit', handleBookSubmit);
}

async function loadAdminStats() {
  try {
    const data = await apiCall('/borrow/stats');
    const statsContainer = document.getElementById('statsContainer');
    
    statsContainer.innerHTML = `
      <div class="col-md-3">
        <div class="stat-card" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
          <h3>${data.stats.totalBorrows}</h3>
          <p>Total Borrows</p>
        </div>
      </div>
      <div class="col-md-3">
        <div class="stat-card" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);">
          <h3>${data.stats.activeBorrows}</h3>
          <p>Active Borrows</p>
        </div>
      </div>
      <div class="col-md-3">
        <div class="stat-card" style="background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);">
          <h3>${data.stats.overdueBorrows}</h3>
          <p>Overdue Books</p>
        </div>
      </div>
      <div class="col-md-3">
        <div class="stat-card" style="background: linear-gradient(135deg, #30cfd0 0%, #330867 100%);">
          <h3>$${data.stats.totalFines.toFixed(2)}</h3>
          <p>Total Fines</p>
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Failed to load stats:', error);
  }
}

async function loadAdminBooks() {
  try {
    const data = await apiCall('/books');
    displayAdminBooks(data.books);
  } catch (error) {
    console.error('Failed to load books:', error);
  }
}

function displayAdminBooks(books) {
  const adminBooksList = document.getElementById('adminBooksList');
  
  if (books.length === 0) {
    adminBooksList.innerHTML = '<div class="empty-state"><h4>No books in library</h4></div>';
    return;
  }

  adminBooksList.innerHTML = `
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Author</th>
            <th>ISBN</th>
            <th>Available/Total</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${books.map(book => `
            <tr>
              <td>${book.title}</td>
              <td>${book.author}</td>
              <td>${book.isbn || '-'}</td>
              <td>${book.copies}/${book.totalCopies}</td>
              <td>
                <button class="btn btn-sm btn-warning" onclick="editBook('${book._id}')">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteBook('${book._id}')">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

async function loadOverdueBooks() {
  try {
    const data = await apiCall('/borrow/overdue');
    displayOverdueBooks(data.borrows);
  } catch (error) {
    console.error('Failed to load overdue books:', error);
  }
}

function displayOverdueBooks(borrows) {
  const overdueList = document.getElementById('overdueList');
  
  if (borrows.length === 0) {
    overdueList.innerHTML = '<div class="alert alert-success">No overdue books!</div>';
    return;
  }

  overdueList.innerHTML = `
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Email</th>
            <th>Book</th>
            <th>Due Date</th>
            <th>Days Overdue</th>
            <th>Fine</th>
          </tr>
        </thead>
        <tbody>
          ${borrows.map(borrow => {
            const dueDate = new Date(borrow.dueDate);
            const today = new Date();
            const daysOverdue = Math.ceil((today - dueDate) / (1000 * 60 * 60 * 24));
            
            return `
              <tr>
                <td>${borrow.userId?.name || 'N/A'}</td>
                <td>${borrow.userId?.email || 'N/A'}</td>
                <td>${borrow.bookId?.title || 'N/A'}</td>
                <td>${dueDate.toLocaleDateString()}</td>
                <td class="text-danger">${daysOverdue}</td>
                <td class="fine-amount">$${borrow.fine.toFixed(2)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function showAddBookModal() {
  document.getElementById('bookModalTitle').textContent = 'Add New Book';
  document.getElementById('bookForm').reset();
  document.getElementById('bookId').value = '';
  const modal = new bootstrap.Modal(document.getElementById('bookModal'));
  modal.show();
}

async function editBook(bookId) {
  try {
    const data = await apiCall(`/books/${bookId}`);
    const book = data.book;
    
    document.getElementById('bookModalTitle').textContent = 'Edit Book';
    document.getElementById('bookId').value = book._id;
    document.getElementById('bookTitle').value = book.title;
    document.getElementById('bookAuthor').value = book.author;
    document.getElementById('bookIsbn').value = book.isbn || '';
    document.getElementById('bookDescription').value = book.description || '';
    document.getElementById('bookCopies').value = book.totalCopies;
    
    const modal = new bootstrap.Modal(document.getElementById('bookModal'));
    modal.show();
  } catch (error) {
    console.error('Failed to load book:', error);
  }
}

async function handleBookSubmit(e) {
  e.preventDefault();
  
  const bookId = document.getElementById('bookId').value;
  const bookData = {
    title: document.getElementById('bookTitle').value,
    author: document.getElementById('bookAuthor').value,
    isbn: document.getElementById('bookIsbn').value,
    description: document.getElementById('bookDescription').value,
    totalCopies: parseInt(document.getElementById('bookCopies').value)
  };

  try {
    if (bookId) {
      await apiCall(`/books/${bookId}`, {
        method: 'PUT',
        body: JSON.stringify(bookData)
      });
      showToast('Book updated successfully');
    } else {
      await apiCall('/books', {
        method: 'POST',
        body: JSON.stringify(bookData)
      });
      showToast('Book added successfully');
    }
    
    bootstrap.Modal.getInstance(document.getElementById('bookModal')).hide();
    loadAdminBooks();
  } catch (error) {
    console.error('Failed to save book:', error);
  }
}

async function deleteBook(bookId) {
  if (!confirm('Are you sure you want to delete this book?')) {
    return;
  }

  try {
    await apiCall(`/books/${bookId}`, { method: 'DELETE' });
    showToast('Book deleted successfully');
    loadAdminBooks();
  } catch (error) {
    console.error('Failed to delete book:', error);
  }
}
