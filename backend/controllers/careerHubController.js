const mongoose = require('mongoose');
const { Student } = require('../models/Student');
const Resume = require('../models/Resume');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const CareerProfile = require('../models/CareerProfile');
const { Alumni, MentorshipRequest } = require('../models/Alumni');
const EventCertificate = require('../models/EventCertificate');
const {
  ASSESSMENT_TOPICS,
  TOTAL_QUESTION_BANK_SIZE,
  QUESTIONS_PER_TEST,
  COURSE_CATALOG,
  DEFAULT_ALUMNI,
} = require('../data/assessmentBank');

function sampleQuestions(questions, count) {
  const pool = [...questions];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

async function resolveStudent(studentIdOrMongoId) {
  if (!studentIdOrMongoId) return null;
  if (mongoose.Types.ObjectId.isValid(studentIdOrMongoId)) {
    const byId = await Student.findById(studentIdOrMongoId).lean();
    if (byId) return byId;
  }
  return Student.findOne({ studentId: String(studentIdOrMongoId).toUpperCase() }).lean();
}

async function seedDefaultAlumniIfEmpty() {
  const count = await Alumni.countDocuments();
  if (count === 0) {
    await Alumni.insertMany(DEFAULT_ALUMNI);
  }
}

// ---------------- 1. RESUME BUILDER ----------------
exports.getResumeByStudent = async (req, res, next) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    const resume = await Resume.findOne({ student: student._id }).lean();
    res.json({ success: true, data: { student, resume } });
  } catch (err) {
    next(err);
  }
};

