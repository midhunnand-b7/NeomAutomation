const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');

test('admin login', async ({ page }) => {
  const login = new LoginPage(page);

  await login.open();
  await login.login();

  await expect(page).not.toHaveURL(/adminlogin/);
});