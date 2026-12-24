/*
 * The pool, in GLSL.
 *
 * One camera for every scene: it stands `uLens.x` above the water and looks straight ahead, with
 * the lens shifted like an architect's camera, so the horizon can sit anywhere on the screen and
 * upright things stay upright. Lengths are in screen heights. A point of the water `s` screen
 * heights under the horizon is at depth `lens / s`, and a picture standing in the water at depth
 * `z` reflects around its own base line. That is the whole projection.
 */

export const FULLSCREEN = `
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * The surface: r is its height, g its speed, b how recently it was disturbed. The disturbance
 * outlives the wave: where it is high the reflection shows what it is made of.
 */
export const STEP = `
in vec2 vUv;
out vec4 color;
uniform sampler2D uState;
uniform vec2 uTexel;
uniform vec2 uShift;
uniform vec2 uSize;
uniform vec4 uDrops[8];
uniform int uCount;
void main() {
  vec2 uv = vUv + uShift;
  vec4 s = texture(uState, uv);
  vec2 e = uTexel;
  float side = texture(uState, uv + vec2(e.x, 0.0)).r + texture(uState, uv - vec2(e.x, 0.0)).r
    + texture(uState, uv + vec2(0.0, e.y)).r + texture(uState, uv - vec2(0.0, e.y)).r;
  float diagonal = texture(uState, uv + e).r + texture(uState, uv - e).r
    + texture(uState, uv + vec2(e.x, -e.y)).r + texture(uState, uv + vec2(-e.x, e.y)).r;
  float speed = (s.g + (side * 0.2 + diagonal * 0.05 - s.r) * 0.95) * 0.9935;
  float height = s.r;
  for (int i = 0; i < 8; i++) {
    if (i >= uCount) break;
    vec2 d = (vUv - uDrops[i].xy) * uSize;
    speed += exp(-dot(d, d) / (uDrops[i].z * uDrops[i].z)) * uDrops[i].w;
  }
  height = (height + speed) * 0.9985;
  // The rim absorbs what reaches it, so no wave comes back from the edge of the screen.
  vec2 rim = smoothstep(vec2(0.0), vec2(0.06), vUv) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - vUv);
  float calm = mix(0.9, 1.0, rim.x * rim.y);
  float stir = smoothstep(0.0035, 0.022, abs(speed));
  color = vec4(height * calm, speed * calm, max(s.b * 0.9938, stir), 1.0);
}`;

/** A picture standing in the water, or its mirror image under it (uMirror). */
export const PLANE_VERTEX = `
uniform vec4 uRect;
uniform vec2 uView;
uniform float uMirror;
out vec2 vUv;
out vec2 vAt;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vUv = q;
  vec2 at = vec2(uRect.x + q.x * uRect.z, uRect.y - q.y * uRect.w);
  float base = uRect.y;
  vAt = at;
  if (uMirror > 0.5) at.y = 2.0 * base - at.y;
  vec2 clip = vec2(at.x / uView.x, at.y) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

/**
 * vUv.y runs from the base up. A picture that has sunk shows only what is above the water: its
 * rectangle keeps its base on the line and uSink moves the picture down inside it.
 */
export const PLANE = `
in vec2 vUv;
in vec2 vAt;
out vec4 color;
uniform sampler2D uPicture;
uniform sampler2D uRelief;
uniform vec4 uRect;
uniform vec2 uLook;
uniform vec3 uLamp;
uniform float uSink;
uniform float uLight;
uniform float uDeep;
uniform float uSoft;
uniform float uDim;
uniform float uMirror;
uniform vec3 uReveal;
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y - uSink);
  if (uv.y < 0.0) discard;
  float lit = 1.0;
  if (uDeep > 0.0) {
    // The painting has depth: the head comes forward as you move, and the lamp models it.
    float depth = texture(uRelief, uv).r;
    uv += uLook * (depth - 0.42) * uDeep;
    vec2 e = vec2(0.006, 0.008);
    float dx = texture(uRelief, uv + vec2(e.x, 0.0)).r - texture(uRelief, uv - vec2(e.x, 0.0)).r;
    float dy = texture(uRelief, uv + vec2(0.0, e.y)).r - texture(uRelief, uv - vec2(0.0, e.y)).r;
    vec3 normal = normalize(vec3(-dx * 5.0, -dy * 5.0, 1.0));
    vec3 to = vec3((uLamp.xy - uv) * vec2(uRect.z / uRect.w, 1.0), 0.42);
    float reach = 1.0 / (0.55 + dot(to, to) * 2.4);
    lit = mix(1.0, 0.34 + 1.35 * max(dot(normal, normalize(to)), 0.0) * reach, uLamp.z);
  }
  vec4 picture = texture(uPicture, uv);
  // The painting is a figure on nothing: its dark ground lets the water behind it through.
  if (uDeep > 0.0) picture.a = max(texture(uRelief, uv).g, smoothstep(0.02, 0.2, max(picture.r, picture.g)));
  // Soft sides for a painting on black; a screen keeps its edge.
  vec2 edge = uSoft > 0.0 ? smoothstep(vec2(0.0), vec2(uSoft), min(vUv, 1.0 - vUv) + vec2(0.0, vUv.y < 0.5 ? 1.0 : 0.0)) : vec2(1.0);
  // A reflection weakens with the height of what it reflects (uDim is 0 for the picture itself).
  float fade = exp(-vUv.y * uRect.w * uDim);
  // The first drop lights the picture: a circle that opens from where it falls.
  vec2 on = vec2(vAt.x, uMirror > 0.5 ? 2.0 * uRect.y - vAt.y : vAt.y);
  float ring = uReveal.z * 2.3 - length((on - uReveal.xy) * vec2(1.0, 1.35));
  lit *= uReveal.z >= 1.0 ? 1.0 : smoothstep(0.0, 0.6, ring);
  color = vec4(picture.rgb * lit * uLight * fade, picture.a) * edge.x * edge.y;
}`;

