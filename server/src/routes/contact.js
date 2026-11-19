'use strict';

const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const { sendSuccess, sendError } = require('../utils/response');

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 10,
  message: { success: false, message: 'Too many contact messages sent. Please try again later.' },
});

router.post(
  '/',
  contactLimiter,
  [
    body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('subject').isString().trim().isLength({ min: 2, max: 150 }).withMessage('Subject must be 2-150 characters'),
    body('message').isString().trim().isLength({ min: 5, max: 5000 }).withMessage('Message must be 5-5000 characters'),
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendError(res, errors.array()[0].msg, 400);
    }

    const { name, email, subject } = req.body;
    console.log(`[Contact Submission] From: ${name} <${email}> | Subject: ${subject}`);

    return sendSuccess(res, {
      message: 'Thank you for reaching out! Your message has been received.',
      submittedAt: new Date().toISOString(),
    });
  }
);

module.exports = router;

