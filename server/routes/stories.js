const r = require('express').Router();
const { storyCtrl } = require('../controllers/index');
const { protect } = require('../middleware/auth');
const { uploadMedia } = require('../config/cloudinary');

r.post('/', protect, uploadMedia.single('media'), storyCtrl.create);
r.get('/feed', protect, storyCtrl.getFeed);
r.post('/:id/view', protect, storyCtrl.view);
r.delete('/:id', protect, storyCtrl.delete);

module.exports = r;
