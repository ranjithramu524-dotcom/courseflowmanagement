const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

const studentSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      unique: true,
      trim: true,
      uppercase: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    profilePhoto: {
      type: String,
      default: '',
      trim: true,
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    gender: {
      type: String,
      required: [true, 'Gender is required'],
      enum: {
        values: ['Male', 'Female', 'Other'],
        message: 'Gender must be Male, Female, or Other',
      },
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    mobileNumber: {
      type: String,
      default: '',
      trim: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    course: {
      type: String,
      required: [true, 'Course is required'],
      trim: true,
    },
    yearOfStudy: {
      type: String,
      required: [true, 'Year of study is required'],
      enum: {
        values: ['1st Year', '2nd Year', '3rd Year', '4th Year'],
        message: 'Invalid year of study',
      },
    },
    academicSemester: {
      type: String,
      required: [true, 'Academic semester is required'],
      enum: {
        values: [
          'Semester 1',
          'Semester 2',
          'Semester 3',
          'Semester 4',
          'Semester 5',
          'Semester 6',
          'Semester 7',
          'Semester 8',
        ],
        message: 'Invalid academic semester',
      },
    },
    registerNumber: {
      type: String,
      required: [true, 'Register number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
      maxlength: [250, 'Address cannot exceed 250 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true,
    },
    parentName: {
      type: String,
      required: [true, 'Parent/Guardian name is required'],
      trim: true,
    },
    parentContactNumber: {
      type: String,
      default: '',
      trim: true,
    },
    admissionDate: {
      type: Date,
      required: [true, 'Admission date is required'],
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  {
    timestamps: true,
  }
);

studentSchema.index({
  fullName: 'text',
  studentId: 'text',
  registerNumber: 'text',
  email: 'text',
  department: 'text',
});
studentSchema.index({ department: 1, yearOfStudy: 1, gender: 1, status: 1 });
studentSchema.index({ createdAt: -1 });

function formatStudentId(year, sequenceNumber) {
  return `STU-${year}-${String(sequenceNumber).padStart(4, '0')}`;
}

async function generateNextStudentId() {
  const currentYear = new Date().getFullYear();
  const counterKey = `studentId_${currentYear}`;
  const counter = await Counter.findByIdAndUpdate(
    counterKey,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return formatStudentId(currentYear, counter.seq);
}

async function peekNextStudentId() {
  const currentYear = new Date().getFullYear();
  const counterKey = `studentId_${currentYear}`;
  const counter = await Counter.findById(counterKey).lean();
  const nextSeq = counter ? counter.seq + 1 : 1;
  return formatStudentId(currentYear, nextSeq);
}

studentSchema.pre('save', async function preSave(next) {
  if (!this.studentId) {
    let candidate = await generateNextStudentId();
    // Ensure uniqueness even if custom IDs were seeded/imported
    while (await mongoose.models.Student.exists({ studentId: candidate })) {
      candidate = await generateNextStudentId();
    }
    this.studentId = candidate;
  }
  next();
});

const Student = mongoose.models.Student || mongoose.model('Student', studentSchema);

module.exports = { Student, Counter, generateNextStudentId, peekNextStudentId };
