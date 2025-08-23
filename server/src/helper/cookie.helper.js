// Cookie configuration options
export const cookieOptions = {
  production: {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    domain: process.env.COOKIE_DOMAIN, // Add this to your .env
    path: '/',
  },
  development: {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    path: '/',
  },
};

export const getAccessTokenCookieOptions = () => {
  const options =
    process.env.NODE_ENV === 'production'
      ? { ...cookieOptions.production }
      : { ...cookieOptions.development };

  options.maxAge = 15 * 60 * 1000; // 15 minutes
  return options;
};

export const getRefreshTokenCookieOptions = () => {
  const options =
    process.env.NODE_ENV === 'production'
      ? { ...cookieOptions.production }
      : { ...cookieOptions.development };

  options.maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
  return options;
};

export const getClearCookieOptions = () => {
  const options =
    process.env.NODE_ENV === 'production'
      ? { ...cookieOptions.production }
      : { ...cookieOptions.development };

  options.expires = new Date(0);
  return options;
};
