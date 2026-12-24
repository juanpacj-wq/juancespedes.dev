import {
  bindTexture,
  createProgram,
  createTarget,
  dropTarget,
  emptyTexture,
  openContext,
  uploadTexture,
  type Program,
  type Target,
} from './gl';
import { FULLSCREEN, LENS, PLANE, PLANE_VERTEX, STEP, WATER } from './shaders';

/**
 * A pool of still water with pictures standing in it, drawn on one canvas. The scenes of the site
 * (the painting on the home page, the projects, a case study's cover) are the same pool with
 * different pictures and a different camera; each scene moves its own values and asks for frames.
 *
 * Lengths are in screen heights. The projection is explained in shaders.ts.
 */

export type Rgb = readonly [number, number, number];

/** A picture standing in the water, facing the camera. */
export interface Plane {
  picture: WebGLTexture | null;
  /** Depth in red and silhouette in green, for a painting that is lit and seen from below. */
  relief: WebGLTexture | null;
  x: number;
  z: number;
  width: number;
  height: number;
  /** How much of the height is under water, 0 to 1. */
  sink: number;
  light: number;
  deep: number;
  soft: number;
}

export interface Drop {
  /** On the screen, in pixels of the canvas box. */
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly force: number;
}

export interface Palette {
  readonly ground: Rgb;
  readonly tint: Rgb;
  readonly ink: Rgb;
  readonly code: Rgb;
  readonly glint: Rgb;
  readonly shallow: Rgb;
  readonly shadow: Rgb;
}

const STEP_MS = 1000 / 120;
const MAX_PIXELS = 3_600_000;
const GLYPHS = ' .·:-~=+*<>/\\{}[]()#%&@';

/** A CSS colour as numbers for the shaders, so the pool is painted with the design tokens. */
export const cssColor = (element: Element, token: string): Rgb => {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const value = getComputedStyle(element).getPropertyValue(token).trim();
  if (!probe || !value) return [0, 0, 0];
  probe.fillStyle = value;
  probe.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
};

/** The characters of the code under the reflection, from the lightest to the densest. */
const glyphAtlas = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  const width = 32;
  const height = 56;
  canvas.width = width * GLYPHS.length;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) {
    context.font = `44px 'Fragment Mono', monospace`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = 'white';
    Array.from(GLYPHS).forEach((glyph, index) => {
      context.fillText(glyph, width * (index + 0.5), height * 0.52);
    });
  }
  return canvas;
};

export class Pool {
  readonly planes: Plane[] = [];
  /** Where the horizon sits, from the top; how high the camera stands; where it is; the base line
      of the picture in front. */
  camera = { horizon: 0.36, lens: 0.24, x: 0, z: 0, base: 0.6 };
  look: readonly [number, number] = [0, 0];
  lamp: readonly [number, number, number] = [0.3, 0.2, 0];
  dive = 0;
  push = 0;
  /** How fast a reflection weakens with height, how strong it starts, and how restless it is. */
  dim = 1.1;
  mirrored = 1;
  swell = 1;
  /** The picture whose contact with the water catches the light, and how much. */
  front: Plane | null = null;
  contact = 0;
  grain = 0.05;
  /** The circle of light that opens from the first drop: 0 is dark, 1 the whole picture. */
  reveal = 1;
  revealFrom: readonly [number, number] = [0.5, 0.6];
  inkOn = 1;
  palette: Palette;
  aspect = 1.6;
  /** How far past the picture in front the water keeps moving. */
  reach = 1.35;
  /** Moves the scene; called once per frame with seconds since the start and the elapsed time. */
  onFrame: ((time: number, elapsed: number) => void) | null = null;

  private readonly gl: WebGL2RenderingContext;
  private readonly step: Program;
  private readonly plane: Program;
  private readonly water: Program;
  private readonly lens: Program;
  private readonly glyphs: WebGLTexture;
  private readonly ink: WebGLTexture;
  private readonly blank: WebGLTexture;
  private state: [Target, Target] | null = null;
  private mirror: Target | null = null;
  private scene: Target | null = null;
  private region: readonly [number, number, number, number] = [-1, 0.3, 2, 1];
  private drops: number[] = [];
  private frame = 0;
  private last = 0;
  private debt = 0;
  private started = 0;
  private quality = 1;
  private slow = 0;
  private running = false;
  private readonly from = { x: 0, z: 0 };

