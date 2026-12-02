const express = require('express');
const router = express.Router();
const sys = require('../controllers/campusSystemsController');
const { documentUpload } = require('../middleware/upload');

// 1. Student Digital Portfolio
router.get('/portfolio/:idOrSlug', sys.getPortfolio);
router.put('/portfolio/:studentId', sys.upsertPortfolio);

// 2. Placement Tracking System
router.get('/placements', sys.getPlacementsOverview);
router.post('/placements/drives', sys.createPlacementDrive);
router.post('/placements/apply', sys.applyToDrive);
router.patch('/placements/applications/:id', sys.updatePlacementApplication);

// 3. Smart Document Verification
router.get('/documents', sys.getDocuments);
router.post('/documents', documentUpload.single('file'), sys.uploadDocument);
router.patch('/documents/:id/review', sys.reviewDocument);
router.delete('/documents/:id', sys.deleteDocument);

// 4. Smart Reminder System
router.get('/reminders', sys.getReminders);
router.post('/reminders', sys.createReminder);
router.post('/reminders/generate-smart/:studentId', sys.generateSmartReminders);
router.patch('/reminders/:id', sys.updateReminder);
router.delete('/reminders/:id', sys.deleteReminder);

module.exports = router;
