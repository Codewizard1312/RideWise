import { expect, test } from '@playwright/test';

test.describe('RideWise Landing & Home Flow', () => {
  test('landing page displays Delhi NCR tagline and navigates to home', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Stop switching apps.')).toBeVisible();
    await expect(page.getByText('Save ₹17 (26.15%)')).toBeVisible();
    await page.getByRole('link', { name: 'Compare Fares Now' }).click();
    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByRole('button', { name: 'Compare Fares' })).toBeVisible();
  });
});
