module.exports = {
  webServer: {
    command: "npm run dev -- --port 5187",
    url: "http://localhost:5187",
  },
  use: { baseURL: "http://localhost:5187", channel: "chrome" },
  workers: 1,
  projects: [
    {
      name: "phone",
      use: {
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: "desktop", use: { viewport: { width: 1366, height: 900 } } },
  ],
};
