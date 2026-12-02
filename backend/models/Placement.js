const mongoose = require('mongoose');

const placementDriveSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true },
    roleTitle: { type: String, required: true, trim: true },
    packageLpa: { type: Number, required: true, min: 0 },
    location: { type: String, default: 'Bengaluru / Hybrid', trim: true },
    driveDate: { type: Date, required: true },
    minCgpa: { type: Number, default: 6.5, min: 0, max: 10 },
    maxBacklogs: { type: Number, default: 0, min: 0 },
    eligibleDepartments: { type: [String], default: [] },
    eligibleYears: { type: [String], default: ['3rd Year', '4th Year'] },
    description: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Upcoming', 'Ongoing', 'Completed'],
      default: 'Upcoming',
    },
  },
  { timestamps: true }
);

const placementApplicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    drive: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlacementDrive',
      required: true,
    },
    cgpa: { type: Number, required: true, min: 0, max: 10 },
    activeBacklogs: { type: Number, default: 0, min: 0 },
    isEligible: { type: Boolean, default: true },
    eligibilityNotes: { type: String, default: '' },
    stage: {
      type: String,
      enum: ['Applied', 'Aptitude', 'Technical Interview', 'HR Interview', 'Offered', 'Rejected'],
      default: 'Applied',
    },
    interviewDate: { type: Date, default: null },
    interviewMode: { type: String, default: 'Online Video / Campus', trim: true },
    offerPackageLpa: { type: Number, default: 0, min: 0 },
    offerNotes: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

placementApplicationSchema.index({ student: 1, drive: 1 }, { unique: true });

const PlacementDrive =
  mongoose.models.PlacementDrive || mongoose.model('PlacementDrive', placementDriveSchema);
const PlacementApplication =
  mongoose.models.PlacementApplication ||
  mongoose.model('PlacementApplication', placementApplicationSchema);

module.exports = { PlacementDrive, PlacementApplication };
