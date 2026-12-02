const fs = require('fs');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s-]{10,16}$/;
const PINCODE_REGEX = /^[0-9]{5,6}$/;
const REGISTER_REGEX = /^[A-Za-z0-9\-_]{4,25}$/;

const ALLOWED_GENDERS = ['Male', 'Female', 'Other'];
const ALLOWED_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const ALLOWED_SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];
const ALLOWED_STATUSES = ['Active', 'Inactive'];

function removeUploadedFileIfPresent(req) {
  if (req.file && req.file.path && fs.existsSync(req.file.path)) {
    fs.unlink(req.file.path, () => {});
  }
}

function normalizePhoneDigits(phone = '') {
  return String(phone).replace(/[^0-9]/g, '');
}

function calculateAge(dob) {
  const birthDate = new Date(dob);
  if (Number.isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age;
}

const validateStudentPayload = (req, res, next) => {
  const body = req.body || {};
  const errors = {};

  const requiredFields = [
    ['fullName', 'Full name is required'],
    ['dateOfBirth', 'Date of birth is required'],
    ['gender', 'Gender is required'],
    ['email', 'Email address is required'],
    ['department', 'Department is required'],
    ['course', 'Course is required'],
    ['yearOfStudy', 'Year of study is required'],
    ['academicSemester', 'Academic semester is required'],
    ['registerNumber', 'Register number is required'],
    ['address', 'Address is required'],
    ['city', 'City is required'],
    ['state', 'State is required'],
    ['pincode', 'Pincode is required'],
    ['parentName', 'Parent/Guardian name is required'],
    ['admissionDate', 'Admission date is required'],
  ];

  for (const [field, message] of requiredFields) {
    const val = body[field];
    if (val === undefined || val === null || String(val).trim() === '') {
      errors[field] = message;
    }
  }

  if (!errors.fullName && String(body.fullName).trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters long';
  }

  if (!errors.email && !EMAIL_REGEX.test(String(body.email).trim())) {
    errors.email = 'Please provide a valid email address';
  }

  if (body.mobileNumber && String(body.mobileNumber).trim() !== '') {
    const digits = normalizePhoneDigits(body.mobileNumber);
    if (!PHONE_REGEX.test(String(body.mobileNumber).trim()) || digits.length < 10 || digits.length > 15) {
      errors.mobileNumber = 'Mobile number must contain 10 to 15 valid digits';
    }
  }

  if (body.parentContactNumber && String(body.parentContactNumber).trim() !== '') {
    const digits = normalizePhoneDigits(body.parentContactNumber);
    if (!PHONE_REGEX.test(String(body.parentContactNumber).trim()) || digits.length < 10 || digits.length > 15) {
      errors.parentContactNumber = 'Parent contact number must contain 10 to 15 valid digits';
    }
  }

  if (!errors.dateOfBirth) {
    const dob = new Date(body.dateOfBirth);
    const today = new Date();
    if (Number.isNaN(dob.getTime())) {
      errors.dateOfBirth = 'Invalid date of birth';
    } else if (dob > today) {
      errors.dateOfBirth = 'Date of birth cannot be in the future';
    } else {
      const age = calculateAge(dob);
      if (age < 15 || age > 100) {
        errors.dateOfBirth = 'Student age must be between 15 and 100 years';
      }
    }
  }

  if (!errors.admissionDate) {
    const admDate = new Date(body.admissionDate);
    if (Number.isNaN(admDate.getTime())) {
      errors.admissionDate = 'Invalid admission date';
    } else {
      const oneYearAhead = new Date();
      oneYearAhead.setFullYear(oneYearAhead.getFullYear() + 1);
      if (admDate > oneYearAhead) {
        errors.admissionDate = 'Admission date cannot be more than 1 year in the future';
      }
      if (!errors.dateOfBirth) {
        const dob = new Date(body.dateOfBirth);
        if (admDate <= dob) {
          errors.admissionDate = 'Admission date must be after the date of birth';
        }
      }
    }
  }

  if (!errors.gender && !ALLOWED_GENDERS.includes(String(body.gender).trim())) {
    errors.gender = 'Gender must be Male, Female, or Other';
  }

  if (!errors.yearOfStudy && !ALLOWED_YEARS.includes(String(body.yearOfStudy).trim())) {
    errors.yearOfStudy = 'Please select a valid year of study';
  }

  if (!errors.academicSemester && !ALLOWED_SEMESTERS.includes(String(body.academicSemester).trim())) {
    errors.academicSemester = 'Please select a valid academic semester';
  }

  if (!errors.registerNumber && !REGISTER_REGEX.test(String(body.registerNumber).trim())) {
    errors.registerNumber = 'Register number must be 4-25 alphanumeric characters (hyphens/underscores allowed)';
  }

  if (!errors.pincode && !PINCODE_REGEX.test(String(body.pincode).trim())) {
    errors.pincode = 'Pincode must be a valid 5 or 6 digit number';
  }

  if (body.status && !ALLOWED_STATUSES.includes(String(body.status).trim())) {
    errors.status = 'Status must be Active or Inactive';
  }

  if (Object.keys(errors).length > 0) {
    removeUploadedFileIfPresent(req);
    return res.status(400).json({
      success: false,
      message: 'Validation failed. Please check the highlighted fields.',
      errors,
    });
  }

  next();
};

module.exports = { validateStudentPayload, removeUploadedFileIfPresent };
