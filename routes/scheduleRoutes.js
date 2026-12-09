const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/authMiddleware');
const c = require('../controllers/scheduleController');

router.get('/schedules', verifyToken, c.getSchedules);
router.get('/schedules/:id', verifyToken, c.getScheduleById);
router.post('/schedules', verifyToken, c.createSchedule);
router.put('/schedules/:id', verifyToken, c.updateSchedule);
router.delete('/schedules/:id', verifyToken, c.deleteSchedule);

module.exports = router;