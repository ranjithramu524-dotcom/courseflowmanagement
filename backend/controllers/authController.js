const User = require('../models/User');
const { Student } = require('../models/Student');
const { hashPassword, verifyPassword, signToken, verifyToken } = require('../utils/authToken');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PINCODE_REGEX = /^[0-9]{5,6}$/;
const REGISTER_REGEX = /^[A-Za-z0-9\-_]{4,25}$/;

function calculateAge(dob) {
  const birthDate = new Date(dob);
  if (Number.isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age;
}

exports.registerAccount = async (req, res, next) => {
  try {
    const body = req.body || {};
    const errors = {};

    const requiredFields = [
      ['fullName', 'Full name is required'],
      ['email', 'Email address is required'],
      ['password', 'Password is required'],
      ['dateOfBirth', 'Date of birth is required'],
      ['gender', 'Gender is required'],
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
      if (!body[field] || String(body[field]).trim() === '') {
        errors[field] = message;
      }
    }

    if (!errors.fullName && String(body.fullName).trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters';
    }
    if (!errors.email && !EMAIL_REGEX.test(String(body.email).trim())) {
      errors.email = 'Please enter a valid email address';
    }
    if (!errors.password && String(body.password).length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    if (!errors.registerNumber && !REGISTER_REGEX.test(String(body.registerNumber).trim())) {
      errors.registerNumber = 'Register number must be 4–25 alphanumeric characters';
    }
    if (!errors.pincode && !PINCODE_REGEX.test(String(body.pincode).trim())) {
      errors.pincode = 'Pincode must be 5 or 6 digits';
    }
    if (!errors.dateOfBirth) {
      const dob = new Date(body.dateOfBirth);
      if (Number.isNaN(dob.getTime()) || dob > new Date()) {
        errors.dateOfBirth = 'Enter a valid past date of birth';
      } else {
        const age = calculateAge(dob);
        if (age < 15 || age > 100) {
          errors.dateOfBirth = 'Student age must be between 15 and 100 years';
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Please review the highlighted registration fields.',
        errors,
      });
    }

    const normalizedEmail = String(body.email).trim().toLowerCase();
    const normalizedReg = String(body.registerNumber).trim().toUpperCase();

    const [existingUser, existingStudentEmail, existingStudentReg] = await Promise.all([
      User.findOne({ email: normalizedEmail }).lean(),
      Student.findOne({ email: normalizedEmail }).lean(),
      Student.findOne({ registerNumber: normalizedReg }).lean(),
    ]);

    const dupErrors = {};
    if (existingUser || existingStudentEmail) {
      dupErrors.email = 'An account or student with this email already exists';
    }
    if (existingStudentReg) {
      dupErrors.registerNumber = 'This register number is already assigned';
    }

    if (Object.keys(dupErrors).length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email or register number is already registered.',
        errors: dupErrors,
      });
    }

    // Create Student record without mobile number
    const student = await Student.create({
      fullName: String(body.fullName).trim(),
      dateOfBirth: new Date(body.dateOfBirth),
      gender: String(body.gender).trim(),
      email: normalizedEmail,
      mobileNumber: '',
      department: String(body.department).trim(),
      course: String(body.course).trim(),
      yearOfStudy: String(body.yearOfStudy).trim(),
      academicSemester: String(body.academicSemester).trim(),
      registerNumber: normalizedReg,
      address: String(body.address).trim(),
      city: String(body.city).trim(),
      state: String(body.state).trim(),
      pincode: String(body.pincode).trim(),
      parentName: String(body.parentName).trim(),
      parentContactNumber: '',
      admissionDate: new Date(body.admissionDate),
      status: 'Active',
    });

    const user = await User.create({
      fullName: student.fullName,
      email: normalizedEmail,
      passwordHash: hashPassword(body.password),
      role: 'Student',
      student: student._id,
    });

    const token = signToken({
      sub: String(user._id),
      email: user.email,
      role: user.role,
      studentId: String(student._id),
    });

    res.status(201).json({
      success: true,
      message: `Account created and student ${student.fullName} (${student.studentId}) registered.`,
      data: {
        token,
        user: {
          _id: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          student,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body || {};
    if (!String(email).trim() || !String(password)) {
      return res.status(400).json({
        success: false,
        message: 'Email address and password are required.',
      });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() })
      .populate('student')
      .lean();

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.',
      });
    }

    const token = signToken({
      sub: String(user._id),
      email: user.email,
      role: user.role,
      studentId: user.student ? String(user.student._id) : null,
    });

    res.json({
      success: true,
      message: `Welcome back, ${user.fullName}!`,
      data: {
        token,
        user: {
          _id: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          student: user.student || null,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({
        success: false,
        message: 'Session expired or invalid token.',
      });
    }

    const user = await User.findById(decoded.sub).populate('student').lean();
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account not found.',
      });
    }

    res.json({
      success: true,
      data: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        student: user.student || null,
      },
    });
  } catch (err) {
    next(err);
  }
};
