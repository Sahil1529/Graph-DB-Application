// Wrap async route handlers so thrown errors reach the error middleware.
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Small helper to classify DB failures for friendly client messaging.
export function classifyDbError(error) {
  const msg = String(error?.message || error);
  if (/authentication|credentials|unauthorized/i.test(msg)) {
    return {
      status: 401,
      message: 'CognoDB rejected the connection credentials. Check NEO4J_URI / NEO4J_PASSWORD.',
    };
  }
  if (/could not connect|ECONNREFUSED|ENOTFOUND|Socket|Unavailable|connection timed/i.test(msg)) {
    return {
      status: 503,
      message: 'The graph database is unreachable right now. Please try again shortly.',
    };
  }
  return {
    status: 500,
    message: 'Something went wrong while talking to the database.',
  };
}