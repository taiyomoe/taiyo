import { SUN_BEAMS, SUN_NOISE, SUN_PLASMA } from "@taiyomoe/ui/utils/scene/shaders"

// Lengths are in viewport heights, measured from the point of the horizon under the sun: x to the
// right, y up. Colors are linear light until the last pass.

/** A triangle that covers the viewport, without any geometry. */
export const FULLSCREEN_VERTEX = `
varying vec2 vUv;

void main() {
  vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}
`

// Narrow screens get a smaller sun. Its light shrinks with it, or it would flood them from edge to
// edge: distances to the sun are multiplied by this.
const FIT = `
float fit() { return 0.185 / uRadius; }
`
const HASH = `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`

// Everything above the horizon. It is drawn wider and taller than the screen, so the water can
// reflect what is just out of sight. Alpha is how much of the sun's own light a pixel carries: on
// screen the disc keeps its texture, and in the water it burns.
export const SKY_FRAGMENT = `
uniform vec2 uBounds;
uniform float uTime;
uniform float uBreath;
uniform float uAltitude;
uniform float uRadius;
uniform float uSunSize;
uniform float uDay;
uniform float uNight;
uniform float uAfterglow;
uniform float uPixel;
varying vec2 vUv;
${SUN_NOISE}${SUN_PLASMA}${SUN_BEAMS}${HASH}${FIT}

const float BEAM_REACH = 5.0;

vec3 toLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }

float cloudFbm(vec2 p) {
  float amplitude = 0.5;
  float sum = 0.0;
  for (int i = 0; i < 6; i++) {
    sum += amplitude * valueNoise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3;
    amplitude *= 0.5;
  }
  return sum;
}

vec3 ramp(vec3 horizon, vec3 low, vec3 middle, vec3 top, float h) {
  vec3 c = mix(horizon, low, smoothstep(0.0, 0.24, h));
  c = mix(c, middle, smoothstep(0.12, 0.6, h));
  return mix(c, top, smoothstep(0.42, 1.0, h));
}

vec3 starfield(vec2 p, float scale, float density) {
  vec2 cell = floor(p * scale);
  vec2 within = fract(p * scale) - 0.5;
  float seed = hash(cell + scale);
  if (seed > density) return vec3(0.0);
  vec2 offset = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.7;
  float brightness = pow(hash(cell + 11.3), 5.0) * 1.6 + 0.10;
  float size = max(uPixel * scale * 0.72, 0.012 + 0.016 * brightness);
  float d = length(within - offset) / size;
  float twinkle = 0.72 + 0.28 * sin(uTime * (0.7 + 2.4 * hash(cell + 5.0)) + seed * 400.0);
  vec3 tint = mix(vec3(1.0, 0.80, 0.62), vec3(0.80, 0.86, 1.0), hash(cell + 19.0));
  return tint * brightness * twinkle * exp(-d * d);
}

// One meteor every so often, once it is dark.
vec3 meteor(vec2 p) {
  float slot = floor(uTime / 11.0);
  float age = fract(uTime / 11.0) * 11.0 - 1.0 - 6.0 * hash(vec2(slot, 2.0));
  if (age < 0.0 || age > 1.1) return vec3(0.0);
  float side = hash(vec2(slot, 5.0)) < 0.5 ? -1.0 : 1.0;
  vec2 direction = normalize(vec2(-side, -0.30 - 0.25 * hash(vec2(slot, 9.0))));
  vec2 start = vec2(side * (0.15 + 0.45 * hash(vec2(slot, 13.0))) * min(uBounds.x, 1.0), uBounds.y * (0.72 + 0.16 * hash(vec2(slot, 17.0))));
  vec2 q = p - start - direction * age * 0.62;
  float along = dot(q, direction);
  float across = abs(dot(q, vec2(-direction.y, direction.x)));
  float tail = smoothstep(-0.24, 0.0, along) * (1.0 - smoothstep(0.0, 0.004, along));
  return vec3(1.0, 0.86, 0.66) * tail * tail * exp(-pow(across / max(uPixel, 0.0011), 2.0)) * sin(age / 1.1 * 3.14159) * 1.4;
}

// Sparks the sun leaves behind, rising off the water.
vec3 embers(vec2 p) {
  vec3 light = vec3(0.0);
  for (int i = 0; i < 18; i++) {
    float id = float(i);
    float duration = 13.0 + 12.0 * hash(vec2(id, 1.0));
    float age = fract(uTime / duration + hash(vec2(id, 2.0)));
    float x = (hash(vec2(id, 3.0)) - 0.5) * min(uBounds.x * 1.7, 1.5);
    x += 0.035 * sin(age * 9.0 + id) + (hash(vec2(id, 4.0)) - 0.5) * 0.16 * age;
    float size = 0.0011 + 0.0016 * hash(vec2(id, 5.0));
    vec2 q = p - vec2(x, age * 0.46);
    float glow = exp(-dot(q, q) / (size * size)) + 0.05 * exp(-dot(q, q) / (size * size * 30.0));
    light += mix(vec3(1.0, 0.22, 0.07), vec3(1.0, 0.58, 0.14), hash(vec2(id, 6.0))) * glow * smoothstep(0.0, 0.10, age) * (1.0 - smoothstep(0.45, 1.0, age));
  }
  return light;
}

void main() {
  vec2 p = vec2((vUv.x * 2.0 - 1.0) * uBounds.x, vUv.y * uBounds.y);
  float h = clamp(p.y / 0.62, 0.0, 1.0);
  vec2 sun = vec2(0.0, uAltitude * uRadius);
  float side = p.x * p.x * fit() / (0.10 + 0.55 * p.y + 0.35);

  vec3 day = ramp(vec3(1.05, 0.46, 0.10), vec3(0.82, 0.165, 0.035), vec3(0.235, 0.030, 0.022), vec3(0.034, 0.0075, 0.012), h);
  vec3 dusk = ramp(vec3(0.80, 0.150, 0.030), vec3(0.27, 0.030, 0.028), vec3(0.046, 0.0085, 0.024), vec3(0.0075, 0.0034, 0.0115), h);
  vec3 night = ramp(vec3(0.052, 0.0150, 0.0190), vec3(0.0165, 0.0062, 0.0140), vec3(0.0060, 0.0034, 0.0105), vec3(0.0024, 0.0018, 0.0062), h);
  vec3 sky = mix(dusk, day, uDay);

  // Away from the sun, the evening is already further along.
  sky = mix(sky, mix(dusk * vec3(0.55, 0.62, 0.95), night * 2.0, 0.35), 1.0 - exp(-side * 1.15));
  sky = mix(sky, night, uNight);
  sky += vec3(0.62, 0.105, 0.022) * uNight * uAfterglow * exp(-p.y * 15.0) * exp(-side * 1.9) * 0.62;
  sky += vec3(0.10, 0.016, 0.022) * uNight * uAfterglow * exp(-p.y * 5.0) * exp(-side * 1.2) * 0.5;

  float toSun = length(p - sun) * mix(1.0, fit(), 0.75);
  float shine = smoothstep(-1.9, 0.2, uAltitude);
  sky += vec3(1.0, 0.34, 0.07) * shine * (0.34 * exp(-toSun * 7.5) * (0.55 + 0.45 * uDay) + 0.10 * exp(-toSun * 2.6)) * (1.0 - uNight);

  // Stars, denser along a band that crosses the sky.
  float dark = uNight * smoothstep(0.03, 0.30, p.y) + 0.12 * (1.0 - uDay) * (1.0 - uNight) * smoothstep(0.30, 0.6, p.y);
  if (dark > 0.001) {
    vec2 turned = mat2(0.82, 0.57, -0.57, 0.82) * p;
    float band = exp(-pow((turned.y - 0.30 + 0.05 * sin(turned.x * 5.0)) / 0.13, 2.0));
    float dust = cloudFbm(turned * vec2(5.0, 9.0) + 4.0);
    vec3 stars = starfield(p, 30.0, 0.24) + starfield(p + 9.0, 62.0, 0.20) * 0.7;
    stars += starfield(p + 21.0, 120.0, 0.05 + 0.34 * band * dust) * 0.5;
    stars += vec3(0.030, 0.017, 0.030) * band * smoothstep(0.28, 0.78, dust);
    sky += (stars + meteor(p) * uNight) * dark;
  }

  // A sheet of cloud seen in perspective, lit from where the sun is.
  vec2 sheet = vec2(p.x, 0.62) / (p.y + 0.085);
  vec2 drift = vec2(uTime * 0.0065, uTime * 0.0022);
  vec2 at = sheet * vec2(0.95, 1.75) + drift;
  float warp = valueNoise(at * 0.8 + 3.0);
  float body = cloudFbm(at * vec2(0.9, 1.5) + warp * 0.9);
  vec2 lightward = normalize(vec2(sun.x - p.x, sun.y - p.y - 0.10) + 0.0001);
  float relief = body - cloudFbm(at * vec2(0.9, 1.5) + warp * 0.9 + lightward * vec2(0.16, -0.22));
  float cover = smoothstep(0.46, 0.80, body) * smoothstep(0.012, 0.10, p.y) * (1.0 - 0.55 * smoothstep(0.34, 0.62, p.y));
  float lit = clamp(0.42 + relief * 3.4, 0.0, 1.0);
  float near = exp(-toSun * 2.4);
  vec3 shade = mix(vec3(0.020, 0.0060, 0.0160), vec3(0.125, 0.0165, 0.020), uDay) * (0.7 + near);
  vec3 glow = mix(vec3(0.86, 0.075, 0.030), mix(vec3(0.98, 0.165, 0.040), vec3(1.25, 0.60, 0.17), near), uDay);
  glow *= mix(0.26 + 1.0 * near, 0.50 + 0.95 * near, uDay);
  vec3 cloud = mix(shade, glow, lit * lit);
  cloud = mix(cloud, night * 1.7 + vec3(0.07, 0.010, 0.010) * uAfterglow * lit * near * 2.4, uNight);

  float burning = 0.0;
  float veil = cover * 0.86;

  // The landing's sun. Low over the water, the air squashes it and makes its lower rim waver.
  float haze = exp(-p.y * 16.0);
  vec2 q = p - sun;
  float reach = length(q) / uRadius;

  if (reach < BEAM_REACH) {
    vec4 beams = sunBeams(q / uRadius, uTime, uBreath, BEAM_REACH, uSunSize);
    beams.a *= 1.0 - smoothstep(BEAM_REACH * 0.35, BEAM_REACH, reach);
    float strength = beams.a * shine * (0.55 + 0.45 * uDay) * (1.0 - uNight);
    sky += toLinear(beams.rgb) * vec3(1.0, 0.72, 0.45) * strength * 0.62 * (1.0 - cover * 0.45);
  }

  q.x += haze * uRadius * (0.014 * sin(p.y * 120.0 - uTime * 0.9) + 0.009 * sin(p.y * 290.0 + uTime * 1.6));
  q.y *= 1.0 + 0.10 * smoothstep(1.4, -0.6, uAltitude);
  q /= uRadius;
  float r = length(q);
  float edge = uPixel / uRadius * 1.2;

  if (r < 1.0 + edge) {
    float disc = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, r);
    float mu = sqrt(max(1.0 - r * r, 0.0));
    vec3 facing = vec3(q, mu);
    float turn = uTime * 0.05 + 0.4;
    vec3 surface = vec3(cos(turn) * facing.x - sin(turn) * facing.z, facing.y, sin(turn) * facing.x + cos(turn) * facing.z);
    vec3 plasma = toLinear(sunPlasma(surface, mu, uTime));
    plasma = plasma * (1.05 + 0.75 * plasma.g) + vec3(0.10, 0.045, 0.006);
    // The thicker the air in front of it, the redder it gets.
    float air = exp(-p.y * 9.0) * (1.0 - 0.75 * uDay);
    plasma *= mix(vec3(1.0), vec3(1.25, 0.86, 0.50), air);
    sky = mix(sky, plasma, disc);
    veil = mix(veil, cover * 0.34, disc);
    burning = disc * (1.0 - veil);
  }

  sky = mix(sky, cloud, veil);
  sky += embers(p) * mix(0.75, 0.55, uNight);
  // Haze gathers on the horizon and hides where the sky ends.
  sky += vec3(0.95, 0.30, 0.06) * 0.20 * exp(-p.y * 42.0) * exp(-side * 2.4) * shine * (1.0 - uNight);

  gl_FragColor = vec4(max(sky, 0.0), burning);
}
`

