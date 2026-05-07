const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  use: {
    viewport: null,
    launchOptions: {
      args: ['--start-maximized', '--window-size=1920,1080'],
    },
  },
});
