const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/authMiddleware');
const c = require('../controllers/reportController');

router.get('/report/pemeriksaan', verifyToken, c.getReportPemeriksaan);
router.get('/dashboard/summary', verifyToken, c.getDashboardSummary);

module.exports = router;