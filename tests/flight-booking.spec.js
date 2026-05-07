const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../pages/LoginPage');
const { FlightBookingPage } = require('../pages/FlightBookingPage');

test('corporate flight booking search flow', async ({ page }) => {
  test.setTimeout(150000);

  const login = new LoginPage(page);
  const flightBooking = new FlightBookingPage(page);

  await login.open();
  await login.login();

  await expect(page).not.toHaveURL(/adminlogin/i, { timeout: 60000 });

  // Login usually redirects to dashboard. Only navigate if it didn't.
  if (!/CorporateIndex/i.test(page.url())) {
    await page.goto('https://neomstaging.b2btravelclub.com/DashBoard/CorporateIndex', {
      waitUntil: 'commit',
      timeout: 30000,
    });
  }
  await expect(page).toHaveURL(/CorporateIndex/i, { timeout: 60000 });

  const beforeSearchUrl = page.url();
  await flightBooking.runCorporateFlightSearch();

  // Search must navigate away from dashboard to listing/results.
  await expect
    .poll(() => page.url(), { timeout: 30000 })
    .not.toBe(beforeSearchUrl);
  await expect(page).not.toHaveURL(/CorporateIndex/i);
  await expect(page).not.toHaveURL(/adminlogin/i);

  const listingUrl = page.url();
  // Select the first flight
  await flightBooking.selectFirstFlight();
  await flightBooking.waitForPassengerPage();
  await flightBooking.bookPassengerFlight();

  // Verify navigation to confirmation page
  await expect(page).toHaveURL(/Confirmation|BookingConfirmation|TicketConfirmation/i, { timeout: 60000 });
  
  // Stay on confirmation page for 5 seconds
  await page.waitForTimeout(5000);
});
