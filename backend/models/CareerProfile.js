const mongoose = require('mongoose');

const savedCourseSchema = new mongoose.Schema(
  {
    courseCode: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    provider: { type: String, default: 'CourseFlow Academy', trim: true },
    level: { type: String, default: 'Intermediate' },
    duration: { type: String, default: '6 Weeks' },
    matchScore: { type: Number, default: 85 },
    status: {
      type: String,
      enum: ['Bookmarked', 'In Progress', 'Completed'],
      default: 'Bookmarked',
    },
  },
  { _id: false }
);

const careerProfileSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      unique: true,
    },
    interests: {
      type: [String],
      default: [],
    },
    careerGoal: {
      type: String,
      default: 'Full-Stack Software Engineer',
      trim: true,
    },
    preferredLevel: {
      type: String,
      enum: ['All', 'Beginner', 'Intermediate', 'Advanced'],
      default: 'All',
    },
    savedCourses: {
      type: [savedCourseSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.CareerProfile || mongoose.model('CareerProfile', careerProfileSchema);
