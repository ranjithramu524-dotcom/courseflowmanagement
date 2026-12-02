const mongoose = require('mongoose');

const portfolioProjectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    techStack: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    liveUrl: { type: String, default: '', trim: true },
    repoUrl: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const portfolioCertificateSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    issuer: { type: String, default: '', trim: true },
    year: { type: String, default: '', trim: true },
    credentialUrl: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const portfolioSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      unique: true,
    },
    slug: {
      type: String,
      unique: true,
      trim: true,
      lowercase: true,
    },
    tagline: {
      type: String,
      default: '',
      trim: true,
      maxlength: 160,
    },
    about: {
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
      type: [portfolioProjectSchema],
      default: [],
    },
    certificates: {
      type: [portfolioCertificateSchema],
      default: [],
    },
    achievements: {
      type: [String],
      default: [],
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    socialLinks: {
      github: { type: String, default: '', trim: true },
      linkedin: { type: String, default: '', trim: true },
      website: { type: String, default: '', trim: true },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Portfolio || mongoose.model('Portfolio', portfolioSchema);
