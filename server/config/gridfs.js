const multer = require('multer');
const { GridFsStorage } = require('multer-gridfs-storage');
const mongoose = require('mongoose');
const crypto = require('crypto');
const path = require('path');

// GridFS storage for videos only
const videoStorage = new GridFsStorage({
  url: process.env.MONGO_URI,
  options: { useNewUrlParser: true },
  file: (req, file) => {
    return new Promise((resolve, reject) => {
      // Validate video
      if (!file.mimetype.startsWith('video/')) {
        return reject(new Error('Only video files are allowed'));
      }
      crypto.randomBytes(16, (err, buf) => {
        if (err) return reject(err);
        const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
        const filename = buf.toString('hex') + ext;
        resolve({
          filename,
          bucketName: 'videos',
          metadata: {
            uploadedBy: req.user?._id?.toString(),
            originalName: file.originalname,
            mimetype: file.mimetype,
            uploadedAt: new Date().toISOString(),
          },
        });
      });
    });
  },
});

videoStorage.on('connection', (db) => {
  console.log('✅ GridFS storage connected');
});

videoStorage.on('connectionFailed', (err) => {
  console.error('❌ GridFS connection failed:', err.message);
});

// Upload middleware - 200MB limit for videos
const uploadVideoGridFS = multer({
  storage: videoStorage,
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  },
});

// Get GridFS bucket for streaming
let _bucket = null;

const getBucket = () => {
  if (_bucket) return _bucket;
  if (mongoose.connection.readyState === 1) {
    _bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: 'videos',
    });
  }
  return _bucket;
};

mongoose.connection.once('open', () => {
  _bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'videos',
  });
  console.log('✅ GridFS bucket initialized');
});

module.exports = { uploadVideoGridFS, getBucket };