// The sky, and under it a sea in true perspective: every pixel of water is a ray that bounces off
// a wave back into the sky. Waves too small for a pixel are not drawn but widen the reflection
// instead, which is what stretches the sun into a path of light.
export const SEA_FRAGMENT = `
uniform sampler2D uSky;
uniform vec2 uBounds;
uniform vec2 uView;
uniform float uHorizon;
uniform float uTime;
uniform float uAltitude;
uniform float uRadius;
uniform float uDay;
uniform float uNight;
uniform float uFlash;
uniform float uPixel;
varying vec2 vUv;
${HASH}${FIT}

const float FOCAL = 1.15;
const float EYE = 1.0;

vec4 skyAt(vec2 p, float blur) {
  vec2 uv = vec2(p.x / uBounds.x * 0.5 + 0.5, p.y / uBounds.y);
  return textureLod(uSky, clamp(uv, vec2(0.002), vec2(0.998)), blur);
}

// The slope of the sea at \`at\`, and in z how much roughness was too fine to draw.
vec3 swell(vec2 at, vec2 footprint) {
  vec2 slope = vec2(0.0);
  float lost = 0.0;
  float k = 1.15;
  float steepness = 0.048;
  float angle = 0.35;
  vec2 bend = vec2(0.0);
  for (int i = 0; i < 28; i++) {
    vec2 direction = vec2(sin(angle), cos(angle));
    float phase = dot(at + bend, direction) * k + uTime * sqrt(k) * 1.05 + float(i) * 1.7;
    float blurred = k * dot(abs(direction), footprint);
    float kept = exp(-blurred * blurred * 0.22);
    // Crests sharper than troughs.
    float wave = exp(sin(phase) - 1.0);
    float rise = wave * cos(phase) * steepness * 2.0;
    slope += direction * rise * kept;
    bend += direction * rise * 0.42 / k;
    lost += steepness * steepness * 0.42 * (1.0 - kept * kept);
    k *= 1.24;
    steepness *= 0.968;
    angle += 2.399;
  }
  return vec3(slope, lost);
}

vec3 sea(vec2 p) {
  float down = max(-p.y, uPixel * 0.5);
  vec3 view = normalize(vec3(p.x, -down, FOCAL));
  vec2 at = vec2(p.x, FOCAL) * EYE / down;
  vec2 footprint = vec2(at.y / FOCAL, at.y * at.y / (FOCAL * EYE)) * uPixel;
  // Gusts roughen patches of the surface and leave others smooth.
  float gust = 0.62 + 0.76 * valueNoise(at * vec2(0.16, 0.10) + vec2(uTime * 0.05, uTime * 0.11));
  vec3 waves = swell(at, footprint);
  vec2 slope = waves.xy * gust;
  float rough = sqrt(waves.z) * gust;
  // A glint lasts a few frames: changing on every one reads as static.
  float grain = hash(gl_FragCoord.xy + mod(floor(uTime * 20.0), 64.0) * 7.0);

  vec3 reflected = vec3(0.0);
  float fresnel = 0.0;
  for (int i = 0; i < 7; i++) {
    float t = (float(i) + grain) / 7.0;
    // Quantiles of the slopes that were too fine to draw.
    float spread = log(max(t, 0.01) / max(1.0 - t, 0.01)) * 0.55;
    float across = sin(float(i) * 2.4 + grain * 6.283) * 0.8;
    vec3 normal = normalize(vec3(-slope.x - across * rough, 1.0, -slope.y - spread * rough));
    vec3 bounce = reflect(view, normal);
    // A facet that would send the ray underwater is hidden behind the wave in front of it.
    bounce.y = abs(bounce.y) + 0.002;
    vec2 hit = bounce.xy / max(bounce.z, 0.25) * FOCAL;
    // Sideways, a flat mirror would give the path of light the straight edges of a ribbon.
    hit.x += (slope.x * 0.85 + across * (0.7 * rough + 0.010)) / fit();
    vec4 seen = skyAt(hit, 0.4 + 2.0 * min(rough * 9.0, 1.0));
    float facing = clamp(dot(normal, -view), 0.0, 1.0);
    float mirror = 0.03 + 0.97 * pow(1.0 - facing, 4.2);
    reflected += (seen.rgb + seen.a * vec3(3.0, 1.12, 0.17)) * mirror;
    fresnel += mirror;
  }
  reflected /= 7.0;
  fresnel /= 7.0;

  float x = p.x * fit();
  float nearSun = exp(-x * x * 5.0);
  vec3 deep = mix(vec3(0.0022, 0.0014, 0.0034), vec3(0.018, 0.0052, 0.0058), uDay * (1.0 - uNight));
  // Light coming through the thin top of a wave.
  float crest = clamp(slope.y * 3.0 + 0.10, 0.0, 1.0);
  vec3 through = vec3(0.42, 0.070, 0.022) * crest * (0.10 + 0.5 * nearSun) * mix(0.22, 1.0, uDay) * (1.0 - 0.94 * uNight) * smoothstep(-1.6, 0.4, uAltitude) * 0.30;
  return (deep + through) * (1.0 - fresnel) + reflected;
}

void main() {
  vec2 p = vec2((vUv.x - 0.5) * uView.x, vUv.y - uHorizon);
  vec3 above = skyAt(vec2(p.x, max(p.y, uPixel)), 0.0).rgb;
  vec3 color = above;

  if (p.y < uPixel) {
    vec3 below = sea(p);
    // Air between the eye and the farthest water.
    below = mix(below, skyAt(vec2(p.x, 0.012), 3.0).rgb * 0.72, exp(p.y * 95.0) * 0.55);
    color = mix(below, above, smoothstep(-uPixel, uPixel, p.y));
  }

  // The last ray running along the horizon.
  float x = p.x * fit();
  float streak = exp(-abs(p.y) / 0.0024) * exp(-abs(x) * 5.5) + 0.42 * exp(-abs(p.y) * fit() / 0.013) * exp(-x * x * 46.0);
  color += vec3(1.0, 0.80, 0.34) * uFlash * streak * 2.8;

  gl_FragColor = vec4(min(color, vec3(24.0)), 1.0);
}
`

