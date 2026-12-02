const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { Student } = require('../models/Student');
const Resume = require('../models/Resume');
const EventCertificate = require('../models/EventCertificate');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const Portfolio = require('../models/Portfolio');
const { PlacementDrive, PlacementApplication } = require('../models/Placement');
const StudentDocument = require('../models/StudentDocument');
const SmartReminder = require('../models/SmartReminder');
const { docsDir } = require('../middleware/upload');

const DEFAULT_DRIVES = [
  {
    companyName: 'Atlassian',
    roleTitle: 'Associate Software Engineer (Full-Stack)',
    packageLpa: 24.5,
    location: 'Bengaluru, India',
    driveDate: new Date(Date.now() + 12 * 86400000),
    minCgpa: 7.5,
    maxBacklogs: 0,
    eligibleDepartments: ['Computer Science', 'Information Technology', 'Data Science & AI'],
    eligibleYears: ['3rd Year', '4th Year'],
    description: 'Build cloud collaboration tools using React, TypeScript, Node.js, and distributed microservices.',
    status: 'Upcoming',
  },
  {
    companyName: 'NVIDIA',
    roleTitle: 'Systems & Embedded AI Engineer',
    packageLpa: 28.0,
    location: 'Pune / Hyderabad',
    driveDate: new Date(Date.now() + 18 * 86400000),
    minCgpa: 8.0,
    maxBacklogs: 0,
    eligibleDepartments: ['Computer Science', 'Electronics & Communication', 'Data Science & AI'],
    eligibleYears: ['4th Year'],
    description: 'Optimize CUDA kernels, edge inference pipelines, and embedded robotics SDKs.',
    status: 'Upcoming',
  },
  {
    companyName: 'Razorpay',
    roleTitle: 'Backend & Payments SDE',
    packageLpa: 18.0,
    location: 'Bengaluru / Remote',
    driveDate: new Date(Date.now() + 7 * 86400000),
    minCgpa: 7.0,
    maxBacklogs: 1,
    eligibleDepartments: ['Computer Science', 'Information Technology', 'Business Administration'],
    eligibleYears: ['3rd Year', '4th Year'],
    description: 'Scale high-throughput fintech APIs, ledger databases, and real-time fraud pipelines.',
    status: 'Ongoing',
  },
  {
    companyName: 'Zoho Corp',
    roleTitle: 'Member Technical Staff',
    packageLpa: 11.5,
    location: 'Chennai, India',
    driveDate: new Date(Date.now() + 25 * 86400000),
    minCgpa: 6.5,
    maxBacklogs: 1,
    eligibleDepartments: [],
    eligibleYears: ['3rd Year', '4th Year'],
    description: 'Open to all engineering & technology branches with strong problem-solving fundamentals.',
    status: 'Upcoming',
  },
];

async function resolveStudent(idOrCode) {
  if (!idOrCode) return null;
  if (mongoose.Types.ObjectId.isValid(idOrCode)) {
    const byId = await Student.findById(idOrCode).lean();
    if (byId) return byId;
  }
  return Student.findOne({ studentId: String(idOrCode).toUpperCase() }).lean();
}

async function seedDefaultDrivesIfEmpty() {
  const count = await PlacementDrive.countDocuments();
  if (count === 0) {
    await PlacementDrive.insertMany(DEFAULT_DRIVES);
  }
}

