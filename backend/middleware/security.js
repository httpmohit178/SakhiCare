function securityHeaders(_req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  // The nearby-clinic finder uses browser geolocation only after an explicit user action.
  res.setHeader("Permissions-Policy", "geolocation=(self), camera=()");
  next();
}

function createRateLimiter({ windowMs = 60_000, maxRequests = 180 } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || "local";
    const now = Date.now();
    const record = hits.get(ip);

    if (!record || now > record.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      res.setHeader("X-RateLimit-Limit", String(maxRequests));
      res.setHeader("X-RateLimit-Remaining", String(maxRequests - 1));
      return next();
    }

    record.count += 1;
    const remaining = Math.max(0, maxRequests - record.count);
    res.setHeader("X-RateLimit-Limit", String(maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (record.count > maxRequests) {
      return res.status(429).json({ error: "Too many requests. Please slow down and try again shortly." });
    }
    next();
  };
}

module.exports = { securityHeaders, createRateLimiter };
