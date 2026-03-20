const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Image storage — auto quality, max 1080px wide
const imageStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'mrdevilex/images',
    resource_type: 'image',
    transformation: [{ width: 1080, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' }],
  },
});

// Avatar storage — square crop
const avatarStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'mrdevilex/avatars',
    resource_type: 'image',
    transformation: [{ width: 400, height: 400, crop: 'fill', quality: 'auto:good', fetch_format: 'auto' }],
  },
});

// Video storage — NO eager transformation (too slow on free plan)
// Just upload raw, Cloudinary handles streaming
const videoStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'mrdevilex/videos',
    resource_type: 'video',
    // No transformation — upload raw for speed
  },
});

// Smart media storage (auto-detect image vs video)
const mediaStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const isVideo = file.mimetype.startsWith('video/');
    return {
      folder: `mrdevilex/${isVideo ? 'videos' : 'images'}`,
      resource_type: isVideo ? 'video' : 'image',
      ...(isVideo ? {} : { transformation: [{ width: 1080, crop: 'limit', quality: 'auto:good' }] }),
    };
  },
});

const uploadImage  = multer({ storage: imageStorage,  limits: { fileSize: 20  * 1024 * 1024 } }); // 20MB
const uploadAvatar = multer({ storage: avatarStorage, limits: { fileSize: 10  * 1024 * 1024 } }); // 10MB
const uploadVideo  = multer({ storage: videoStorage,  limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB
const uploadMedia  = multer({ storage: mediaStorage,  limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB

module.exports = { cloudinary, uploadImage, uploadVideo, uploadAvatar, uploadMedia };
