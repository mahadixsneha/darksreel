const r = require('express').Router();
const { adCtrl } = require('../controllers/index');
const { protect, optionalAuth } = require('../middleware/auth');
r.get('/', optionalAuth, adCtrl.getActive);
r.post('/:id/impression', adCtrl.impression);
r.post('/:id/click', adCtrl.click);
module.exports = r;
