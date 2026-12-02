const mongoose = require('mongoose');

const studentDocumentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    documentType: {
      type: String,
      enum: [
        'Government ID Proof',
        'College ID Card',
        'Academic Transcript / Marksheet',
        'Transfer / Migration Certificate',
        'Skill / Event Certificate',
        'Internship Offer Letter',
      ],
      required: true,
    },
    documentTitle: {
      type: String,
      required: true,
      trim: true,
    },
    documentNumber: {
      type: String,
      default: '',
      trim: true,
    },
    fileUrl: {
      type: String,
      required: true,
      trim: true,
    },
    originalFileName: {
      type: String,
      default: '',
      trim: true,
    },
    mimeType: {
      type: String,
      default: '',
    },
    verificationStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Rejected'],
      default: 'Pending',
    },
    adminRemarks: {
      type: String,
      default: '',
      trim: true,
    },
    reviewedBy: {
      type: String,
      default: '',
      trim: true,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

studentDocumentSchema.index({ student: 1, verificationStatus: 1, createdAt: -1 });

module.exports =
  mongoose.models.StudentDocument ||
  mongoose.model('StudentDocument', studentDocumentSchema);
