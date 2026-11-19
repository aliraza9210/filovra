'use strict';

const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { upload, validateTotalUploadSize } = require('../middleware/upload');
const { validateFileContent } = require('../middleware/fileSignatureValidator');
const { optionalAuthenticate, authenticate } = require('../middleware/auth');
const { sendError } = require('../utils/response');
const {
  processImage,
  processBulkCompress,
  processPdf,
  processAi,
  downloadFile,
  cleanupFileEndpoint,
} = require('../controllers/processController');

// ─── Stricter Per-IP Rate Limiting for Processing ─────────────────────────────
const processLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 1000 : 60, // 60 operations per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many processing requests from this IP. Please wait a few minutes or sign in to continue.',
  },
});

// ─── Simple In-Memory Concurrency Queue (prevents server CPU starvation) ──────
let activeJobs = 0;
const MAX_CONCURRENT_JOBS = 5;
const jobQueue = [];

function concurrencyQueue(req, res, next) {
  if (process.env.NODE_ENV === 'test') return next();

  function releaseJob() {
    activeJobs = Math.max(0, activeJobs - 1);
    if (jobQueue.length > 0) {
      const nextJob = jobQueue.shift();
      nextJob();
    }
  }

  if (activeJobs < MAX_CONCURRENT_JOBS) {
    activeJobs++;
    res.on('finish', releaseJob);
    res.on('close', releaseJob);
    return next();
  }

  // Queue request with 30s timeout
  let dequeued = false;
  const timer = setTimeout(() => {
    if (!dequeued) {
      const idx = jobQueue.findIndex((fn) => fn === runJob);
      if (idx !== -1) jobQueue.splice(idx, 1);
      return res.status(503).json({
        success: false,
        message: 'Server processing capacity reached. Please retry in a few moments.',
      });
    }
  }, 30000);

  function runJob() {
    dequeued = true;
    clearTimeout(timer);
    activeJobs++;
    res.on('finish', releaseJob);
    res.on('close', releaseJob);
    next();
  }

  jobQueue.push(runJob);
}

// Multi-field upload middleware supporting single ('file') and multiple ('files') form fields
const uploadFlexible = upload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'files', maxCount: 20 },
]);

/**
 * Normalizes uploaded files so controllers consistently receive both req.files array
 * and req.file (first file) regardless of whether 'file' or 'files' field name was used.
 */
function normalizeUploadFiles(req, res, next) {
  if (req.files && typeof req.files === 'object' && !Array.isArray(req.files)) {
    const list = [
      ...(req.files.files || []),
      ...(req.files.file || []),
    ];
    req.files = list;
    if (list.length > 0 && !req.file) {
      req.file = list[0];
    }
  } else if (req.file && (!req.files || req.files.length === 0)) {
    req.files = [req.file];
  }
  next();
}

/**
 * Guard for large bulk uploads: more than 5 files require an authenticated account
 */
function guardBulkLimits(req, res, next) {
  const count = req.files ? req.files.length : (req.file ? 1 : 0);
  if (count > 5 && !req.user) {
    return sendError(
      res,
      'Bulk processing with more than 5 files requires a registered account. Please sign in or create a free account.',
      401
    );
  }
  next();
}

/**
 * Guard for AI endpoints: require registered account
 */
function requireAuthForAi(req, res, next) {
  if (!req.user) {
    return sendError(
      res,
      'AI-powered document and smart tools require an account. Please sign in or create a free account.',
      401
    );
  }
  next();
}

// Apply rate limiter, optional authentication, and concurrency queue across all processing
router.use(processLimiter);
router.use(optionalAuthenticate);

// Image processing
router.post(
  '/image/bulk-compress',
  authenticate,
  concurrencyQueue,
  uploadFlexible,
  normalizeUploadFiles,
  validateTotalUploadSize,
  validateFileContent,
  processBulkCompress
);
router.post(
  '/image/:toolId',
  concurrencyQueue,
  uploadFlexible,
  normalizeUploadFiles,
  guardBulkLimits,
  validateTotalUploadSize,
  validateFileContent,
  processImage
);

// PDF processing - supports both single-file ('file') and multi-file ('files') uploads
router.post(
  '/pdf/:toolId',
  concurrencyQueue,
  uploadFlexible,
  normalizeUploadFiles,
  guardBulkLimits,
  validateTotalUploadSize,
  validateFileContent,
  processPdf
);

// AI processing - requires authenticated account
router.post(
  '/ai/:toolId',
  requireAuthForAi,
  concurrencyQueue,
  uploadFlexible,
  normalizeUploadFiles,
  validateTotalUploadSize,
  validateFileContent,
  processAi
);

// Download and cleanup
router.get('/download/:fileToken', downloadFile);
router.delete('/cleanup/:fileToken', cleanupFileEndpoint);

module.exports = router;
