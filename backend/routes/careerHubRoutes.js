const express = require('express');
const router = express.Router();
const hub = require('../controllers/careerHubController');

// 1. Resume Builder
router.get('/resumes/:studentId', hub.getResumeByStudent);
router.put('/resumes/:studentId', hub.upsertResume);

// 2. Skill Assessment
router.get('/assessments/topics', hub.getAssessmentTopics);
router.get('/assessments/topics/:topicId/start', hub.startAssessment);
router.post('/assessments/submit', hub.submitAssessment);
router.get('/assessments/history', hub.getAssessmentHistory);

// 3. Course Recommendation
router.get('/courses/recommendations', hub.getCourseRecommendations);
router.post('/courses/save', hub.saveCareerPreferences);

// 4. Alumni Network
router.get('/alumni', hub.getAlumniDirectory);
router.post('/alumni', hub.createAlumni);
router.post('/alumni/connect', hub.createMentorshipRequest);
router.patch('/alumni/requests/:id', hub.updateMentorshipRequestStatus);

// 5. Event Certificates
router.get('/certificates', hub.getCertificates);
router.post('/certificates', hub.issueCertificate);
router.delete('/certificates/:id', hub.deleteCertificate);

module.exports = router;
