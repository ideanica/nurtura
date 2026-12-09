const express = require('express');
const router = express.Router();
const verifyToken = require('../middlewares/authMiddleware');
const c = require('../controllers/immunizationController');

router.get('/vaccines', verifyToken, c.getVaccines);
router.get('/immunization/overdue', verifyToken, c.getOverdueImmunizations);
router.get('/immunization/summary', verifyToken, c.getImmunizationSummary);
router.get('/immunization/:anak_id', verifyToken, c.getChildImmunizations);
router.post('/immunization', verifyToken, c.recordImmunization);
router.put('/immunization/:id', verifyToken, c.updateImmunization);

module.exports = router;