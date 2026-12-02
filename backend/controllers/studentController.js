const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { Student, peekNextStudentId } = require('../models/Student');
const { removeUploadedFileIfPresent } = require('../middleware/validateStudent');
const { uploadsDir } = require('../middleware/upload');

function deletePhotoFile(photoUrl) {
  if (!photoUrl || !photoUrl.startsWith('/uploads/')) return;
  const filename = path.basename(photoUrl);
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

function buildStudentData(body, existingPhoto = '') {
  const payload = {
    fullName: String(body.fullName).trim(),
    dateOfBirth: new Date(body.dateOfBirth),
    gender: String(body.gender).trim(),
    email: String(body.email).trim().toLowerCase(),
    mobileNumber: body.mobileNumber ? String(body.mobileNumber).trim() : '',
    department: String(body.department).trim(),
    course: String(body.course).trim(),
    yearOfStudy: String(body.yearOfStudy).trim(),
    academicSemester: String(body.academicSemester).trim(),
    registerNumber: String(body.registerNumber).trim().toUpperCase(),
    address: String(body.address).trim(),
    city: String(body.city).trim(),
    state: String(body.state).trim(),
    pincode: String(body.pincode).trim(),
    parentName: String(body.parentName).trim(),
    parentContactNumber: body.parentContactNumber ? String(body.parentContactNumber).trim() : '',
    admissionDate: new Date(body.admissionDate),
    status: body.status ? String(body.status).trim() : 'Active',
    profilePhoto: existingPhoto,
  };
  return payload;
}

async function findDuplicateFields({ email, registerNumber }, excludeId = null) {
  const errors = {};
  const baseExclude = excludeId ? { _id: { $ne: excludeId } } : {};

  const existingEmail = await Student.findOne({
    ...baseExclude,
    email: String(email).trim().toLowerCase(),
  }).lean();
  if (existingEmail) {
    errors.email = 'This email address is already registered';
  }

  const existingReg = await Student.findOne({
    ...baseExclude,
    registerNumber: String(registerNumber).trim().toUpperCase(),
  }).lean();
  if (existingReg) {
    errors.registerNumber = 'This register number is already assigned to another student';
  }

  return errors;
}

function buildFilterQuery(queryParams) {
  const filter = {};
  const { search, department, course, yearOfStudy, gender, status } = queryParams;

  if (department && department !== 'All') {
    filter.department = department;
  }
  if (course && course !== 'All') {
    filter.course = course;
  }
  if (yearOfStudy && yearOfStudy !== 'All') {
    filter.yearOfStudy = yearOfStudy;
  }
  if (gender && gender !== 'All') {
    filter.gender = gender;
  }
  if (status && status !== 'All') {
    filter.status = status;
  }

  if (search && String(search).trim() !== '') {
    const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { fullName: regex },
      { studentId: regex },
      { registerNumber: regex },
      { email: regex },
      { department: regex },
      { mobileNumber: regex },
    ];
  }

  return filter;
}

function resolveStudentLookup(idParam) {
  if (mongoose.Types.ObjectId.isValid(idParam)) {
    return { $or: [{ _id: idParam }, { studentId: idParam.toUpperCase() }] };
  }
  return { studentId: String(idParam).toUpperCase() };
}

exports.getNextStudentId = async (_req, res, next) => {
  try {
    const nextStudentId = await peekNextStudentId();
    res.json({ success: true, data: { nextStudentId } });
  } catch (err) {
    next(err);
  }
};