/** The water: the mirror image, moved by the waves, breaking into code where it was touched. */
export const WATER = `
in vec2 vUv;
out vec4 color;
uniform sampler2D uMirrorImage;
uniform sampler2D uState;
uniform sampler2D uInk;
uniform sampler2D uGlyphs;
uniform vec2 uView;
uniform vec2 uPixels;
uniform vec2 uTexel;
uniform vec2 uLens;
uniform vec4 uRegion;
uniform vec4 uCell;
uniform vec2 uPlace;
uniform vec4 uFront;
uniform float uTime;
uniform float uSwell;
uniform float uInkOn;
uniform vec3 uGround;
uniform vec3 uTint;
uniform vec3 uInkColor;
uniform vec3 uCode;
uniform vec3 uGlint;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

vec2 swell(vec2 p) {
  // Still water is never quite still: three slow, long waves.
  float a = cos(p.y * 21.0 + p.x * 3.1 + uTime * 0.62) * 0.55;
  float b = cos(p.y * 37.0 - p.x * 7.3 - uTime * 0.83) * 0.30;
  float c = cos(p.x * 17.0 + p.y * 9.0 + uTime * 0.47);
  return vec2(c * 0.16, a + b);
}

float glyph(vec2 cell, float level) {
  float index = floor(clamp(level, 0.0, 0.999) * uCell.z);
  return texture(uGlyphs, vec2((index + cell.x) / uCell.z, cell.y)).r;
}

void main() {
  vec2 at = vec2(vUv.x * uView.x, 1.0 - vUv.y);
  float s = at.y - uLens.y;
  if (s <= 0.004) { color = vec4(uGround, 1.0); return; }
  float z = uLens.x / s;
  float x = (at.x - uView.x * 0.5) * z;
  vec2 pool = (vec2(x, z) - uRegion.xy) / uRegion.zw;
  vec4 state = texture(uState, pool);
  vec2 slope = vec2(
    texture(uState, pool + vec2(uTexel.x, 0.0)).r - texture(uState, pool - vec2(uTexel.x, 0.0)).r,
    texture(uState, pool + vec2(0.0, uTexel.y)).r - texture(uState, pool - vec2(0.0, uTexel.y)).r
  );
  float inside = step(0.0, pool.x) * step(pool.x, 1.0) * step(0.0, pool.y) * step(pool.y, 1.0);
  slope *= inside;
  vec2 still = swell(vec2(x, z) + uPlace) * 0.0016 * uSwell;
  float under = clamp(at.y - uCell.w, 0.0, 1.0);
  vec2 bend = (slope * vec2(0.55, -0.75) + still * vec2(1.0, 2.4)) * (0.05 + under * 1.35);

  vec2 to = at + bend;
  vec3 mirror = texture(uMirrorImage, vec2(to.x / uView.x, 1.0 - to.y)).rgb;
  vec3 surface = uGround + mirror * uTint;

  vec2 inkAt = at + slope * vec2(0.42, -0.42) + still * 1.6;
  float ink = texture(uInk, vec2(inkAt.x / uView.x, inkAt.y)).a * uInkOn;
  float shine = clamp(dot(slope, vec2(-0.55, 0.85)) * 11.0, -1.0, 1.0);
  surface = mix(surface, uInkColor * (1.0 + shine * 0.35), ink);
  surface += uGlint * pow(max(shine, 0.0), 1.35) * 0.55 * exp(-under * 0.7);

  // Where the picture in front meets the water, the surface climbs a little and catches the light.
  float along = smoothstep(0.0, 0.01, at.x - uFront.x) * smoothstep(0.0, 0.01, uFront.x + uFront.z - at.x);
  float climb = at.y - uFront.y + slope.y * 0.25 + still.y * 0.6;
  surface += uGlint * uFront.w * along * exp(-abs(climb - 0.0025) * 620.0) * 0.55;

  // What the reflection is made of. Each cell turns on by itself, so the picture dissolves.
  vec2 grid = at * uPixels.y / uCell.xy;
  vec2 cell = floor(grid);
  vec2 centre = (cell + 0.5) * uCell.xy / uPixels.y;
  float cs = max(centre.y - uLens.y, 0.004);
  float cz = uLens.x / cs;
  vec2 cellPool = (vec2((centre.x - uView.x * 0.5) * cz, cz) - uRegion.xy) / uRegion.zw;
  float stirred = texture(uState, cellPool).b * inside;
  float turn = smoothstep(0.0, 0.16, stirred - 0.10 - 0.62 * hash(cell));
  if (turn > 0.0) {
    vec2 from = centre + bend * 0.6;
    vec3 seen = texture(uMirrorImage, vec2(from.x / uView.x, 1.0 - from.y)).rgb;
    float light = dot(seen, vec3(0.3, 0.55, 0.15));
    float letter = texture(uInk, vec2(centre.x / uView.x, centre.y)).a * uInkOn;
    float level = max(pow(light, 0.62) * 1.15, letter * 0.94) + (hash(cell + floor(uTime * 7.0)) - 0.5) * 0.10;
    float mark = glyph(fract(grid), level);
    vec3 code = uGround + mix(uCode, uInkColor, letter) * mark * (0.28 + 0.95 * max(light, letter));
    surface = mix(surface, code, turn);
  }
  color = vec4(surface, 1.0);
}`;