function evaluateEligibility(student, drive, cgpa, activeBacklogs) {
  const reasons = [];
  if (student.status !== 'Active') {
    reasons.push('Student status must be Active');
  }
  if (Number(cgpa) < drive.minCgpa) {
    reasons.push(`Minimum CGPA required is ${drive.minCgpa} (yours: ${cgpa})`);
  }
  if (Number(activeBacklogs) > drive.maxBacklogs) {
    reasons.push(`Maximum backlogs allowed is ${drive.maxBacklogs} (yours: ${activeBacklogs})`);
  }
  if (
    Array.isArray(drive.eligibleDepartments) &&
    drive.eligibleDepartments.length > 0 &&
    !drive.eligibleDepartments.includes(student.department)
  ) {
    reasons.push(`Open to ${drive.eligibleDepartments.join(', ')}`);
  }
  if (
    Array.isArray(drive.eligibleYears) &&
    drive.eligibleYears.length > 0 &&
    !drive.eligibleYears.includes(student.yearOfStudy)
  ) {
    reasons.push(`Open to ${drive.eligibleYears.join(', ')}`);
  }
  return {
    isEligible: reasons.length === 0,
    eligibilityNotes: reasons.length === 0 ? 'Meets all company recruitment criteria' : reasons.join(' • '),
  };
}

