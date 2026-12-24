import { expect, test, type Page } from '@playwright/test';

import { allowSoftwareWater, withoutWater } from '../support/water';

/*
 * Each contact test gets its own client IP so the real rate limiter (5 per minute per IP) does not
 * leak between tests. In production Cloudflare sets CF-Connecting-IP itself; clients cannot.
 */
let ipCounter = 0;
const uniqueIp = () => `198.51.100.${String((ipCounter += 1) % 250)}`;

/** Sets a client IP on calls to our own contact endpoint only (Turnstile must not see it). */
const useClientIp = async (page: Page) => {
  const ip = uniqueIp();
  await page.route('**/api/contact', (route) =>
    route.continue({ headers: { ...route.request().headers(), 'cf-connecting-ip': ip } }),
  );
};

/** The form is a hydrated island: interact only once React owns it. */
const openContactForm = async (page: Page) => {
  // Smooth scrolling and the button's hover scale keep targets moving; on a slow WebKit the submit
  // button was not stable in time. Reduced motion keeps every behavior the tests check.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#contact');
  // The form hydrates when it becomes visible (client:visible). Under load WebKit sometimes skips
  // the jump to #contact while the page is still loading, so scroll to it like a reader would.
  await page.locator('#contact form').scrollIntoViewIfNeeded();
  // Astro removes the `ssr` attribute from an island once it has hydrated.
  await expect(page.locator('#contact astro-island')).not.toHaveAttribute('ssr', {
    timeout: 15_000,
  });
  return page.locator('#contact form');
};

test.describe('first screen', () => {
  test('says who this is, whole, and announces the painting as one image', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      /^Juan Céspedes\s*\. Hola, soy Juan, ingeniero full-stack, de datos, backend/,
    );
    await expect(page.getByRole('img', { name: /Narciso, de Caravaggio/ })).toBeAttached();
    await expect(page.getByText(/^Desde 2020 construyo aplicaciones web/)).toBeVisible();
  });

  test('stays a still picture when the visitor prefers less motion', async ({ page }) => {
    await allowSoftwareWater(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-hero]')).not.toHaveAttribute('data-wet');
    await expect(page.locator('.hero-figure')).toBeVisible();
    await expect(page.locator('[data-gallery]')).not.toHaveAttribute('data-live');
  });

  test('prices start from a floor or are quoted, in each language and currency', async ({
    page,
  }) => {
    await page.goto('/#services');
    const services = page.locator('#services');
    await expect(services.getByText(/\$\s2\.500\.000\s*COP/)).toBeVisible();
    await expect(services.getByText('Por cotización', { exact: true })).toBeVisible();
    await page.goto('/en#services');
    await expect(page.locator('#services').getByText(/\$650\s*USD/)).toBeVisible();
    await expect(
      page.locator('#services').getByText('Custom quote', { exact: true }),
    ).toBeVisible();
  });
});