exports.upsertResume = async (req, res, next) => {
  try {
    const student = await resolveStudent(req.params.studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const {
      headline = '',
      summary = '',
      skills = [],
      projects = [],
      achievements = [],
      certifications = [],
      links = {},
      template = 'executive',
    } = req.body;

    const cleanList = (arr) =>
      Array.isArray(arr)
        ? arr.map((s) => String(s).trim()).filter(Boolean)
        : [];

    const cleanProjects = Array.isArray(projects)
      ? projects
          .filter((p) => p && String(p.title || '').trim())
          .map((p) => ({
            title: String(p.title).trim(),
            techStack: String(p.techStack || '').trim(),
            description: String(p.description || '').trim(),
            link: String(p.link || '').trim(),
          }))
      : [];

    const resume = await Resume.findOneAndUpdate(
      { student: student._id },
      {
        student: student._id,
        headline: String(headline).trim(),
        summary: String(summary).trim(),
        skills: cleanList(skills),
        projects: cleanProjects,
        achievements: cleanList(achievements),
        certifications: cleanList(certifications),
        links: {
          github: String(links.github || '').trim(),
          linkedin: String(links.linkedin || '').trim(),
          portfolio: String(links.portfolio || '').trim(),
        },
        template: ['executive', 'modern', 'minimal'].includes(template)
          ? template
          : 'executive',
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({
      success: true,
      message: `Resume saved for ${student.fullName}.`,
      data: resume,
    });
  } catch (err) {
    next(err);
  }
};

// ---------------- 2. SKILL ASSESSMENT ----------------
exports.getAssessmentTopics = (_req, res) => {
  const publicTopics = ASSESSMENT_TOPICS.map((topic) => ({
    id: topic.id,
    title: topic.title,
    category: topic.category,
    difficulty: topic.difficulty,
    durationMinutes: topic.durationMinutes,
    description: topic.description,
    poolSize: topic.questions.length,
    questionCount: Math.min(QUESTIONS_PER_TEST, topic.questions.length),
  }));

  res.json({
    success: true,
    meta: {
      totalBankQuestions: TOTAL_QUESTION_BANK_SIZE,
      questionsPerTest: QUESTIONS_PER_TEST,
      totalTracks: ASSESSMENT_TOPICS.length,
    },
    data: publicTopics,
  });
};

exports.startAssessment = (req, res) => {
  const topic = ASSESSMENT_TOPICS.find((t) => t.id === req.params.topicId);
  if (!topic) {
    return res.status(404).json({ success: false, message: 'Assessment topic not found.' });
  }

  const selected = sampleQuestions(topic.questions, QUESTIONS_PER_TEST);

  res.json({
    success: true,
    data: {
      id: topic.id,
      title: topic.title,
      category: topic.category,
      difficulty: topic.difficulty,
      durationMinutes: topic.durationMinutes,
      description: topic.description,
      poolSize: topic.questions.length,
      questionCount: selected.length,
      questions: selected.map((q) => ({
        id: q.id,
        prompt: q.prompt,
        options: q.options,
      })),
    },
  });
};

exports.submitAssessment = async (req, res, next) => {
  try {
    const { studentId, topicId, answers = {}, questionIds = [], durationSeconds = 0 } = req.body;
    const student = await resolveStudent(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Please select a valid student.' });
    }

    const topic = ASSESSMENT_TOPICS.find((t) => t.id === topicId);
    if (!topic) {
      return res.status(404).json({ success: false, message: 'Assessment topic not found.' });
    }

    const qMap = new Map(topic.questions.map((q) => [q.id, q]));
    let evaluatedPool = [];

    if (Array.isArray(questionIds) && questionIds.length > 0) {
      evaluatedPool = questionIds.map((id) => qMap.get(id)).filter(Boolean);
    } else if (Object.keys(answers).length > 0) {
      const matched = Object.keys(answers).map((id) => qMap.get(id)).filter(Boolean);
      const remaining = topic.questions.filter((q) => !answers[q.id]);
      evaluatedPool = [...matched, ...remaining].slice(0, QUESTIONS_PER_TEST);
    } else {
      evaluatedPool = topic.questions.slice(0, QUESTIONS_PER_TEST);
    }

    let score = 0;
    const evaluated = evaluatedPool.map((q) => {
      const selected =
        answers[q.id] !== undefined && answers[q.id] !== null
          ? Number(answers[q.id])
          : -1;
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) score += 1;
      return {
        questionId: q.id,
        prompt: q.prompt,
        options: q.options,
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = evaluated.length;
    const percentage = totalQuestions ? Math.round((score / totalQuestions) * 100) : 0;
    let proficiencyLevel = 'Beginner';
    if (percentage >= 85) proficiencyLevel = 'Expert';
    else if (percentage >= 65) proficiencyLevel = 'Advanced';
    else if (percentage >= 40) proficiencyLevel = 'Intermediate';

    const attempt = await AssessmentAttempt.create({
      student: student._id,
      topicId: topic.id,
      topicTitle: topic.title,
      score,
      totalQuestions,
      percentage,
      proficiencyLevel,
      durationSeconds: Number(durationSeconds) || 0,
      answers: evaluated.map((e) => ({
        questionId: e.questionId,
        selectedIndex: e.selectedIndex,
        correctIndex: e.correctIndex,
        isCorrect: e.isCorrect,
      })),
    });

    res.status(201).json({
      success: true,
      message: `Assessment graded: ${score}/${totalQuestions} (${percentage}% - ${proficiencyLevel}).`,
      data: {
        attempt,
        breakdown: evaluated,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getAssessmentHistory = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.studentId) {
      const student = await resolveStudent(req.query.studentId);
      if (student) filter.student = student._id;
    }

    const attempts = await AssessmentAttempt.find(filter)
      .populate('student', 'fullName studentId department profilePhoto')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    res.json({ success: true, data: attempts });
  } catch (err) {
    next(err);
  }
};

// ---------------- 3. COURSE RECOMMENDATION ----------------
exports.getCourseRecommendations = async (req, res, next) => {
  try {
    const {
      studentId,
      interests = '',
      careerGoal = '',
      preferredLevel = 'All',
      topic = 'All',
      search = '',
    } = req.query;

    let student = null;
    let resumeSkills = [];
    let assessments = [];
    let savedProfile = null;

    if (studentId) {
      student = await resolveStudent(studentId);
      if (student) {
        const [resume, attemptDocs, careerDoc] = await Promise.all([
          Resume.findOne({ student: student._id }).lean(),
          AssessmentAttempt.find({ student: student._id }).lean(),
          CareerProfile.findOne({ student: student._id }).lean(),
        ]);
        resumeSkills = resume?.skills || [];
        assessments = attemptDocs || [];
        savedProfile = careerDoc;
      }
    }

    const activeInterests = interests
      ? interests.split(',').map((s) => s.trim()).filter(Boolean)
      : savedProfile?.interests || [];
    const activeGoal = careerGoal || savedProfile?.careerGoal || '';
    const activeLevel = preferredLevel || savedProfile?.preferredLevel || 'All';

    const studentSkillLower = new Set(resumeSkills.map((s) => s.toLowerCase()));
    const interestLower = new Set(activeInterests.map((i) => i.toLowerCase()));
    const searchLower = String(search || '').trim().toLowerCase();

    const availableTopics = Array.from(new Set(COURSE_CATALOG.map((c) => c.topic)));
    const levelBreakdown = {
      Beginner: COURSE_CATALOG.filter((c) => c.level === 'Beginner').length,
      Intermediate: COURSE_CATALOG.filter((c) => c.level === 'Intermediate').length,
      Advanced: COURSE_CATALOG.filter((c) => c.level === 'Advanced').length,
    };

    const recommendations = COURSE_CATALOG.filter((course) => {
      if (activeLevel !== 'All' && course.level !== activeLevel) return false;
      if (topic !== 'All' && course.topic !== topic) return false;
      if (searchLower) {
        const haystack = `${course.courseCode} ${course.title} ${course.topic} ${course.description} ${course.skills.join(' ')}`.toLowerCase();
        if (!haystack.includes(searchLower)) return false;
      }
      return true;
    })
      .map((course) => {
        let score = 45; // baseline relevance
        const reasons = [];

        // Career goal match
        if (
          activeGoal &&
          course.careerGoals.some(
            (g) => g.toLowerCase() === activeGoal.toLowerCase()
          )
        ) {
          score += 24;
          reasons.push(`Aligned with ${activeGoal}`);
        }

        // Interest match
        const matchedInterests = course.interests.filter((i) =>
          interestLower.has(i.toLowerCase())
        );
        if (matchedInterests.length > 0) {
          score += Math.min(20, matchedInterests.length * 10);
          reasons.push(`Matches interest: ${matchedInterests.join(', ')}`);
        }

        // Department match
        if (student && course.departments.includes(student.department)) {
          score += 10;
          reasons.push(`Recommended for ${student.department}`);
        }

        // Skill gap vs skill synergy
        const overlappingSkills = course.skills.filter((sk) =>
          studentSkillLower.has(sk.toLowerCase())
        );
        const newSkills = course.skills.filter(
          (sk) => !studentSkillLower.has(sk.toLowerCase())
        );
        if (overlappingSkills.length > 0 && newSkills.length > 0) {
          score += 8;
          reasons.push(`Builds on ${overlappingSkills[0]} → adds ${newSkills[0]}`);
        } else if (newSkills.length > 0) {
          reasons.push(`Learn ${newSkills.slice(0, 2).join(', ')}`);
        }

        // Assessment performance boost
        if (assessments.length > 0) {
          const avgPct =
            assessments.reduce((acc, a) => acc + a.percentage, 0) / assessments.length;
          if (avgPct < 60 && course.level === 'Beginner') score += 7;
          if (avgPct >= 75 && course.level === 'Advanced') score += 9;
        }

        return {
          ...course,
          matchScore: Math.min(99, score),
          reasons: reasons.length ? reasons : ['High-demand industry curriculum'],
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    res.json({
      success: true,
      data: {
        recommendations,
        totalCatalogSize: COURSE_CATALOG.length,
        availableTopics,
        levelBreakdown,
        profile: savedProfile || {
          interests: activeInterests,
          careerGoal: activeGoal || 'Full-Stack Software Engineer',
          preferredLevel: activeLevel,
          savedCourses: [],
        },
        inferredSkills: resumeSkills,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.saveCareerPreferences = async (req, res, next) => {
  try {
    const { studentId, interests = [], careerGoal, preferredLevel = 'All', toggleCourse } = req.body;
    const student = await resolveStudent(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Please select a valid student.' });
    }

    let profile = await CareerProfile.findOne({ student: student._id });
    if (!profile) {
      profile = new CareerProfile({
        student: student._id,
        interests,
        careerGoal: careerGoal || 'Full-Stack Software Engineer',
        preferredLevel,
        savedCourses: [],
      });
    } else {
      if (Array.isArray(interests)) profile.interests = interests;
      if (careerGoal) profile.careerGoal = careerGoal;
      if (preferredLevel) profile.preferredLevel = preferredLevel;
    }

    let message = 'Career preferences updated.';
    if (toggleCourse && toggleCourse.courseCode) {
      const idx = profile.savedCourses.findIndex(
        (c) => c.courseCode === toggleCourse.courseCode
      );
      if (idx >= 0) {
        if (toggleCourse.status) {
          profile.savedCourses[idx].status = toggleCourse.status;
          message = `Updated ${toggleCourse.title} to ${toggleCourse.status}.`;
        } else {
          profile.savedCourses.splice(idx, 1);
          message = `Removed ${toggleCourse.title} from learning plan.`;
        }
      } else {
        profile.savedCourses.push({
          courseCode: toggleCourse.courseCode,
          title: toggleCourse.title,
          provider: toggleCourse.provider,
          level: toggleCourse.level,
          duration: toggleCourse.duration,
          matchScore: toggleCourse.matchScore || 85,
          status: toggleCourse.status || 'Bookmarked',
        });
        message = `Saved "${toggleCourse.title}" to ${student.fullName}'s learning plan.`;
      }
    }

    await profile.save();
    res.json({ success: true, message, data: profile });
  } catch (err) {
    next(err);
  }
};

// ---------------- 4. ALUMNI NETWORK ----------------
exports.getAlumniDirectory = async (req, res, next) => {
  try {
    await seedDefaultAlumniIfEmpty();

    const { search = '', department = 'All', studentId } = req.query;
    const filter = {};
    if (department && department !== 'All') {
      filter.department = department;
    }
    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { fullName: regex },
        { company: regex },
        { role: regex },
        { expertise: regex },
      ];
    }

    const alumni = await Alumni.find(filter).sort({ graduationYear: -1 }).lean();

    const reqFilter = {};
    if (studentId) {
      const student = await resolveStudent(studentId);
      if (student) reqFilter.student = student._id;
    }

    const requests = await MentorshipRequest.find(reqFilter)
      .populate('student', 'fullName studentId department')
      .populate('alumni', 'fullName company role graduationYear')
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();

    res.json({ success: true, data: { alumni, requests } });
  } catch (err) {
    next(err);
  }
};

exports.createAlumni = async (req, res, next) => {
  try {
    const {
      fullName,
      graduationYear,
      department,
      company,
      role,
      location,
      expertise = [],
      email,
      linkedin = '',
      bio = '',
    } = req.body;

    if (!fullName || !graduationYear || !department || !company || !role || !email) {
      return res.status(400).json({
        success: false,
        message: 'Name, graduation year, department, company, role, and email are required.',
      });
    }

    const mentor = await Alumni.create({
      fullName: String(fullName).trim(),
      graduationYear: Number(graduationYear),
      department: String(department).trim(),
      company: String(company).trim(),
      role: String(role).trim(),
      location: String(location || 'Remote / Hybrid').trim(),
      expertise: Array.isArray(expertise)
        ? expertise.map((e) => String(e).trim()).filter(Boolean)
        : String(expertise)
            .split(',')
            .map((e) => e.trim())
            .filter(Boolean),
      email: String(email).trim().toLowerCase(),
      linkedin: String(linkedin).trim(),
      bio: String(bio).trim(),
      availableForMentorship: true,
    });

    res.status(201).json({
      success: true,
      message: `${mentor.fullName} added to the Alumni Network.`,
      data: mentor,
    });
  } catch (err) {
    next(err);
  }
};

exports.createMentorshipRequest = async (req, res, next) => {
  try {
    const { studentId, alumniId, topic, message, preferredSlot } = req.body;
    const student = await resolveStudent(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Please select a valid student.' });
    }
    const alumni = await Alumni.findById(alumniId);
    if (!alumni) {
      return res.status(404).json({ success: false, message: 'Alumni mentor not found.' });
    }
    if (!topic || !message) {
      return res.status(400).json({
        success: false,
        message: 'Mentorship topic and message are required.',
      });
    }

    const request = await MentorshipRequest.create({
      student: student._id,
      alumni: alumni._id,
      topic: String(topic).trim(),
      message: String(message).trim(),
      preferredSlot: String(preferredSlot || 'Weekends • Evening').trim(),
      status: 'Pending',
    });

    const populated = await MentorshipRequest.findById(request._id)
      .populate('student', 'fullName studentId department')
      .populate('alumni', 'fullName company role graduationYear')
      .lean();

    res.status(201).json({
      success: true,
      message: `Mentorship request sent from ${student.fullName} to ${alumni.fullName}.`,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateMentorshipRequestStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Pending', 'Accepted', 'Completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid mentorship status.' });
    }
    const updated = await MentorshipRequest.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    )
      .populate('student', 'fullName studentId department')
      .populate('alumni', 'fullName company role graduationYear')
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }
    res.json({ success: true, message: `Request marked as ${status}.`, data: updated });
  } catch (err) {
    next(err);
  }
};

// ---------------- 5. EVENT CERTIFICATES ----------------
exports.getCertificates = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.studentId) {
      const student = await resolveStudent(req.query.studentId);
      if (student) filter.student = student._id;
    }

    const certificates = await EventCertificate.find(filter)
      .populate('student', 'fullName studentId registerNumber department course')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: certificates });
  } catch (err) {
    next(err);
  }
};

exports.issueCertificate = async (req, res, next) => {
  try {
    const {
      studentId,
      eventName,
      eventCategory = 'Workshop',
      role = 'Participant',
      eventDate,
      organizer = 'CourseFlow Campus Council',
      remarks = '',
    } = req.body;

    const student = await resolveStudent(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Please select a valid student.' });
    }
    if (!eventName || !eventDate) {
      return res.status(400).json({
        success: false,
        message: 'Event name and event date are required.',
      });
    }

    const cert = new EventCertificate({
      student: student._id,
      eventName: String(eventName).trim(),
      eventCategory,
      role,
      eventDate: new Date(eventDate),
      organizer: String(organizer).trim(),
      remarks: String(remarks).trim(),
    });
    await cert.save();

    const populated = await EventCertificate.findById(cert._id)
      .populate('student', 'fullName studentId registerNumber department course')
      .lean();

    res.status(201).json({
      success: true,
      message: `Certificate ${populated.certificateId} issued to ${student.fullName}.`,
      data: populated,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteCertificate = async (req, res, next) => {
  try {
    const deleted = await EventCertificate.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Certificate not found.' });
    }
    res.json({ success: true, message: `Certificate ${deleted.certificateId} deleted.` });
  } catch (err) {
    next(err);
  }
};