/** Halves an image while blurring it. The first pass keeps only what is bright enough to glow. */
export const SHRINK_FRAGMENT = `
uniform sampler2D uImage;
uniform vec2 uTexel;
uniform float uFirst;
varying vec2 vUv;

vec3 at(float x, float y) { return texture(uImage, vUv + vec2(x, y) * uTexel).rgb; }

// Weighing each tap by its brightness keeps single sparkling pixels from flickering in the glow.
vec4 tame(vec3 c) { return vec4(c, 1.0) / (1.0 + max(c.r, max(c.g, c.b)) * uFirst); }

void main() {
  vec4 sum = tame(at(0.0, 0.0)) * 0.125;
  sum += (tame(at(-1.0, -1.0)) + tame(at(1.0, -1.0)) + tame(at(-1.0, 1.0)) + tame(at(1.0, 1.0))) * 0.125;
  sum += (tame(at(-2.0, 0.0)) + tame(at(2.0, 0.0)) + tame(at(0.0, -2.0)) + tame(at(0.0, 2.0))) * 0.0625;
  sum += (tame(at(-2.0, -2.0)) + tame(at(2.0, -2.0)) + tame(at(-2.0, 2.0)) + tame(at(2.0, 2.0))) * 0.03125;
  vec3 c = sum.rgb / sum.a;
  float bright = max(c.r, max(c.g, c.b));
  gl_FragColor = vec4(c * mix(1.0, smoothstep(0.25, 1.3, bright), uFirst), 1.0);
}
`

