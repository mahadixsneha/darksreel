const r = require('express').Router();
const { reelCtrl } = require('../controllers/index');
const { protect } = require('../middleware/auth');
const { uploadVideoGridFS } = require('../config/gridfs');

r.post('/', protect, uploadVideoGridFS.single('video'), reelCtrl.create);
r.get('/feed', protect, reelCtrl.getFeed);
r.post('/:id/like', protect, reelCtrl.like);
r.post('/:id/comment', protect, reelCtrl.comment);
r.post('/:id/view', protect, reelCtrl.view);
r.delete('/:id', protect, reelCtrl.delete);

module.exports = r;
