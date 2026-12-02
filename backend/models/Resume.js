const mongoose = require('mongoose');

const projectItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    techStack: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    link: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      unique: true,
    },
    headline: {
      type: String,
      default: '',
      trim: true,
      maxlength: 140,
    },
    summary: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1200,
    },
    skills: {
      type: [String],
      default: [],
    },
    projects: {
      type: [projectItemSchema],
      default: [],
    },
    achievements: {
      type: [String],
      default: [],
    },
    certifications: {
      type: [String],
      default: [],
    },
    links: {
      github: { type: String, default: '', trim: true },
      linkedin: { type: String, default: '', trim: true },
      portfolio: { type: String, default: '', trim: true },
    },
    template: {
      type: String,
      enum: ['executive', 'modern', 'minimal'],
      default: 'executive',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
