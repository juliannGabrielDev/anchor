import { expect, test } from '@playwright/test';

test.describe('language switch', () => {
  test('updates visible content and document lang via click and keyboard activation', async ({
    page,
  }) => {
    await page.goto('/');

    const html = page.locator('html');
    const heading = page.locator('h1');
    const esButton = page.locator('[data-locale-option="es"]');
    const enButton = page.locator('[data-locale-option="en"]');

    await expect(html).toHaveAttribute('lang', 'en');
    await expect(heading).toHaveText('One identity across first-party apps.');
    await expect(enButton).toHaveAttribute('aria-pressed', 'true');
    await expect(esButton).toHaveAttribute('aria-pressed', 'false');

    // Keyboard activation: focus Spanish button and activate with Enter
    await esButton.focus();
    await expect(esButton).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(html).toHaveAttribute('lang', 'es');
    await expect(heading).toHaveText('Una identidad para nuestras aplicaciones propias.');
    await expect(esButton).toHaveAttribute('aria-pressed', 'true');
    await expect(enButton).toHaveAttribute('aria-pressed', 'false');

    // Keyboard activation: focus English button and activate with Space
    await enButton.focus();
    await expect(enButton).toBeFocused();
    await page.keyboard.press('Space');

    await expect(html).toHaveAttribute('lang', 'en');
    await expect(heading).toHaveText('One identity across first-party apps.');
    await expect(enButton).toHaveAttribute('aria-pressed', 'true');
    await expect(esButton).toHaveAttribute('aria-pressed', 'false');
  });

  test('persists selected language across navigation to / without lang param via cookie', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    await page.locator('[data-locale-option="es"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');

    await page.goto('/');

    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('h1')).toHaveText(
      'Una identidad para nuestras aplicaciones propias.',
    );
  });

  test('switching from /?lang=es to English updates URL, persists on reload, and preserves params/hash', async ({
    page,
  }) => {
    await page.goto('/?lang=es&from=review#scope-heading');

    const html = page.locator('html');
    const heading = page.locator('h1');

    await expect(html).toHaveAttribute('lang', 'es');
    await expect(heading).toHaveText('Una identidad para nuestras aplicaciones propias.');

    await page.locator('[data-locale-option="en"]').click();

    await expect(html).toHaveAttribute('lang', 'en');
    await expect(heading).toHaveText('One identity across first-party apps.');
    await expect.poll(() => new URL(page.url()).searchParams.get('lang')).toBe('en');
    const enUrl = new URL(page.url());
    expect(enUrl.searchParams.get('from')).toBe('review');
    expect(enUrl.hash).toBe('#scope-heading');

    await page.reload();

    await expect(html).toHaveAttribute('lang', 'en');
    await expect(heading).toHaveText('One identity across first-party apps.');
  });

  test('switching from /?lang=en to Spanish updates URL, persists on reload, and preserves params/hash', async ({
    page,
  }) => {
    await page.goto('/?lang=en&from=review#scope-heading');

    const html = page.locator('html');
    const heading = page.locator('h1');

    await expect(html).toHaveAttribute('lang', 'en');
    await expect(heading).toHaveText('One identity across first-party apps.');

    await page.locator('[data-locale-option="es"]').click();

    await expect(html).toHaveAttribute('lang', 'es');
    await expect(heading).toHaveText('Una identidad para nuestras aplicaciones propias.');
    await expect.poll(() => new URL(page.url()).searchParams.get('lang')).toBe('es');
    const esUrl = new URL(page.url());
    expect(esUrl.searchParams.get('from')).toBe('review');
    expect(esUrl.hash).toBe('#scope-heading');

    await page.reload();

    await expect(html).toHaveAttribute('lang', 'es');
    await expect(heading).toHaveText('Una identidad para nuestras aplicaciones propias.');
  });
});