test.describe('home sections', () => {
  test('renders every section in order with real content', async ({ page }) => {
    await page.goto('/');
    const headings = page.locator('main h2');
    await expect(headings).toHaveText([
      'Proyectos',
      'Resultados',
      'Stack',
      'Servicios',
      'Sobre mí',
      'Hablemos',
    ]);
  });

  test('results show a figure and where it came from, and open the case behind it', async ({
    page,
  }) => {
    await page.goto('/#impact');
    const cards = page.locator('#impact li');
    await expect(cards).toHaveCount(8);
    const featured = cards.first();
    await expect(featured.getByRole('heading', { level: 3 })).toHaveText(
      'Cero vulnerabilidades graves en una auditoría externa',
    );
    await featured.getByRole('link').click();
    await expect(page).toHaveURL(/\/proyectos\/corporate-portal$/);
  });

  test('a header link lands its section right under the header', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The section links live in the desktop header');
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('link', { name: 'Stack' })
      .click();
    await expect(page).toHaveURL(/#capabilities$/);
    // The title sits below the 4rem header, not a quarter of the screen further down.
    const top = () =>
      page.evaluate(
        () => document.getElementById('capabilities-title')?.getBoundingClientRect().top,
      );
    await expect.poll(top).toBeGreaterThan(64);
    await expect.poll(top).toBeLessThan(160);
  });

  test('the header marks the section being read', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The section links live in the desktop header');
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Navegación principal' });
    await expect(nav.locator('[aria-current]')).toHaveCount(0);
    await nav.getByRole('link', { name: 'Servicios' }).click();
    await expect(nav.locator('[aria-current="location"]')).toHaveAttribute('href', '#services');
    // Going down, the header leaves; the first move up brings it back.
    await expect(page.locator('[data-site-header]')).toHaveAttribute('data-away', '');
    // Once the way there is over: a smooth scroll still going down would win over the wheel.
    await expect
      .poll(() => page.locator('#services').evaluate((el) => el.getBoundingClientRect().top))
      .toBeLessThan(160);
    await page.waitForFunction(
      () =>
        new Promise((resolve) => {
          const before = scrollY;
          setTimeout(() => {
            resolve(scrollY === before);
          }, 250);
        }),
    );
    await page.mouse.move(400, 400);
    await page.mouse.wheel(0, -80);
    await expect(page.locator('[data-site-header]')).not.toHaveAttribute('data-away');
    await nav.getByRole('link', { name: 'Contacto' }).click();
    await expect(nav.locator('[aria-current="location"]')).toHaveAttribute('href', '#contact');
  });

  test('the contact section offers email, LinkedIn and GitHub', async ({ page }) => {
    await page.goto('/#contact');
    const contact = page.locator('#contact');
    await expect(contact.getByRole('link', { name: /@/ })).toHaveAttribute('href', /^mailto:/);
    for (const name of [/LinkedIn/, /GitHub/]) {
      await expect(contact.getByRole('link', { name })).toHaveAttribute('target', '_blank');
    }
  });

  test('on a phone the links live in a sheet', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Wide screens show the links in the header');
    await page.goto('/');
    await page.getByRole('button', { name: 'Menú' }).click();
    const sheet = page.getByRole('dialog', { name: 'Navegación principal' });
    await expect(sheet).toBeVisible();
    await sheet.getByRole('link', { name: 'Servicios' }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/#services$/);
  });

  test('header links jump to their sections', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The section links live in the desktop header');
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('link', { name: 'Servicios' })
      .click();
    await expect(page).toHaveURL(/#services$/);
    await expect(page.getByRole('heading', { name: 'Servicios', exact: true })).toBeInViewport();
  });

  test('the stack lists each area with its technologies and loads its logos on approach', async ({
    page,
  }) => {
    await page.goto('/');
    const stack = page.locator('#capabilities');
    await expect(stack.getByRole('heading', { level: 3 })).toContainText([
      'Frontend',
      'Backend',
      'Datos y BI',
    ]);
    await expect(stack.getByRole('listitem').filter({ hasText: 'PostgreSQL' })).toBeVisible();
    await expect(stack.getByRole('link')).toHaveCount(0);
    // The sprite waits until the section comes near, so it is not part of the first load.
    const logo = stack.locator('use').first();
    await expect(logo).not.toHaveAttribute('href', /./);
    await stack.scrollIntoViewIfNeeded();
    await expect(logo).toHaveAttribute('href', /^\/tech-logos\.svg#[a-z0-9-]+$/);
  });
});

test.describe('projects', () => {
  test('are links with their screens, by area, in the order the author set', async ({ page }) => {
    await withoutWater(page);
    await page.goto('/#projects');
    const projects = page.locator('#projects');
    await expect(projects.getByRole('heading', { level: 3 })).toHaveText([
      'Full-stack',
      /Analítica/,
      'IA y automatización',
    ]);
    await expect(page.locator('#work-analytics li')).toHaveCount(5);
    await expect(page.locator('#work-automation li')).toHaveCount(4);
    await expect(page.locator('#work-full-stack .gallery-name')).toHaveText([
      /Foro/i,
      'Portal corporativo',
      /Bitácora/,
      /Telemetría/,
      /juancespedes\.dev|portafolio/i,
      /Hoja de vida/,
    ]);
    // The screenshots wait until the section is near.
    const shot = page.locator('#work-full-stack .gallery-shot img').first();
    await shot.scrollIntoViewIfNeeded();
    await expect(shot).toHaveAttribute('src', /\.avif$/);
  });

  test('a click on a project opens its case study', async ({ page }) => {
    await withoutWater(page);
    await page.goto('/#projects');
    await page.locator('[data-slug="plant-telemetry"] a').click();
    await expect(page).toHaveURL(/\/proyectos\/plant-telemetry$/);
    await expect(page.locator('.case-caption')).toContainText(
      'Telemetría de generación eléctrica en tiempo real',
    );
  });

  test.describe('as a flooded gallery', () => {
    // Small, because here the processor draws what a graphics card should.
    test.use({ viewport: { width: 640, height: 420 }, deviceScaleFactor: 1 });
    test.slow();

    const current = (page: Page) => page.locator('[data-gallery-item] [aria-current="true"]');

    test.beforeEach(async ({ page }) => {
      await allowSoftwareWater(page);
      await page.goto('/#work-full-stack');
      await expect(page.locator('[data-gallery]')).toHaveAttribute('data-live', '');
      await expect(current(page)).toHaveCount(1, { timeout: 30_000 });
    });

    test('scrolling walks along the screens and the door opens the one in front', async ({
      page,
    }) => {
      await page.locator('[data-gallery]').evaluate((root: HTMLElement) => {
        // Resting on the third project: each one takes an equal part of the scroll.
        const count = root.querySelectorAll('[data-gallery-item]').length;
        const top = root.getBoundingClientRect().top + scrollY;
        const span = root.offsetHeight - innerHeight;
        scrollTo({ top: top + (span * 2.18) / (count - 1), behavior: 'instant' });
      });
      await expect(current(page)).toHaveText(/Bitácora/, { timeout: 30_000 });
      await expect(page.locator('[data-gallery-door]')).toHaveAttribute(
        'href',
        /\/proyectos\/operations-logbook$/,
      );
    });

    test('the keyboard walks the same gallery and Enter opens the case', async ({ page }) => {
      const link = page.locator('[data-slug="corporate-portal"] a');
      await link.focus();
      await expect(link).toHaveAttribute('aria-current', 'true', { timeout: 30_000 });
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/proyectos\/corporate-portal$/, { timeout: 30_000 });
    });

    test('every line of the index is big enough to touch and only the area in front unfolds', async ({
      page,
    }) => {
      const lines = page.locator('[data-gallery-area], #work-full-stack [data-gallery-item] a');
      await expect(lines).toHaveCount(9);
      const heights = await lines.evaluateAll((all) =>
        all.map((line) => line.getBoundingClientRect().height),
      );
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(24);
      // The screen of this test is low: the other lists would reach the name.
      const folded = page.locator('#work-automation ol');
      expect((await folded.boundingBox())?.height).toBe(1);
    });

    test('an area of work opens on its first project', async ({ page }) => {
      await page.locator('[data-gallery-area="work-automation"]').click();
      await expect(page).toHaveURL(/#work-automation$/);
      await expect(page.locator('#work-automation li').first().locator('a')).toHaveAttribute(
        'aria-current',
        'true',
        { timeout: 30_000 },
      );
    });
  });
});