/** The finished frame: the lens going under, the grain, and nothing else. */
export const LENS = `
in vec2 vUv;
out vec4 color;
uniform sampler2D uScene;
uniform sampler2D uRelief;
uniform vec4 uFigure;
uniform vec2 uView;
uniform float uTime;
uniform float uDive;
uniform float uPush;
uniform float uGrain;
uniform vec3 uShallow;
uniform vec3 uShadow;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

/** Light through moving water: a net of soft bright lines, never the same twice. */
float caustics(vec2 p, float t) {
  float sum = 1.0;
  vec2 i = p;
  for (int n = 0; n < 4; n++) {
    float k = t * (1.0 - 3.2 / float(n + 1));
    i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x));
    sum += 1.0 / length(vec2(p.x / (sin(i.x + k) / 0.006), p.y / (cos(i.y + k) / 0.006)));
  }
  sum = 1.17 - pow(sum / 4.0, 1.4);
  return clamp(pow(abs(sum), 7.0), 0.0, 1.0);
}

void main() {
  vec2 at = vec2(vUv.x * uView.x, 1.0 - vUv.y);
  float wave = sin(at.x * 5.2 + uTime * 1.1) * 0.010 + sin(at.x * 11.7 - uTime * 1.7) * 0.005
    + sin(at.x * 2.1 - uTime * 0.6) * 0.014;
  float level = mix(1.06, -0.12, uDive) + wave * (0.5 + 1.9 * uDive * (1.0 - uDive) * 2.0);
  float below = at.y - level;

  // Above the lens line the scene is pulled towards it, the way a wet lens bends what it sees.
  float pull = exp(-abs(below) * 26.0);
  vec2 from = at + vec2(0.0, uPush);
  from.y -= pull * 0.028 * step(below, 0.0);
  vec3 scene = texture(uScene, vec2(from.x / uView.x, 1.0 - from.y)).rgb;

  if (below > -0.004 && uDive > 0.0) {
    float t = uTime * 0.7;
    vec2 floorAt = mod(at * vec2(5.2, 7.4) + vec2(0.0, uDive * 3.0), 6.2831853) - 250.0;
    float net = caustics(floorAt, t * 0.8 + 23.0);
    // Brighter near the surface; the net fades out before the page takes over.
    vec3 water = uShallow * (0.955 + 0.05 * exp(-below * 4.0)) + (uShallow * 0.16) * net * (1.0 - smoothstep(0.72, 1.0, uDive));
    water = mix(water, uShallow, smoothstep(0.80, 1.0, uDive));
    // From below, the one who was looking at the water is a shadow leaning over it.
    vec2 shake = vec2(sin(at.y * 19.0 + t * 2.3) + sin(at.y * 41.0 - t * 3.1) * 0.5, cos(at.x * 15.0 + t * 1.9)) * 0.007;
    vec2 figure = (at + shake - uFigure.xy - vec2(0.0, -0.10 + 0.10 * uDive)) / uFigure.zw;
    float shape = 0.0;
    if (figure.x > 0.0 && figure.x < 1.0 && figure.y > 0.0 && figure.y < 1.0) {
      shape = texture(uRelief, figure).g * smoothstep(0.0, 0.05, figure.x) * smoothstep(0.0, 0.05, 1.0 - figure.x);
    }
    float seen = smoothstep(0.02, 0.45, below) * (1.0 - smoothstep(0.90, 1.0, uDive));
    water = mix(water, uShadow, shape * seen * 0.62);
    // The meniscus: a bright line with its shadow under it.
    float edge = smoothstep(-0.004, 0.0015, below);
    water = mix(water, uShallow * 1.12, exp(-below * 90.0) * 0.8);
    water = mix(water, uShadow, exp(-pow((below - 0.022) * 70.0, 2.0)) * 0.22);
    scene = mix(scene, water, edge);
  }
  float grain = (hash(at * 900.0 + fract(uTime) * 17.0) - 0.5) * uGrain;
  color = vec4(scene + grain, 1.0);
}`;