exports.createStudent = async (req, res, next) => {
  try {
    const duplicates = await findDuplicateFields(req.body);
    if (Object.keys(duplicates).length > 0) {
      removeUploadedFileIfPresent(req);
      return res.status(409).json({
        success: false,
        message: 'A student with the provided email or register number already exists.',
        errors: duplicates,
      });
    }

    const photoPath = req.file ? `/uploads/${req.file.filename}` : '';
    const studentData = buildStudentData(req.body, photoPath);

    const student = new Student(studentData);
    await student.save();

    res.status(201).json({
      success: true,
      message: `Student ${student.fullName} (${student.studentId}) registered successfully.`,
      data: student,
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudents = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const sortByAllowed = ['fullName', 'createdAt', 'admissionDate', 'studentId', 'registerNumber', 'department'];
    const sortBy = sortByAllowed.includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    const filter = buildFilterQuery(req.query);
    const total = await Student.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const students = await Student.find(filter)
      .sort({ [sortBy]: sortOrder, _id: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit)
      .lean();

    res.json({
      success: true,
      data: students,
      pagination: {
        total,
        page: safePage,
        limit,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.searchStudents = async (req, res, next) => {
  try {
    const queryText = String(req.query.q || req.query.search || '').trim();
    const filter = buildFilterQuery({ ...req.query, search: queryText });
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const students = await Student.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.json({
      success: true,
      count: students.length,
      data: students,
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudentStats = async (_req, res, next) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      totalStudents,
      activeStudents,
      inactiveStudents,
      recentlyRegistered30d,
      recentlyRegistered7d,
      genderAgg,
      departmentAgg,
      courseAgg,
      yearAgg,
      recentStudents,
      activityTimeline,
      allDates,
    ] = await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ status: 'Active' }),
      Student.countDocuments({ status: 'Inactive' }),
      Student.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Student.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      Student.aggregate([{ $group: { _id: '$gender', count: { $sum: 1 } } }]),
      Student.aggregate([
        {
          $group: {
            _id: '$department',
            count: { $sum: 1 },
            active: {
              $sum: { $cond: [{ $eq: ['$status', 'Active'] }, 1, 0] },
            },
          },
        },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Student.aggregate([
        { $group: { _id: '$course', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Student.aggregate([
        { $group: { _id: '$yearOfStudy', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Student.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .select('studentId fullName email department course yearOfStudy profilePhoto status createdAt admissionDate registerNumber')
        .lean(),
      Student.find()
        .sort({ updatedAt: -1 })
        .limit(8)
        .select('studentId fullName department status createdAt updatedAt profilePhoto')
        .lean(),
      Student.find().select('createdAt admissionDate').lean(),
    ]);

    const genderStats = { Male: 0, Female: 0, Other: 0 };
    genderAgg.forEach((item) => {
      if (item._id && Object.prototype.hasOwnProperty.call(genderStats, item._id)) {
        genderStats[item._id] = item.count;
      }
    });

    // Build 6-month registration trend including empty months for clean charting
    const monthBuckets = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      monthBuckets.push({ key, label, registrations: 0, admissions: 0 });
    }

    const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));
    allDates.forEach((doc) => {
      if (doc.createdAt) {
        const d = new Date(doc.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (bucketMap.has(key)) bucketMap.get(key).registrations += 1;
      }
      if (doc.admissionDate) {
        const d = new Date(doc.admissionDate);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (bucketMap.has(key)) bucketMap.get(key).admissions += 1;
      }
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalStudents,
          activeStudents,
          inactiveStudents,
          recentlyRegisteredCount: recentlyRegistered30d,
          recentlyRegistered7d,
        },
        genderStats,
        departmentStats: departmentAgg.map((d) => ({
          department: d._id,
          count: d.count,
          active: d.active,
        })),
        courseStats: courseAgg.map((c) => ({ course: c._id, count: c.count })),
        yearStats: yearAgg.map((y) => ({ yearOfStudy: y._id, count: y.count })),
        registrationTrend: monthBuckets,
        recentStudents,
        activityTimeline: activityTimeline.map((item) => ({
          _id: item._id,
          studentId: item.studentId,
          fullName: item.fullName,
          department: item.department,
          status: item.status,
          profilePhoto: item.profilePhoto,
          action:
            Math.abs(new Date(item.updatedAt) - new Date(item.createdAt)) < 3000
              ? 'Registered'
              : 'Updated',
          timestamp: item.updatedAt || item.createdAt,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findOne(resolveStudentLookup(req.params.id)).lean();
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student record not found.',
      });
    }
    res.json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
};

exports.updateStudent = async (req, res, next) => {
  try {
    const existing = await Student.findOne(resolveStudentLookup(req.params.id));
    if (!existing) {
      removeUploadedFileIfPresent(req);
      return res.status(404).json({
        success: false,
        message: 'Student record not found.',
      });
    }

    const duplicates = await findDuplicateFields(req.body, existing._id);
    if (Object.keys(duplicates).length > 0) {
      removeUploadedFileIfPresent(req);
      return res.status(409).json({
        success: false,
        message: 'Another student already uses this email or register number.',
        errors: duplicates,
      });
    }

    let nextPhoto = existing.profilePhoto;
    if (req.file) {
      if (existing.profilePhoto) {
        deletePhotoFile(existing.profilePhoto);
      }
      nextPhoto = `/uploads/${req.file.filename}`;
    } else if (req.body.removePhoto === 'true') {
      if (existing.profilePhoto) {
        deletePhotoFile(existing.profilePhoto);
      }
      nextPhoto = '';
    }

    const updatedData = buildStudentData(req.body, nextPhoto);
    Object.assign(existing, updatedData);
    await existing.save();

    res.json({
      success: true,
      message: `Student ${existing.fullName} updated successfully.`,
      data: existing,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateStudentStatus = async (req, res, next) => {
  try {
    const student = await Student.findOne(resolveStudentLookup(req.params.id));
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student record not found.',
      });
    }

    const requestedStatus = req.body.status;
    if (requestedStatus && !['Active', 'Inactive'].includes(requestedStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Active or Inactive.',
      });
    }

    student.status = requestedStatus || (student.status === 'Active' ? 'Inactive' : 'Active');
    await student.save();

    res.json({
      success: true,
      message: `${student.fullName} is now ${student.status}.`,
      data: student,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findOneAndDelete(resolveStudentLookup(req.params.id));
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student record not found.',
      });
    }

    if (student.profilePhoto) {
      deletePhotoFile(student.profilePhoto);
    }

    res.json({
      success: true,
      message: `Student ${student.fullName} (${student.studentId}) deleted permanently.`,
      data: { _id: student._id, studentId: student.studentId },
    });
  } catch (err) {
    next(err);
  }
};
