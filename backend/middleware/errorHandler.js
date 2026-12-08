const FIRESTORE_CODE_MAP = {
  3: { status: 400, message: 'Invalid Firestore query or document payload.' },
  5: {
    status: 503,
    message:
      'Cloud Firestore database or document was not found. Ensure Firestore is created in your Firebase project.',
  },
  7: {
    status: 403,
    message:
      'Permission denied by Cloud Firestore. Check your Firebase service account IAM permissions.',
  },
  14: {
    status: 503,
    message: 'Cloud Firestore is temporarily unavailable. Please try again.',
  },
  16: {
    status: 401,
    message:
      'Firebase authentication failed. Verify your service account credentials in backend/service-account.json.',
  },
};

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal server error';

  // Map numeric gRPC codes from @google-cloud/firestore when no HTTP status was set
  if (!err.statusCode && typeof err.code === 'number' && FIRESTORE_CODE_MAP[err.code]) {
    const mapped = FIRESTORE_CODE_MAP[err.code];
    statusCode = mapped.status;
    message = mapped.message;
  }

  if (statusCode >= 500) {
    console.error(`[TaskFlow API Error] ${req.method} ${req.originalUrl}:`, message);
  }

  res.status(statusCode).json({
    error: message,
    ...(err.details ? { details: err.details } : {}),
  });
}
