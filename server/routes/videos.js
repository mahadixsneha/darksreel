const r = require('express').Router();
const mongoose = require('mongoose');
const { getBucket } = require('../config/gridfs');

// Stream video from GridFS
// GET /api/videos/:filename
r.get('/:filename', async (req, res) => {
  try {
    const bucket = getBucket();
    if (!bucket) {
      return res.status(503).json({ message: 'Video service not ready. Try again.' });
    }

    const { filename } = req.params;
    if (!filename || filename.includes('..') || filename.includes('/')) {
      return res.status(400).json({ message: 'Invalid filename' });
    }

    // Find file
    const files = await bucket.find({ filename }).toArray();
    if (!files || files.length === 0) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const file = files[0];
    const fileSize = file.length;
    const mimeType = file.metadata?.mimetype || 'video/mp4';
    const rangeHeader = req.headers.range;

    if (rangeHeader) {
      // Partial content for seeking/scrubbing
      const parts = rangeHeader.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const chunkSize = 1024 * 1024; // 1MB chunks
      const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + chunkSize - 1, fileSize - 1);
      const contentLength = end - start + 1;

      res.writeHead(206, {
        'Content-Range':  `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges':  'bytes',
        'Content-Length': contentLength,
        'Content-Type':   mimeType,
        'Cache-Control':  'public, max-age=86400',
      });

      const stream = bucket.openDownloadStreamByName(filename, { start, end: end + 1 });
      stream.on('error', (err) => {
        console.error('Stream error:', err.message);
        if (!res.headersSent) res.status(500).end();
      });
      stream.pipe(res);
    } else {
      // Full file
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type':   mimeType,
        'Accept-Ranges':  'bytes',
        'Cache-Control':  'public, max-age=86400',
      });

      const stream = bucket.openDownloadStreamByName(filename);
      stream.on('error', (err) => {
        if (!res.headersSent) res.status(500).end();
      });
      stream.pipe(res);
    }
  } catch (err) {
    console.error('Video route error:', err.message);
    if (!res.headersSent) res.status(500).json({ message: 'Error streaming video' });
  }
});

// Delete video
r.delete('/:filename', async (req, res) => {
  try {
    const bucket = getBucket();
    if (!bucket) return res.status(503).end();
    const files = await bucket.find({ filename: req.params.filename }).toArray();
    if (files.length > 0) await bucket.delete(files[0]._id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = r;
