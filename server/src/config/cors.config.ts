export function corsOptions() {
  const allowed = (process.env.ALLOWED_URLS || '').split(',').filter(Boolean);
  return {
    allowedHeaders: ['Content-Type', 'Authorization'],
    origin: allowed,
    methods: 'GET,HEAD,POST,DELETE,OPTIONS',
    maxAge: 86400,
  };
}
