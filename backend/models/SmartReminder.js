const mongoose = require('mongoose');

const smartReminderSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    category: {
      type: String,
      enum: ['Exam', 'Fee Payment', 'Assignment', 'Attendance Warning'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Active', 'Completed', 'Dismissed'],
      default: 'Active',
    },
    attendancePercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    amountDue: {
      type: Number,
      min: 0,
      default: null,
    },
  },
  { timestamps: true }
);

smartReminderSchema.index({ student: 1, status: 1, dueDate: 1 });

module.exports =
  mongoose.models.SmartReminder ||
  mongoose.model('SmartReminder', smartReminderSchema);
