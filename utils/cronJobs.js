const cron = require('node-cron');
const Borrow = require('../models/Borrow');
const { FINE_PER_DAY } = require('../config/constants');

// Run daily at 1:00 AM to check for overdue books
const checkOverdueBooks = () => {
  cron.schedule('0 1 * * *', async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      console.log(`[CRON] Checking for overdue books at ${new Date().toISOString()}`);

      // Find all borrowed books that are past due date
      const overdueBorrows = await Borrow.find({
        dueDate: { $lt: today },
        returnDate: null,
        status: 'borrowed'
      }).populate('userId', 'name email').populate('bookId', 'title author');

      if (overdueBorrows.length > 0) {
        console.log(`[CRON] Found ${overdueBorrows.length} overdue books`);

        for (const borrow of overdueBorrows) {
          // Calculate current fine
          const diffTime = today - new Date(borrow.dueDate);
          const daysOverdue = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          const fine = daysOverdue * FINE_PER_DAY;

          // Update status and fine
          borrow.status = 'overdue';
          borrow.fine = fine;
          await borrow.save();

          console.log(`[CRON] Book "${borrow.bookId?.title}" is ${daysOverdue} days overdue. Fine: $${fine}`);
          
          // Here you could send email notifications
          // sendEmailNotification(borrow.userId.email, borrow);
        }
      } else {
        console.log('[CRON] No overdue books found');
      }
    } catch (error) {
      console.error('[CRON] Error checking overdue books:', error.message);
    }
  });

  console.log('[CRON] Overdue checker scheduled (runs daily at 1:00 AM)');
};

// Optional: Send reminder 2 days before due date
const sendDueReminders = () => {
  cron.schedule('0 9 * * *', async () => {
    try {
      const today = new Date();
      const twoDaysFromNow = new Date(today);
      twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2);
      twoDaysFromNow.setHours(23, 59, 59, 999);

      const upcomingDue = await Borrow.find({
        dueDate: { $lte: twoDaysFromNow, $gte: today },
        status: 'borrowed'
      }).populate('userId', 'name email').populate('bookId', 'title');

      if (upcomingDue.length > 0) {
        console.log(`[CRON] Found ${upcomingDue.length} books due soon`);
        
        for (const borrow of upcomingDue) {
          console.log(`[CRON] Reminder: "${borrow.bookId?.title}" due on ${borrow.dueDate.toLocaleDateString()}`);
          // Send reminder email
          // sendReminderEmail(borrow.userId.email, borrow);
        }
      }
    } catch (error) {
      console.error('[CRON] Error sending due reminders:', error.message);
    }
  });

  console.log('[CRON] Due date reminder scheduled (runs daily at 9:00 AM)');
};

module.exports = { checkOverdueBooks, sendDueReminders };
