const r = require('express').Router();
const { reportCtrl } = require('../controllers/index');
const { protect } = require('../middleware/auth');
r.post('/', protect, reportCtrl.create);
module.exports = r;
