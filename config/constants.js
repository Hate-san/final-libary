module.exports = {
  FINE_PER_DAY: parseInt(process.env.FINE_PER_DAY) || 5,
  DEFAULT_BORROW_DAYS: parseInt(process.env.DEFAULT_BORROW_DAYS) || 14,
  ROLES: {
    STUDENT: 'student',
    ADMIN: 'admin'
  },
  BORROW_STATUS: {
    BORROWED: 'borrowed',
    RETURNED: 'returned',
    OVERDUE: 'overdue'
  }
};