/** Doubles a blurred image, to add it onto the one above it. */
export const GROW_FRAGMENT = `
uniform sampler2D uImage;
uniform vec2 uTexel;
varying vec2 vUv;

vec3 at(float x, float y) { return texture(uImage, vUv + vec2(x, y) * uTexel).rgb; }

void main() {
  vec3 c = at(0.0, 0.0) * 4.0;
  c += (at(-1.0, 0.0) + at(1.0, 0.0) + at(0.0, -1.0) + at(0.0, 1.0)) * 2.0;
  c += at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0);
  gl_FragColor = vec4(c / 16.0, 1.0);
}
`

/** Glow, exposure and film curve, then the noise that keeps the dark gradients from banding. */
export const FINISH_FRAGMENT = `
uniform sampler2D uImage;
uniform sampler2D uGlow;
uniform float uFade;
uniform float uTime;
varying vec2 vUv;
${HASH}

vec3 curve(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

// Curving each channel turns every bright orange lemon yellow, and curving the brightest one alone
// turns it salmon pink. Fire is in between.
vec3 film(vec3 c) {
  float peak = max(max(c.r, max(c.g, c.b)), 0.0001);
  vec3 kept = c / peak * curve(vec3(peak));
  return mix(kept, curve(c), 0.52);
}

void main() {
  vec3 c = texture(uImage, vUv).rgb + texture(uGlow, vUv).rgb * 0.16;
  vec2 fromCenter = vUv - vec2(0.5, 0.45);
  c *= 1.0 - 0.55 * smoothstep(0.25, 0.95, length(fromCenter) * 1.25);
  c = pow(film(c * 0.92), vec3(1.0 / 2.2)) * uFade;
  float grain = hash(gl_FragCoord.xy + fract(uTime) * 97.0) + hash(gl_FragCoord.xy + 41.0 + fract(uTime) * 53.0) - 1.0;
  gl_FragColor = vec4(c + grain * 1.6 / 255.0, 1.0);
}
`
