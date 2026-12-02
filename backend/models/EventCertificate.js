const mongoose = require('mongoose');
const { Counter } = require('./Student');

const eventCertificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      unique: true,
      trim: true,
      uppercase: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    eventName: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
    },
    eventCategory: {
      type: String,
      enum: [
        'Hackathon',
        'Technical Symposium',
        'Workshop',
        'Research Conference',
        'Cultural & Leadership',
      ],
      default: 'Workshop',
    },
    role: {
      type: String,
      enum: ['Winner', 'Runner-Up', 'Participant', 'Speaker', 'Coordinator'],
      default: 'Participant',
    },
    eventDate: {
      type: Date,
      required: true,
    },
    organizer: {
      type: String,
      default: 'CourseFlow Campus Council',
      trim: true,
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

eventCertificateSchema.pre('save', async function preSave(next) {
  if (!this.certificateId) {
    const year = new Date().getFullYear();
    const key = `certificateId_${year}`;
    const counter = await Counter.findByIdAndUpdate(
      key,
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    this.certificateId = `CERT-${year}-${String(counter.seq).padStart(4, '0')}`;
  }
  next();
});

module.exports =
  mongoose.models.EventCertificate ||
  mongoose.model('EventCertificate', eventCertificateSchema);
