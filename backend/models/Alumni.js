const mongoose = require('mongoose');

const alumniSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    graduationYear: { type: Number, required: true },
    department: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    location: { type: String, default: 'Remote / Hybrid', trim: true },
    expertise: { type: [String], default: [] },
    email: { type: String, required: true, trim: true, lowercase: true },
    linkedin: { type: String, default: '', trim: true },
    bio: { type: String, default: '', trim: true, maxlength: 600 },
    availableForMentorship: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const mentorshipRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    alumni: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Alumni',
      required: true,
    },
    topic: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true, maxlength: 800 },
    preferredSlot: { type: String, default: 'Weekends • Evening', trim: true },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Completed'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

mentorshipRequestSchema.index({ student: 1, createdAt: -1 });

const Alumni = mongoose.models.Alumni || mongoose.model('Alumni', alumniSchema);
const MentorshipRequest =
  mongoose.models.MentorshipRequest ||
  mongoose.model('MentorshipRequest', mentorshipRequestSchema);

module.exports = { Alumni, MentorshipRequest };
