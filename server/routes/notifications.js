const r = require('express').Router();
const { notifCtrl } = require('../controllers/index');
const { protect } = require('../middleware/auth');
r.get('/', protect, notifCtrl.getAll);
r.put('/read', protect, notifCtrl.markRead);
module.exports = r;