// ---------------- 1. STUDENT DIGITAL PORTFOLIO ----------------
exports.getPortfolio = async (req, res, next) => {
  try {
    const param = String(req.params.idOrSlug || '').trim();
    let portfolio = await Portfolio.findOne({ slug: param.toLowerCase() }).lean();
    let student = null;

    if (portfolio) {
      student = await Student.findById(portfolio.student).lean();
    } else {
      student = await resolveStudent(param);
      if (student) {
        portfolio = await Portfolio.findOne({ student: student._id }).lean();
      }
    }

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student portfolio not found.' });
    }

    const [resume, eventCertificates, assessments] = await Promise.all([
      Resume.findOne({ student: student._id }).lean(),
      EventCertificate.find({ student: student._id }).sort({ eventDate: -1 }).lean(),
      AssessmentAttempt.find({ student: student._id }).sort({ percentage: -1 }).lean(),
    ]);

    const defaultSlug = student.studentId.toLowerCase();
    const resolvedPortfolio = portfolio || {
      student: student._id,
      slug: defaultSlug,
      tagline: resume?.headline || `${student.course} • ${student.department}`,
      about:
        resume?.summary ||
        `${student.yearOfStudy} ${student.course} student at CourseFlow specializing in ${student.department}.`,
      skills: resume?.skills || ['JavaScript', 'React.js', 'Node.js'],
      projects: (resume?.projects || []).map((p) => ({
        title: p.title,
        techStack: p.techStack,
        description: p.description,
        liveUrl: p.link || '',
        repoUrl: '',
      })),
      certificates: eventCertificates.map((c) => ({
        title: `${c.eventName} (${c.role})`,
        issuer: c.organizer,
        year: new Date(c.eventDate).getFullYear().toString(),
        credentialUrl: '',
      })),
      achievements: resume?.achievements || [],
      isPublic: true,
      socialLinks: {
        github: resume?.links?.github || '',
        linkedin: resume?.links?.linkedin || '',
        website: resume?.links?.portfolio || '',
      },
    };

    res.json({
      success: true,
      data: {
        student,
        portfolio: resolvedPortfolio,
        verifiedAssessments: assessments,
        issuedCertificates: eventCertificates,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.upsertPortfolio = async (req, res, next) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const {
      slug,
      tagline = '',
      about = '',
      skills = [],
      projects = [],
      certificates = [],
      achievements = [],
      isPublic = true,
      socialLinks = {},
    } = req.body;

    const normalizedSlug = (slug || student.studentId)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-');

    const conflict = await Portfolio.findOne({
      slug: normalizedSlug,
      student: { $ne: student._id },
    }).lean();
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `Portfolio slug "${normalizedSlug}" is already claimed by another student.`,
      });
    }

    const cleanStrings = (arr) =>
      Array.isArray(arr) ? arr.map((s) => String(s).trim()).filter(Boolean) : [];

    const cleanProjects = Array.isArray(projects)
      ? projects
          .filter((p) => p && String(p.title || '').trim())
          .map((p) => ({
            title: String(p.title).trim(),
            techStack: String(p.techStack || '').trim(),
            description: String(p.description || '').trim(),
            liveUrl: String(p.liveUrl || '').trim(),
            repoUrl: String(p.repoUrl || '').trim(),
          }))
      : [];

    const cleanCertificates = Array.isArray(certificates)
      ? certificates
          .filter((c) => c && String(c.title || '').trim())
          .map((c) => ({
            title: String(c.title).trim(),
            issuer: String(c.issuer || '').trim(),
            year: String(c.year || '').trim(),
            credentialUrl: String(c.credentialUrl || '').trim(),
          }))
      : [];

    const saved = await Portfolio.findOneAndUpdate(
      { student: student._id },
      {
        student: student._id,
        slug: normalizedSlug,
        tagline: String(tagline).trim(),
        about: String(about).trim(),
        skills: cleanStrings(skills),
        projects: cleanProjects,
        certificates: cleanCertificates,
        achievements: cleanStrings(achievements),
        isPublic: Boolean(isPublic),
        socialLinks: {
          github: String(socialLinks.github || '').trim(),
          linkedin: String(socialLinks.linkedin || '').trim(),
          website: String(socialLinks.website || '').trim(),
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({
      success: true,
      message: `Digital portfolio published at /portfolio/${saved.slug}`,
      data: saved,
    });
  } catch (err) {
    next(err);
  }
};

// ---------------- 2. PLACEMENT TRACKING SYSTEM ----------------
exports.getPlacementsOverview = async (req, res, next) => {
  try {
    await seedDefaultDrivesIfEmpty();

    const { studentId, cgpa = 8.0, backlogs = 0 } = req.query;
    const [drives, applications] = await Promise.all([
      PlacementDrive.find().sort({ driveDate: 1 }).lean(),
      PlacementApplication.find()
        .populate('student', 'fullName studentId department yearOfStudy email')
        .populate('drive', 'companyName roleTitle packageLpa driveDate')
        .sort({ updatedAt: -1 })
        .lean(),
    ]);

    let student = null;
    if (studentId) {
      student = await resolveStudent(studentId);
    }

    const enrichedDrives = drives.map((drive) => {
      if (!student) return drive;
      const check = evaluateEligibility(student, drive, cgpa, backlogs);
      const existingApp = applications.find(
        (a) =>
          String(a.student?._id) === String(student._id) &&
          String(a.drive?._id) === String(drive._id)
      );
      return {
        ...drive,
        eligibility: check,
        studentApplication: existingApp || null,
      };
    });

    const offers = applications.filter((a) => a.stage === 'Offered');
    const packages = offers.map((o) => o.offerPackageLpa || o.drive?.packageLpa || 0);
    const highestPackage = packages.length ? Math.max(...packages) : 0;
    const averagePackage = packages.length
      ? Number((packages.reduce((sum, v) => sum + v, 0) / packages.length).toFixed(1))
      : 0;
    const scheduledInterviews = applications.filter((a) => a.interviewDate).length;

    res.json({
      success: true,
      data: {
        drives: enrichedDrives,
        applications,
        stats: {
          totalDrives: drives.length,
          totalApplications: applications.length,
          offersCount: offers.length,
          scheduledInterviews,
          highestPackageLpa: highestPackage,
          averagePackageLpa: averagePackage,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.createPlacementDrive = async (req, res, next) => {
  try {
    const {
      companyName,
      roleTitle,
      packageLpa,
      location,
      driveDate,
      minCgpa = 6.5,
      maxBacklogs = 0,
      eligibleDepartments = [],
      eligibleYears = ['3rd Year', '4th Year'],
      description = '',
      status = 'Upcoming',
    } = req.body;

    if (!companyName || !roleTitle || packageLpa === undefined || !driveDate) {
      return res.status(400).json({
        success: false,
        message: 'Company name, role title, package (LPA), and drive date are required.',
      });
    }

    const drive = await PlacementDrive.create({
      companyName: String(companyName).trim(),
      roleTitle: String(roleTitle).trim(),
      packageLpa: Number(packageLpa),
      location: String(location || 'Bengaluru / Hybrid').trim(),
      driveDate: new Date(driveDate),
      minCgpa: Number(minCgpa),
      maxBacklogs: Number(maxBacklogs),
      eligibleDepartments: Array.isArray(eligibleDepartments) ? eligibleDepartments : [],
      eligibleYears: Array.isArray(eligibleYears) ? eligibleYears : ['3rd Year', '4th Year'],
      description: String(description).trim(),
      status,
    });

    res.status(201).json({
      success: true,
      message: `${drive.companyName} recruitment drive created.`,
      data: drive,
    });
  } catch (err) {
    next(err);
  }
};

exports.applyToDrive = async (req, res, next) => {
  try {
    const { studentId, driveId, cgpa, activeBacklogs = 0 } = req.body;
    const student = await resolveStudent(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Please select a valid student.' });
    }
    const drive = await PlacementDrive.findById(driveId);
    if (!drive) {
      return res.status(404).json({ success: false, message: 'Placement drive not found.' });
    }

    const check = evaluateEligibility(student, drive, cgpa, activeBacklogs);
    if (!check.isEligible) {
      return res.status(400).json({
        success: false,
        message: `Not eligible for ${drive.companyName}: ${check.eligibilityNotes}`,
      });
    }

    const existing = await PlacementApplication.findOne({
      student: student._id,
      drive: drive._id,
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `${student.fullName} has already applied to ${drive.companyName}.`,
      });
    }

    const application = await PlacementApplication.create({
      student: student._id,
      drive: drive._id,
      cgpa: Number(cgpa),
      activeBacklogs: Number(activeBacklogs),
      isEligible: true,
      eligibilityNotes: check.eligibilityNotes,
      stage: 'Applied',
    });

    const populated = await PlacementApplication.findById(application._id)
      .populate('student', 'fullName studentId department yearOfStudy email')
      .populate('drive', 'companyName roleTitle packageLpa driveDate')
      .lean();

    res.status(201).json({
      success: true,
      message: `${student.fullName} applied to ${drive.companyName} (${drive.roleTitle}).`,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
};

exports.updatePlacementApplication = async (req, res, next) => {
  try {
    const { stage, interviewDate, interviewMode, offerPackageLpa, offerNotes } = req.body;
    const app = await PlacementApplication.findById(req.params.id).populate('drive');
    if (!app) {
      return res.status(404).json({ success: false, message: 'Application not found.' });
    }

    if (stage) app.stage = stage;
    if (interviewDate !== undefined) {
      app.interviewDate = interviewDate ? new Date(interviewDate) : null;
    }
    if (interviewMode !== undefined) app.interviewMode = String(interviewMode).trim();
    if (offerPackageLpa !== undefined) app.offerPackageLpa = Number(offerPackageLpa);
    else if (stage === 'Offered' && !app.offerPackageLpa) {
      app.offerPackageLpa = app.drive?.packageLpa || 0;
    }
    if (offerNotes !== undefined) app.offerNotes = String(offerNotes).trim();

    await app.save();
    const updated = await PlacementApplication.findById(app._id)
      .populate('student', 'fullName studentId department yearOfStudy email')
      .populate('drive', 'companyName roleTitle packageLpa driveDate')
      .lean();

    res.json({
      success: true,
      message: `Application updated to ${updated.stage}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

// ---------------- 3. SMART DOCUMENT VERIFICATION ----------------
exports.getDocuments = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.studentId) {
      const student = await resolveStudent(req.query.studentId);
      if (student) filter.student = student._id;
    }
    if (req.query.status && req.query.status !== 'All') {
      filter.verificationStatus = req.query.status;
    }

    const documents = await StudentDocument.find(filter)
      .populate('student', 'fullName studentId registerNumber department')
      .sort({ createdAt: -1 })
      .lean();

    const baseStudentFilter = filter.student ? { student: filter.student } : {};
    const [total, pending, verified, rejected] = await Promise.all([
      StudentDocument.countDocuments(baseStudentFilter),
      StudentDocument.countDocuments({ ...baseStudentFilter, verificationStatus: 'Pending' }),
      StudentDocument.countDocuments({ ...baseStudentFilter, verificationStatus: 'Verified' }),
      StudentDocument.countDocuments({ ...baseStudentFilter, verificationStatus: 'Rejected' }),
    ]);

    res.json({
      success: true,
      data: {
        documents,
        summary: { total, pending, verified, rejected },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.uploadDocument = async (req, res, next) => {
  const removeTemp = () => {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, () => {});
    }
  };
  try {
    const { studentId, documentType, documentTitle, documentNumber = '' } = req.body;
    const student = await resolveStudent(studentId);
    if (!student) {
      removeTemp();
      return res.status(404).json({ success: false, message: 'Please select a valid student.' });
    }
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a certificate or ID proof file (PDF, JPG, PNG, WEBP).',
      });
    }
    if (!documentType || !documentTitle) {
      removeTemp();
      return res.status(400).json({
        success: false,
        message: 'Document type and document title are required.',
      });
    }

    const doc = await StudentDocument.create({
      student: student._id,
      documentType,
      documentTitle: String(documentTitle).trim(),
      documentNumber: String(documentNumber).trim(),
      fileUrl: `/uploads/documents/${req.file.filename}`,
      originalFileName: req.file.originalname,
      mimeType: req.file.mimetype,
      verificationStatus: 'Pending',
    });

    const populated = await StudentDocument.findById(doc._id)
      .populate('student', 'fullName studentId registerNumber department')
      .lean();

    res.status(201).json({
      success: true,
      message: `Document "${populated.documentTitle}" submitted for verification.`,
      data: populated,
    });
  } catch (err) {
    removeTemp();
    next(err);
  }
};

exports.reviewDocument = async (req, res, next) => {
  try {
    const { verificationStatus, adminRemarks = '', reviewedBy = 'Academic Registrar' } = req.body;
    if (!['Verified', 'Rejected', 'Pending'].includes(verificationStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid verification status.' });
    }

    const updated = await StudentDocument.findByIdAndUpdate(
      req.params.id,
      {
        verificationStatus,
        adminRemarks: String(adminRemarks).trim(),
        reviewedBy: String(reviewedBy).trim(),
        reviewedAt: new Date(),
      },
      { new: true }
    )
      .populate('student', 'fullName studentId registerNumber department')
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Document record not found.' });
    }

    res.json({
      success: true,
      message: `Document marked as ${verificationStatus}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    const deleted = await StudentDocument.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Document record not found.' });
    }
    if (deleted.fileUrl && deleted.fileUrl.startsWith('/uploads/documents/')) {
      const fullPath = path.join(docsDir, path.basename(deleted.fileUrl));
      if (fs.existsSync(fullPath)) fs.unlink(fullPath, () => {});
    }
    res.json({ success: true, message: `Document "${deleted.documentTitle}" removed.` });
  } catch (err) {
    next(err);
  }
};

// ---------------- 4. SMART REMINDER SYSTEM ----------------
exports.getReminders = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.studentId) {
      const student = await resolveStudent(req.query.studentId);
      if (student) filter.student = student._id;
    }
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }

    const reminders = await SmartReminder.find(filter)
      .populate('student', 'fullName studentId department yearOfStudy')
      .sort({ dueDate: 1 })
      .lean();

    const now = new Date();
    const baseFilter = filter.student ? { student: filter.student } : {};
    const allStudentReminders = await SmartReminder.find(baseFilter).lean();

    const summary = {
      total: allStudentReminders.length,
      active: allStudentReminders.filter((r) => r.status === 'Active').length,
      completed: allStudentReminders.filter((r) => r.status === 'Completed').length,
      overdue: allStudentReminders.filter(
        (r) => r.status === 'Active' && new Date(r.dueDate) < now
      ).length,
      critical: allStudentReminders.filter(
        (r) => r.status === 'Active' && (r.priority === 'Critical' || r.priority === 'High')
      ).length,
    };

    res.json({ success: true, data: { reminders, summary } });
  } catch (err) {
    next(err);
  }
};

exports.createReminder = async (req, res, next) => {
  try {
    const {
      studentId,
      category,
      title,
      description = '',
      dueDate,
      priority = 'Medium',
      attendancePercentage = null,
      amountDue = null,
    } = req.body;

    const student = await resolveStudent(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Please select a valid student.' });
    }
    if (!category || !title || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Category, title, and due date are required.',
      });
    }

    const reminder = await SmartReminder.create({
      student: student._id,
      category,
      title: String(title).trim(),
      description: String(description).trim(),
      dueDate: new Date(dueDate),
      priority,
      attendancePercentage:
        attendancePercentage !== null && attendancePercentage !== ''
          ? Number(attendancePercentage)
          : null,
      amountDue: amountDue !== null && amountDue !== '' ? Number(amountDue) : null,
      status: 'Active',
    });

    const populated = await SmartReminder.findById(reminder._id)
      .populate('student', 'fullName studentId department yearOfStudy')
      .lean();

    res.status(201).json({
      success: true,
      message: `${category} reminder created for ${student.fullName}.`,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
};

exports.generateSmartReminders = async (req, res, next) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const now = Date.now();
    const presets = [
      {
        student: student._id,
        category: 'Exam',
        title: `${student.academicSemester} End-Term Theory Examination`,
        description: `Core ${student.department} written exam at Main Academic Block.`,
        dueDate: new Date(now + 5 * 86400000),
        priority: 'High',
      },
      {
        student: student._id,
        category: 'Fee Payment',
        title: `${student.academicSemester} Tuition & Lab Fee Deadline`,
        description: 'Clear semester fee installment via student portal to avoid late surcharge.',
        dueDate: new Date(now + 3 * 86400000),
        priority: 'Critical',
        amountDue: 42500,
      },
      {
        student: student._id,
        category: 'Assignment',
        title: `${student.course} Capstone Architecture Report`,
        description: 'Upload final technical report and Git repository link.',
        dueDate: new Date(now + 2 * 86400000),
        priority: 'High',
      },
      {
        student: student._id,
        category: 'Attendance Warning',
        title: 'Attendance Threshold Alert (< 75%)',
        description: 'Current lab & lecture attendance is 71%. Attend upcoming sessions to meet exam eligibility.',
        dueDate: new Date(now + 7 * 86400000),
        priority: 'Critical',
        attendancePercentage: 71,
      },
    ];

    const created = await SmartReminder.insertMany(presets);
    res.status(201).json({
      success: true,
      message: `Generated ${created.length} smart academic reminders for ${student.fullName}.`,
      data: created,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateReminder = async (req, res, next) => {
  try {
    const { status, priority, title, dueDate } = req.body;
    const patch = {};
    if (status) patch.status = status;
    if (priority) patch.priority = priority;
    if (title) patch.title = String(title).trim();
    if (dueDate) patch.dueDate = new Date(dueDate);

    const updated = await SmartReminder.findByIdAndUpdate(req.params.id, patch, { new: true })
      .populate('student', 'fullName studentId department yearOfStudy')
      .lean();
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Reminder not found.' });
    }
    res.json({ success: true, message: `Reminder updated (${updated.status}).`, data: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteReminder = async (req, res, next) => {
  try {
    const deleted = await SmartReminder.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Reminder not found.' });
    }
    res.json({ success: true, message: 'Reminder deleted.' });
  } catch (err) {
    next(err);
  }
};
