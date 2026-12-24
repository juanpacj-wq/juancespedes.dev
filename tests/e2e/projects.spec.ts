import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import { allowSoftwareWater, withoutWater } from '../support/water';

/** Every project folder in content/ must have a page; a new project is covered automatically. */
const PROJECTS_DIR = join(process.cwd(), 'content', 'projects');
const SLUGS = readdirSync(PROJECTS_DIR).filter((name) =>
  statSync(join(PROJECTS_DIR, name)).isDirectory(),
);

/** A project with real screenshots gets a "solution" chapter right after the problem. */
const IMAGES_DIR = join(process.cwd(), 'src', 'assets', 'projects');
const hasScreenshots = (slug: string) => {
  try {
    return readdirSync(join(IMAGES_DIR, slug)).some((name) =>
      /^(?:gallery|mobile)-\d+\.(?:avif|webp|png|jpe?g)$/.test(name),
    );
  } catch {
    return false;
  }
};
const withSolution = (sections: readonly string[], solution: string, slug: string) =>
  hasScreenshots(slug) ? [...sections.slice(0, 2), solution, ...sections.slice(2)] : [...sections];

/** A report has its own chapters: the questions it answers, the live replica, screenshots, stack. */
const isReport = (slug: string) =>
  /^kind: report$/m.test(readFileSync(join(PROJECTS_DIR, slug, 'es.mdx'), 'utf8'));

const TEMPLATE = {
  es: {
    path: (slug: string) => `/proyectos/${slug}`,
    sections: [
      'En resumen',
      'El problema',
      'Mi rol',
      'Restricciones',
      'Decisiones',
      'Arquitectura',
      'Resultados',
      'Qué haría distinto',
      'Tecnologías',
    ],
    solution: 'La solución',
    report: ['Preguntas que responde', 'Pruébalo en vivo'],
    stack: 'Tecnologías',
    diagram: 'Diagrama de arquitectura',
    source: 'Fuente:',
  },
  en: {
    path: (slug: string) => `/en/projects/${slug}`,
    sections: [
      'At a glance',
      'The problem',
      'My role',
      'Constraints',
      'Decisions',
      'Architecture',
      'Results',
      'What I would do differently',
      'Technologies',
    ],
    solution: 'The solution',
    report: ['Questions it answers', 'Try it live'],
    stack: 'Technologies',
    diagram: 'Architecture diagram',
    source: 'Source:',
  },
} as const;

