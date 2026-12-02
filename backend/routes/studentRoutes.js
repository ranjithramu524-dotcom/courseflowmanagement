const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const { upload } = require('../middleware/upload');
const { validateStudentPayload } = require('../middleware/validateStudent');

// Utility & analytics routes must be declared before /:id
router.get('/next-id', studentController.getNextStudentId);
router.get('/stats', studentController.getStudentStats);
router.get('/search', studentController.searchStudents);

// Core CRUD routes
router.post('/', upload.single('profilePhoto'), validateStudentPayload, studentController.createStudent);
router.get('/', studentController.getStudents);
router.get('/:id', studentController.getStudentById);
router.put('/:id', upload.single('profilePhoto'), validateStudentPayload, studentController.updateStudent);
router.patch('/:id/status', studentController.updateStudentStatus);
router.delete('/:id', studentController.deleteStudent);

module.exports = router;