  static mount(canvas: HTMLCanvasElement, palette: Palette): Pool | null {
    const gl = openContext(canvas);
    return gl ? new Pool(canvas, gl, palette) : null;
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    gl: WebGL2RenderingContext,
    palette: Palette,
  ) {
    this.gl = gl;
    this.palette = palette;
    this.step = createProgram(gl, FULLSCREEN, STEP);
    this.plane = createProgram(gl, PLANE_VERTEX, PLANE);
    this.water = createProgram(gl, FULLSCREEN, WATER);
    this.lens = createProgram(gl, FULLSCREEN, LENS);
    this.glyphs = uploadTexture(gl, glyphAtlas());
    this.ink = emptyTexture(gl);
    this.blank = emptyTexture(gl);
    gl.bindVertexArray(gl.createVertexArray());
    // A phone may take the context back; the picture under the canvas is still there.
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.stop();
      delete canvas.dataset.live;
    });
    this.resize();
  }

  upload(source: TexImageSource): WebGLTexture {
    return uploadTexture(this.gl, source);
  }

  /** Letters lying on the water: a canvas the size of the pool, of which only the alpha counts. */
  write(source: HTMLCanvasElement): void {
    uploadTexture(this.gl, source, this.ink);
  }

  get size(): { width: number; height: number; scale: number } {
    const { width, height } = this.canvas;
    return { width, height, scale: width / Math.max(1, this.canvas.clientWidth) };
  }

  resize(): void {
    const { canvas, gl } = this;
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const wanted = Math.min(devicePixelRatio || 1, 2) * this.quality;
    const scale = Math.min(wanted, Math.sqrt(MAX_PIXELS / (width * height)));
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    this.aspect = width / height;
    if (this.scene && canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    for (const target of [this.mirror, this.scene]) if (target) dropTarget(gl, target);
    this.mirror = createTarget(gl, w, h);
    this.scene = createTarget(gl, w, h);
    this.fit();
  }

  /** The part of the water the simulation covers: what the camera sees, and a little more. */
  fit(): void {
    const { gl, camera, aspect } = this;
    const near = camera.lens / Math.max(0.05, 1 - camera.horizon);
    const far = Math.max(
      near + 0.1,
      (camera.lens / Math.max(0.02, camera.base - camera.horizon)) * this.reach,
    );
    const half = (aspect / 2) * far * 1.02;
    this.region = [-half, near * 0.92, half * 2, far - near * 0.92];
    const across = aspect < 1 ? 256 : 420;
    const deep = Math.round(
      Math.min(320, Math.max(96, (across * this.region[3]) / this.region[2])),
    );
    const current = this.state?.[0];
    if (current?.width === across && current.height === deep) return;
    for (const target of this.state ?? []) dropTarget(gl, target);
    this.state = [createTarget(gl, across, deep, true), createTarget(gl, across, deep, true)];
  }

  /** Disturbs the water where the screen shows it; above the horizon there is no water. */
  drop({ x, y, radius, force }: Drop): void {
    if (this.drops.length >= 32) return;
    const height = Math.max(1, this.canvas.clientHeight);
    const s = y / height - this.camera.horizon;
    if (s < 0.02) return;
    const z = this.camera.lens / s;
    const at = (x / height - this.aspect / 2) * z;
    const [left, near, width, deep] = this.region;
    this.drops.push((at - left) / width, (z - near) / deep, radius, force);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frame);
  }

  private readonly tick = (now: number): void => {
    if (!this.running) return;
    this.frame = requestAnimationFrame(this.tick);
    if (!this.started) this.started = now;
    const elapsed = this.last ? Math.min(now - this.last, 100) : 16;
    this.last = now;
    this.watchSpeed(elapsed);
    const time = (now - this.started) / 1000;
    this.onFrame?.(time, elapsed / 1000);
    this.advance(elapsed);
    this.draw(time);
    this.canvas.dataset.live = '';
  };

  /** A machine that cannot keep up gets fewer pixels, never fewer frames. */
  private watchSpeed(elapsed: number): void {
    this.slow = elapsed > 24 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow < 30 || this.quality <= 0.5) return;
    this.slow = 0;
    this.quality *= 0.8;
    this.resize();
    this.onQuality?.();
  }

  /** The canvas changed size on its own; whatever was drawn to its size needs drawing again. */
  onQuality: (() => void) | null = null;

  private advance(elapsed: number): void {
    const { gl, step } = this;
    if (!this.state) return;
    // The water belongs to the place, not to the camera: when the camera moves, the waves stay.
    const shift = [
      (this.camera.x - this.from.x) / this.region[2],
      (this.camera.z - this.from.z) / this.region[3],
    ] as const;
    if (this.debt + elapsed >= STEP_MS) {
      this.from.x = this.camera.x;
      this.from.z = this.camera.z;
    }
    let moved = false;
    this.debt = Math.min(this.debt + elapsed, STEP_MS * 6);
    gl.useProgram(step.handle);
    gl.disable(gl.BLEND);
    while (this.debt >= STEP_MS) {
      this.debt -= STEP_MS;
      const pair: readonly [Target, Target] = this.state;
      const [from, to] = pair;
      const batch = this.drops.splice(0, 32);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.buffer);
      gl.viewport(0, 0, to.width, to.height);
      bindTexture(gl, step, 'uState', 0, from.texture);
      gl.uniform2f(step.at('uTexel'), 1 / to.width, 1 / to.height);
      gl.uniform2f(step.at('uShift'), moved ? 0 : shift[0], moved ? 0 : shift[1]);
      moved = true;
      gl.uniform2f(step.at('uSize'), this.region[2], this.region[3]);
      gl.uniform1i(step.at('uCount'), batch.length / 4);
      if (batch.length > 0) gl.uniform4fv(step.at('uDrops'), batch);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.state = [to, from];
    }
  }

  /** The rectangle a plane takes on the screen: left, base, width and height. */
  place(plane: Plane): readonly [number, number, number, number] {
    const { camera } = this;
    const near = 1 / (plane.z - camera.z);
    return [
      this.aspect / 2 + (plane.x - plane.width / 2 - camera.x) * near,
      camera.horizon + camera.lens * near,
      plane.width * near,
      plane.height * near,
    ];
  }

  private drawPlanes(mirror: boolean): void {
    const { gl, plane: program } = this;
    gl.useProgram(program.handle);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(program.at('uView'), this.aspect, 1);
    gl.uniform1f(program.at('uMirror'), mirror ? 1 : 0);
    gl.uniform1f(program.at('uDim'), mirror ? this.dim : 0);
    gl.uniform2f(program.at('uLook'), this.look[0], mirror ? -this.look[1] : this.look[1]);
    gl.uniform3f(program.at('uLamp'), ...this.lamp);
    gl.uniform3f(program.at('uReveal'), this.revealFrom[0], this.revealFrom[1], this.reveal);
    const order = [...this.planes].sort((a, b) => b.z - a.z);
    for (const plane of order) {
      if (
        !plane.picture ||
        plane.z - this.camera.z < 0.05 ||
        plane.sink >= 1 ||
        plane.light <= 0.003
      )
        continue;
      const rect = this.place(plane);
      if (rect[0] > this.aspect || rect[0] + rect[2] < 0) continue;
      bindTexture(gl, program, 'uPicture', 0, plane.picture);
      bindTexture(gl, program, 'uRelief', 1, plane.relief ?? this.blank);
      gl.uniform4f(program.at('uRect'), ...rect);
      gl.uniform1f(program.at('uSink'), plane.sink);
      gl.uniform1f(program.at('uLight'), plane.light * (mirror ? this.mirrored : 1));
      gl.uniform1f(program.at('uDeep'), plane.relief ? plane.deep : 0);
      gl.uniform1f(program.at('uSoft'), plane.soft);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.BLEND);
  }

  private draw(time: number): void {
    const { gl, water, lens, mirror, scene, state, camera, palette, aspect } = this;
    if (!mirror || !scene || !state) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, mirror.buffer);
    gl.viewport(0, 0, mirror.width, mirror.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.drawPlanes(true);

    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.buffer);
    gl.useProgram(water.handle);
    bindTexture(gl, water, 'uMirrorImage', 0, mirror.texture);
    bindTexture(gl, water, 'uState', 1, state[0].texture);
    bindTexture(gl, water, 'uInk', 2, this.ink);
    bindTexture(gl, water, 'uGlyphs', 3, this.glyphs);
    const cell = Math.max(9, Math.min(13, this.canvas.clientWidth / 130));
    gl.uniform2f(water.at('uView'), aspect, 1);
    gl.uniform2f(water.at('uPixels'), this.canvas.clientWidth, this.canvas.clientHeight);
    gl.uniform2f(water.at('uTexel'), 1 / state[0].width, 1 / state[0].height);
    gl.uniform2f(water.at('uLens'), camera.lens, camera.horizon);
    gl.uniform4f(water.at('uRegion'), ...this.region);
    gl.uniform4f(water.at('uCell'), cell, cell * 1.75, GLYPHS.length, camera.base);
    gl.uniform1f(water.at('uTime'), time);
    gl.uniform2f(water.at('uPlace'), camera.x, camera.z);
    const front = this.front ? this.place(this.front) : ([0, 0, 0, 0] as const);
    gl.uniform4f(water.at('uFront'), front[0], front[1], front[2], this.front ? this.contact : 0);
    gl.uniform1f(water.at('uSwell'), this.swell);
    gl.uniform1f(water.at('uInkOn'), this.inkOn);
    gl.uniform3f(water.at('uGround'), ...palette.ground);
    gl.uniform3f(water.at('uTint'), ...palette.tint);
    gl.uniform3f(water.at('uInkColor'), ...palette.ink);
    gl.uniform3f(water.at('uCode'), ...palette.code);
    gl.uniform3f(water.at('uGlint'), ...palette.glint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.drawPlanes(false);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(lens.handle);
    const first = this.planes[0];
    bindTexture(gl, lens, 'uScene', 0, scene.texture);
    bindTexture(gl, lens, 'uRelief', 1, first?.relief ?? this.blank);
    const rect = first ? this.place(first) : ([0, 0, 1, 1] as const);
    gl.uniform4f(lens.at('uFigure'), rect[0], rect[1] - rect[3], rect[2], rect[3]);
    gl.uniform2f(lens.at('uView'), aspect, 1);
    gl.uniform1f(lens.at('uTime'), time);
    gl.uniform1f(lens.at('uDive'), this.dive);
    gl.uniform1f(lens.at('uPush'), this.push);
    gl.uniform1f(lens.at('uGrain'), this.grain);
    gl.uniform3f(lens.at('uShallow'), ...palette.shallow);
    gl.uniform3f(lens.at('uShadow'), ...palette.shadow);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
