const express = require('express');
const router = express.Router();
const controller = require('../controllers/studentDashboardController');
const auth = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

router.get('/dashboard', auth, allowRoles(['STUDENT', 'ADMIN']), controller.getStudentDashboard);

module.exports = router;