// App Configuration
export const CONFIG = {
  // API Configuration
  // The published APK must use the deployed backend. An optional environment
  // override keeps local development convenient.
  API_URL:
    process.env.EXPO_PUBLIC_API_URL ||
    'https://axx-spaces-backend-1.onrender.com/api',

  // Web App URL Configuration
  WEBSITE_URL: 'https://axxspace.com',

  // App Configuration
  APP_NAME: 'Axxspace',
  APP_VERSION: '1.1.0',
  APP_VERSION_CODE: 3,

  // Self-update manifest for the app SHELL (site content updates are automatic
  // because the WebView always loads the live site).
  VERSION_MANIFEST_URL: 'https://axxspace.com/downloads/version.json',
  // Same EAS artifact the web download page and version.json page removed.
  DEFAULT_APK_URL: 'https://expo.dev/accounts/richardoguda/projects/axx-spaces/builds/7c015ed4-c81f-4982-be39-51eccc21c63a',

  // Feature Flags
  FEATURES: {
    ENABLE_PUSH_NOTIFICATIONS: true,
    ENABLE_LOCATION_SERVICES: true,
    ENABLE_CAMERA: true,
    ENABLE_OFFLINE_MODE: false,
  },

  // Pagination
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 20,
    MAX_PAGE_SIZE: 100,
  },

  // Image Upload
  UPLOAD: {
    MAX_IMAGE_SIZE: 5 * 1024 * 1024,
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/jpg'],
    MAX_IMAGES_PER_UPLOAD: 10,
  },

  // Cache Configuration
  CACHE: {
    DEFAULT_TTL: 3600000,
    IMAGE_CACHE_SIZE: 50 * 1024 * 1024,
  },
};

export default CONFIG;
