export default {
  testDir: './e2e',
  timeout: 120000,
  use: { baseURL: process.env.SITE_URL || 'https://nexusel-polish-preview.onrender.com' },
}