test.describe('project pages', () => {
  for (const [locale, template] of Object.entries(TEMPLATE)) {
    for (const slug of SLUGS) {
      const report = isReport(slug);
      test(`${template.path(slug)} follows the ${report ? 'report' : 'case-study'} template`, async ({
        page,
      }) => {
        const response = await page.goto(template.path(slug));
        expect(response?.status()).toBe(200);

        await expect(page.locator('html')).toHaveAttribute('lang', locale);
        await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty();
        await expect(page.locator('main section[data-chapter] h2')).toHaveText(
          report
            ? [
                ...template.report,
                ...(hasScreenshots(slug) ? [template.solution] : []),
                template.stack,
              ]
            : withSolution(template.sections, template.solution, slug),
        );
        if (!report) await expect(page.getByRole('list', { name: template.diagram })).toBeVisible();
        // Metric sources are listed in a case study's results; other kinds show two figures in the hero.
        if (!report) await expect(page.getByText(template.source).first()).toBeVisible();
        await expect(page).toHaveTitle(/\| Juan Céspedes$/);
      });
    }
  }

  test('the problem is told in plain words, with what changed for the people involved', async ({
    page,
  }) => {
    await page.goto('/proyectos/operations-logbook');
    const problem = page.locator('#problem');
    await expect(problem.getByText('Antes:').first()).toBeAttached();
    await expect(
      problem.getByText(
        'El reporte se genera desde los datos, con el formato de la plantilla oficial.',
      ),
    ).toBeVisible();
    await expect(page.locator('#problem .case-hook')).toContainText('copiando celdas a mano');
  });

  test('the chapter nav appears after the hero and follows the chapter being read', async ({
    page,
  }) => {
    await page.goto('/proyectos/operations-logbook');
    const nav = page.getByRole('navigation', { name: 'Secciones del caso' });
    await expect(nav.getByRole('link', { name: 'Decisiones' })).toBeHidden();

    // The chapters take their place once their own styles arrive.
    await expect(page.locator('[data-chapters-ready]')).toHaveCount(1);
    await page.locator('#decisions').scrollIntoViewIfNeeded();
    const decisions = nav.getByRole('link', { name: 'Decisiones' });
    await expect(decisions).toBeVisible();
    await expect(decisions).toHaveAttribute('aria-current', 'true');

    await nav.getByRole('link', { name: 'Arquitectura' }).click();
    await expect(page).toHaveURL(/#architecture$/);
  });

  test('the diagram draws a wire per flow and the steps light one flow at a time', async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name === 'mobile',
      'wires are drawn only when layers sit side by side',
    );
    await page.goto('/proyectos/operations-logbook');
    await page.locator('.arch-stage').scrollIntoViewIfNeeded();
    const flows = page.locator('#architecture [data-flow]');
    await expect(page.locator('.wire')).toHaveCount(await flows.count());

    await page.getByRole('button', { name: 'Paso siguiente' }).click();
    await expect(flows.first()).toHaveAttribute('data-on', '');
    await expect(page.locator('[data-node="operator-app"]')).toHaveAttribute('data-on', '');
    await expect(page.locator('[data-node="identity"]')).not.toHaveAttribute('data-on', '');
  });

  test('the solution shows real screenshots with captions, tabs and an enlarged view', async ({
    page,
  }) => {
    // The page scrolls smoothly (scroll-behavior), so every scroll Playwright makes before a click
    // is animated and, on a slow WebKit, the target is still moving ("not stable"); the gallery's
    // auto-advance moves the row as well. Reduced motion keeps the tabs and the enlarged view.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/proyectos/corporate-portal');
    const solution = page.locator('#solution');
    await solution.scrollIntoViewIfNeeded();
    const slides = solution.locator('[data-slide]');
    await expect(slides).toHaveCount(3);
    // Every screenshot says what it shows: the caption is also its text alternative.
    for (const image of await solution.locator('[data-slide] img').all()) {
      await expect(image).not.toHaveAttribute('alt', '');
    }

    const tabs = solution.locator('[data-go]');
    await tabs.nth(2).click();
    await expect(tabs.nth(2)).toHaveAttribute('aria-current', 'true');

    await solution.locator('[data-zoom]').first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('[data-lightbox-caption]')).toContainText('Transparencia');
    await dialog.getByRole('button', { name: 'Imagen siguiente' }).click();
    await expect(dialog.locator('[data-lightbox-caption]')).toContainText('regulatoria');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test.describe('on a 2x screen', () => {
    test.use({ deviceScaleFactor: 2 });

    test('a responsive product shows itself on phones and a tablet, sharp on a 2x screen', async ({
      page,
    }) => {
      await page.goto('/proyectos/event-platform');
      const screens = page.locator('.devices');
      await screens.scrollIntoViewIfNeeded();
      await expect(
        screens.getByRole('heading', { name: 'Se adapta a cada pantalla' }),
      ).toBeVisible();
      await expect(screens).toContainText('responsive');
      const devices = screens.getByRole('list', { name: 'Capturas en teléfono y tableta' });
      await expect(devices.getByRole('listitem')).toHaveCount(4);
      await expect(devices.locator('.screen--tablet')).toHaveCount(1);
      for (const image of await devices.locator('img[data-deferred]').all()) {
        await expect(image).not.toHaveAttribute('alt', '');
        // The file has at least twice the pixels of the box it fills: no enlarged, blurred capture.
        await expect
          .poll(() =>
            image.evaluate(async (img: HTMLImageElement) => {
              if (!img.complete || !img.currentSrc) return 0;
              // naturalWidth is corrected by the srcset density; a plain copy gives the file's.
              const file = new Image();
              file.src = img.currentSrc;
              await file.decode();
              return file.naturalWidth / img.clientWidth;
            }),
          )
          .toBeGreaterThanOrEqual(2);
      }
    });
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('a case reads complete: screen, name, chapters and technologies', async ({ page }) => {
      await page.goto('/proyectos/invoice-etl-rescue');
      await expect(page.locator('.case-screen img')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('#decisions h3').first()).toBeVisible();
      const stack = page.getByRole('list', { name: 'Tecnologías' });
      await expect(stack.getByRole('listitem').filter({ hasText: 'Python' })).toBeVisible();
    });
  });

  test('a project on the home page opens its page', async ({ page }) => {
    await withoutWater(page);
    await page.goto('/#work-automation');
    await page.locator('[data-slug="invoice-etl-rescue"] a').click();
    await expect(page).toHaveURL(/\/proyectos\/invoice-etl-rescue$/);
    await expect(page.locator('.case-caption')).toContainText(
      'Rescate de un ETL de facturación electrónica que perdía facturas sin reportar error',
    );
  });

  test('previous and next links walk the projects in display order', async ({ page }) => {
    await page.goto('/proyectos/event-platform');
    const more = page.getByRole('navigation', { name: 'Más proyectos' });
    // The first project has nothing before it.
    await expect(more.getByRole('link', { name: /Anterior/ })).toHaveCount(0);

    await more.getByRole('link', { name: /Portal corporativo/ }).click();
    await expect(page).toHaveURL(/\/proyectos\/corporate-portal$/);
    await page
      .getByRole('navigation', { name: 'Más proyectos' })
      .getByRole('link', { name: /Anterior/ })
      .click();
    await expect(page).toHaveURL(/\/proyectos\/event-platform$/);
  });

  test('the header menu lists the projects by area and opens an area', async ({
    page,
    isMobile,
  }) => {
    test.skip(
      isMobile,
      'Phones reach the areas from the list; the header menu is for wide screens',
    );
    await page.goto('/proyectos/plant-telemetry');
    const toggle = page.getByRole('button', { name: 'Abrir los proyectos por área' });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const menu = page.getByRole('region', { name: 'Proyectos por área' });
    await expect(menu.getByRole('link', { name: /Cuadro de mando/ })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.click();
    await menu.getByRole('link', { name: /Analítica/ }).click();
    await expect(page).toHaveURL(/\/#work-analytics$/);
    await expect(page.locator('#work-analytics')).toBeInViewport();
  });

  test('the logo leads home from any page, in its language', async ({ page }) => {
    await page.goto('/proyectos/plant-telemetry');
    await page.getByRole('banner').getByRole('link', { name: 'juancespedes.dev' }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/en/projects/plant-telemetry');
    await page.getByRole('banner').getByRole('link', { name: 'juancespedes.dev' }).click();
    await expect(page).toHaveURL(/\/en$/);
  });

  test('the back link returns to the project list', async ({ page }) => {
    await page.goto('/proyectos/linkedin-pilot');
    await page.getByRole('link', { name: 'Todos los proyectos' }).click();
    await expect(page).toHaveURL(/\/#projects$/);
  });

  test('public links open outside and anonymized cases say so', async ({ page }) => {
    await page.goto('/proyectos/linkedin-pilot');
    const repo = page.getByRole('link', { name: /Código en GitHub/ });
    await expect(repo).toHaveAttribute('href', 'https://github.com/juanpacj-wq/linkedin-mcp');
    await expect(repo).toHaveAttribute('target', '_blank');

    await page.goto('/proyectos/plant-telemetry');
    await expect(page.getByText(/Sistema interno: el código es privado/)).toBeVisible();
  });

  test('a live report loads Power BI only when the visitor asks for it', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.route('https://app.powerbi.com/**', (route) => route.fulfill({ body: '' }));
    await page.goto('/proyectos/rainfall-monitoring');

    const facade = page.locator('[data-live-report]');
    await expect(facade).toHaveAttribute('href', /^https:\/\/app\.powerbi\.com\/view\?r=/);
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(requests.filter((url) => new URL(url).hostname === 'app.powerbi.com')).toEqual([]);

    await facade.click();
    const frame = page.locator('[data-live-report-stage] iframe');
    await expect(frame).toHaveAttribute('src', /^https:\/\/app\.powerbi\.com\/view\?r=/);
    await expect(frame).toHaveAttribute('title', /.+/);
  });
});

test.describe('not found', () => {
  test('an unknown address answers 404 with a way home', async ({ page }) => {
    const response = await page.goto('/proyectos/no-existe');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página no existe');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await page.getByRole('link', { name: 'Volver al inicio' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test('the 404 keeps its picture out of the accessibility tree, with or without water', async ({
    page,
    browserName,
  }) => {
    await page.goto('/proyectos/no-existe');
    await expect(page.locator('.lost .case-screen img')).toHaveAttribute('alt', '');
    await expect(page.locator('.lost canvas')).toHaveAttribute('aria-hidden', 'true');
    if (browserName === 'webkit') return;
    await allowSoftwareWater(page);
    await page.setViewportSize({ width: 640, height: 420 });
    await page.reload();
    await expect(page.locator('[data-case-hero]')).toHaveAttribute('data-live', '', {
      timeout: 30_000,
    });
  });
});
