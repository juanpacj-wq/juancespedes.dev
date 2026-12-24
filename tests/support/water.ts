import type { Page } from '@playwright/test';

/**
 * The site draws its water only where a graphics card does it (src/ui/pool/gl.ts). Test machines
 * have none, so they get the still pages; a test about the water hides that it is software.
 */
export const allowSoftwareWater = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const canvas = HTMLCanvasElement.prototype as {
      getContext: (this: HTMLCanvasElement, type: string, options?: object) => unknown;
    };
    const getContext = canvas.getContext;
    canvas.getContext = function (type, options) {
      if (type !== 'webgl2') return getContext.call(this, type, options);
      return getContext.call(this, type, { ...options, failIfMajorPerformanceCaveat: false });
    };
    const gl = WebGL2RenderingContext.prototype as {
      getParameter: (this: WebGL2RenderingContext, name: number) => unknown;
    };
    const getParameter = gl.getParameter;
    const UNMASKED_RENDERER = 0x9246;
    gl.getParameter = function (name) {
      return name === UNMASKED_RENDERER ? 'test' : getParameter.call(this, name);
    };
  });
};

/**
 * The still page in every browser: some hide what draws (WebKit always says it has a graphics
 * card), so a test about the page without water asks for it.
 */
export const withoutWater = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const canvas = HTMLCanvasElement.prototype as {
      getContext: (this: HTMLCanvasElement, type: string, options?: object) => unknown;
    };
    const getContext = canvas.getContext;
    canvas.getContext = function (type, options) {
      return type === 'webgl2' ? null : getContext.call(this, type, options);
    };
  });
};
