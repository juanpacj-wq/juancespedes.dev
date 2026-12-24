/**
 * The few WebGL2 calls the pool needs, with no library: compile a program, make a render target,
 * upload an image. Everything here is plumbing; the picture is in shaders.ts and pool.ts.
 */

export interface Program {
  readonly handle: WebGLProgram;
  /** Location of a uniform, looked up once. */
  readonly at: (name: string) => WebGLUniformLocation | null;
}

export interface Target {
  readonly texture: WebGLTexture;
  readonly buffer: WebGLFramebuffer;
  readonly width: number;
  readonly height: number;
}

/** The renderers that draw with the processor; some browsers do not report them as a caveat. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/**
 * A WebGL2 context, or null where the browser would draw it in software: there the still picture
 * reads better than a slow one, and nothing else of the page waits for it.
 */
export const openContext = (canvas: HTMLCanvasElement): WebGL2RenderingContext | null => {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    failIfMajorPerformanceCaveat: true,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer: unknown = gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  // Half-float targets carry the height of the water; without them there is no pool.
  if (SOFTWARE.test(String(renderer)) || !gl.getExtension('EXT_color_buffer_float')) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
  return gl;
};

const compile = (gl: WebGL2RenderingContext, type: number, source: string): WebGLShader => {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('pool: no shader');
  gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
  gl.compileShader(shader);
  return shader;
};

export const createProgram = (
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
): Program => {
  const handle = gl.createProgram();
  gl.attachShader(handle, compile(gl, gl.VERTEX_SHADER, vertex));
  const shader = compile(gl, gl.FRAGMENT_SHADER, fragment);
  gl.attachShader(handle, shader);
  gl.linkProgram(handle);
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    throw new Error(`pool: ${gl.getShaderInfoLog(shader) ?? gl.getProgramInfoLog(handle) ?? ''}`);
  }
  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    handle,
    at: (name) => {
      const known = cache.get(name);
      if (known !== undefined) return known;
      const location = gl.getUniformLocation(handle, name);
      cache.set(name, location);
      return location;
    },
  };
};

const setFilter = (gl: WebGL2RenderingContext, min: number): void => {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
};

export const createTarget = (
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  half = false,
): Target => {
  const texture = gl.createTexture();
  const buffer = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  if (half) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
  } else {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }
  setFilter(gl, gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { texture, buffer, width, height };
};

export const dropTarget = (gl: WebGL2RenderingContext, target: Target): void => {
  gl.deleteTexture(target.texture);
  gl.deleteFramebuffer(target.buffer);
};

/** Uploads a picture (or a canvas) with mipmaps, so it stays clean when it is drawn small. */
export const uploadTexture = (
  gl: WebGL2RenderingContext,
  source: TexImageSource,
  into: WebGLTexture = gl.createTexture(),
): WebGLTexture => {
  gl.bindTexture(gl.TEXTURE_2D, into);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  setFilter(gl, gl.LINEAR_MIPMAP_LINEAR);
  return into;
};

/** One transparent pixel: what a sampler reads until its picture arrives. */
export const emptyTexture = (gl: WebGL2RenderingContext): WebGLTexture => {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0, 0, 0, 0]),
  );
  setFilter(gl, gl.LINEAR);
  return texture;
};

export const bindTexture = (
  gl: WebGL2RenderingContext,
  program: Program,
  name: string,
  unit: number,
  texture: WebGLTexture,
): void => {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(program.at(name), unit);
};

/** Decodes an image off the main thread, ready to upload. */
export const loadImage = async (src: string): Promise<HTMLImageElement> => {
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  await image.decode();
  return image;
};