test.describe('contact form', () => {
  test('explains every problem and focuses the first invalid field', async ({ page }) => {
    const form = await openContactForm(page);
    await form.getByRole('button', { name: 'Enviar mensaje' }).click();

    await expect(form.getByRole('status')).toHaveText('Revisa los campos marcados.');
    await expect(form.getByText('Escribe tu nombre.')).toBeVisible();
    await expect(form.getByText('Escribe tu correo.')).toBeVisible();
    await expect(form.getByText('Necesito tu autorización para responderte.')).toBeVisible();
    await expect(form.getByLabel('Nombre')).toBeFocused();
    await expect(form.getByLabel('Nombre')).toHaveAttribute('aria-invalid', 'true');
  });

  test('sends a complete message end to end', async ({ page, browserName }) => {
    test.skip(
      browserName === 'webkit',
      'The Turnstile widget does not load in headless WebKit; covered on Chromium and mobile',
    );
    await useClientIp(page);
    const form = await openContactForm(page);
    // Turnstile test keys solve automatically; wait until the widget has produced a token.
    await expect(form.locator('input[name="cf-turnstile-response"]')).not.toHaveValue('', {
      timeout: 20_000,
    });

    await form.getByLabel('Nombre').fill('Prueba automatizada');
    await form.getByLabel('Correo electrónico').fill('prueba@example.com');
    await form
      .getByLabel('¿En qué te puedo ayudar?')
      .fill('Mensaje enviado por la suite end to end.');
    await form.getByRole('checkbox').check();
    await form.getByRole('button', { name: 'Enviar mensaje' }).click();

    await expect(form.getByRole('status')).toHaveText(/Gracias/);
    await expect(form.getByLabel('Nombre')).toHaveValue('');
  });

  test('the endpoint answers invalid JSON submissions with problem details', async ({
    request,
  }) => {
    const response = await request.post('/api/contact', {
      headers: { accept: 'application/json', 'cf-connecting-ip': uniqueIp() },
      data: { name: '', email: 'x', message: '', consent: 'false', 'cf-turnstile-response': 't' },
    });
    expect(response.status()).toBe(400);
    expect(response.headers()['content-type']).toBe('application/problem+json');
    expect((await response.json()) as unknown).toMatchObject({
      status: 400,
      errors: expect.arrayContaining([{ field: 'email', code: 'invalid-email' }]),
    });
  });

  test('a post without JavaScript comes back to the contact section', async ({ request }) => {
    const response = await request.post('/api/contact', {
      form: {
        name: 'Ana',
        email: 'ana@example.com',
        message: 'Sin JavaScript, sin token.',
        consent: 'on',
      },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(303);
    expect(response.headers().location).toBe('/?contact=error#contact');
  });

  test('the privacy notice linked from the form exists', async ({ page }) => {
    await page.goto('/#contact');
    await page.locator('#contact form').getByRole('link', { name: 'aviso de privacidad' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aviso de privacidad');
  });
});
