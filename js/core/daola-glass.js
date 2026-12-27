/**
 * DaolaGlass — RynoOS 液态玻璃引擎（orb ↔ 长条形变 + 六点思考环）
 *
 * 【来源署名 / Attribution】按 glass-voice-orb-study 的 NOTICE.md 保留：
 *  - Shader 管线移植自 glass-voice-orb-study（非商业学习项目）
 *    https://github.com/zq52xy/glass-voice-orb-study
 *  - Shadertoy 参考来源: https://www.shadertoy.com/view/7XlXD4
 *  - 额外 WebGL 实现参考: https://xiaolin.work/shaders/siri27/
 * 【许可】Source-Available Non-Commercial Study License — 仅限非商业用途，
 *  须保留本署名；不得使用该项目自带的演示背景图（本引擎改用 RynoOS 壁纸）。
 * 【本地改动】
 *  1. 去掉语音 wave / 麦克风通道（RynoOS 不支持语音识别）；
 *  2. 玻璃形状外改为透明输出（预乘 alpha），可悬浮在真实桌面上方；
 *  3. 背景纹理改接 RynoOS 当前壁纸（State.resolveWallpaper）；
 *  4. 面板支持 orb ↔ 长条形变，用于「问问Daola」思考态与输入/结果态；
 *  5. 暗容器（顶部实心黑区 + 高斯渐隐）为研究项目刻意设计，用于衔接 Dynamic Island，务必保留。
 */
(function () {
    'use strict';

    /* ================= GLSL：全屏三角形顶点 ================= */
    const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POSITIONS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2(3.0, -1.0),
  vec2(-1.0, 3.0)
);
void main() {
  gl_Position = vec4(POSITIONS[gl_VertexID], 0.0, 1.0);
}`;

    /* ================= GLSL：背景（壁纸铺进 scene FBO） ================= */
    const BACKGROUND_SRC = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform sampler2D uBackground;
uniform vec2 uTextureSize;
uniform vec2 uCanvasSize;
uniform float uBackgroundReady;

out vec4 outColor;

vec2 coverUv(vec2 canvasUv) {
  vec2 pixel = canvasUv * uCanvasSize;
  float cover = max(uCanvasSize.x / uTextureSize.x, uCanvasSize.y / uTextureSize.y);
  vec2 fitted = uTextureSize * cover;
  vec2 offset = (fitted - uCanvasSize) * 0.5;
  return clamp((pixel + offset) / fitted, vec2(0.0), vec2(1.0));
}

vec3 fallbackBackground(vec2 uv) {
  float vignette = smoothstep(0.95, 0.12, distance(uv, vec2(0.5)));
  vec3 top = vec3(0.015, 0.018, 0.022);
  vec3 bottom = vec3(0.0, 0.0, 0.0);
  vec3 tint = mix(bottom, top, 1.0 - uv.y);
  return tint + vec3(0.02, 0.035, 0.055) * vignette;
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  vec2 uv = pixel / uCanvasSize;
  vec3 image = texture(uBackground, coverUv(uv)).rgb;
  vec3 background = mix(fallbackBackground(uv), image, clamp(uBackgroundReady, 0.0, 1.0));
  outColor = vec4(background, 1.0);
}`;

    /* ================= GLSL：六点思考环（dots） ================= */
    const DOTS_SRC = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uTime;
uniform vec4 uMouse;

uniform float uDotsResolved;
uniform float uEffectScale;
uniform vec2 uAnchor;
uniform float uRotation;
uniform float uRingRadius;
uniform float uDotRadius;
uniform float uPairOffset;
uniform float uPairSmoothness;
uniform float uSmoothness;
uniform float uProgress0;
uniform float uProgress1;
uniform float uProgress2;
uniform float uProgress3;
uniform float uProgress4;
uniform float uProgress5;
uniform float uScaleDuration;
uniform float uScaleStagger;
uniform float uScaleMin;
uniform float uScaleMax;
uniform float uGlowIntensity;
uniform float uFalloffPower;
uniform float uGlowFadeStart;
uniform float uGlowFadeEnd;
uniform float uDotsAberration;
uniform float uCenterCore;
uniform float uDotsScale;
uniform float uAppear;

out vec4 outColor;

float saturate(float value) {
  return clamp(value, 0.0, 1.0);
}

vec3 spectrumTri(float t) {
  return clamp(vec3(abs(t - 3.0) - 1.0, 2.0 - abs(t - 2.0), 2.0 - abs(t - 4.0)), 0.0, 1.0);
}

float progressAt(int index) {
  if (index == 0) return uProgress0;
  if (index == 1) return uProgress1;
  if (index == 2) return uProgress2;
  if (index == 3) return uProgress3;
  if (index == 4) return uProgress4;
  return uProgress5;
}

float dotsField(
  vec2 P,
  vec2 aberOff,
  vec2 centersA[6],
  vec2 centersB[6],
  vec2 dirs[6],
  float radii[6],
  bool psOn,
  bool smOn,
  float pairSmooth,
  float smoothness,
  float pairK,
  float smK
) {
  float field = 1.0e9;
  for (int j = 0; j < 6; j += 1) {
    vec2 ofs = aberOff * dirs[j];
    float lenA = length(P + ofs - centersA[j]);
    float lenB = length(P + ofs - centersB[j]);
    float dA = lenA - radii[j];
    float dB = lenB - radii[j];
    float dPair = min(dA, dB);
    if (psOn) {
      float h = max(pairSmooth - abs(lenA - lenB), 0.0) / pairSmooth;
      dPair = min(dA, dB) - h * h * pairK;
    }
    if (smOn) {
      float h2 = max(smoothness - abs(field - dPair), 0.0) / smoothness;
      field = min(field, dPair) - h2 * h2 * smK;
    } else {
      field = min(field, dPair);
    }
  }
  return field;
}

void main() {
  vec2 gid = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  float mn = min(uResolution.x, uResolution.y);
  float halfMn = mn * 0.5;
  vec2 anchorC = uAnchor - 0.5;
  float aspect2 = uResolution.x / halfMn;
  vec2 anchorShift = vec2(aspect2, 2.0) * anchorC;
  float pr = max(uDotsScale * uEffectScale, 0.001);
  float drive = mod(uTime, 62.831848) * uRotation;
  float scaleDur = max(uScaleDuration, 0.001);
  float appear = saturate(uAppear) * saturate(uDotsResolved);
  float ringAmp = appear * uRingRadius;
  float pairAmp = appear * uPairOffset;

  vec2 centersA[6];
  vec2 centersB[6];
  vec2 dirs[6];
  float radii[6];

  for (int i = 0; i < 6; i += 1) {
    float fi = float(i);
    float angle = fi * 1.0471976 + drive;
    float ca = cos(angle);
    float sa = sin(angle);
    vec2 perp = vec2(-sa, ca);
    float fr = fract((fi * uScaleStagger + uTime) / scaleDur);
    float tri = 1.0 - abs(fr * 2.0 - 1.0);
    float x = saturate(tri);
    for (int k = 0; k < 8; k += 1) {
      float omx = 1.0 - x;
      float a3 = omx * 3.0;
      float c126 = (omx * 0.42) * a3;
      float x2 = x * x;
      float deriv = (x2 * 1.26) + (x * 0.96) * omx + c126;
      if (abs(deriv) < 0.000001) break;
      float num = ((x2 * 0.58) * a3 - tri) + (c126 + x2) * x;
      x = saturate(x - num / deriv);
    }
    float ss = x * x * (3.0 - 2.0 * x);
    float amp = mix(uScaleMin, uScaleMax, ss);
    vec2 dir = vec2(ca, sa);
    vec2 base = (ringAmp * dir) * (1.0 - 2.0 * progressAt(i));
    float ph2 = pairAmp * amp;
    centersA[i] = base - ph2 * perp;
    centersB[i] = base + ph2 * perp;
    dirs[i] = dir;
    radii[i] = amp * uDotRadius;
  }

  vec2 uvPix = (gid + 0.5 - 0.5 * uResolution) / halfMn;
  vec2 P = (uvPix - anchorShift) / pr;
  bool psOn = uPairSmoothness > 0.0001;
  bool smOn = uSmoothness > 0.0001;
  float fadeRange = max(uGlowFadeEnd - uGlowFadeStart, 0.0001);
  float aberStep = uDotsAberration * 0.0909090936;
  vec3 colAcc = vec3(0.0);
  vec3 wSum = vec3(0.0);

  for (int i = 0; i < 12; i += 1) {
    float ti = float(i) * 0.363636374;
    vec3 hue = spectrumTri(ti);
    vec2 aberOff = vec2(-(aberStep * float(i)));
    float field = dotsField(
      P,
      aberOff,
      centersA,
      centersB,
      dirs,
      radii,
      psOn,
      smOn,
      uPairSmoothness,
      uSmoothness,
      uPairSmoothness * 0.25,
      uSmoothness * 0.25
    );
    float fm = max(field, 0.0);
    float glow = saturate(uGlowIntensity / pow(fm + 0.0001, uFalloffPower));
    float fadeT = clamp((fm - uGlowFadeStart) / fadeRange, 0.0, 1.0);
    float fade = 1.0 - fadeT * fadeT * (3.0 - 2.0 * fadeT);
    colAcc += hue * (fade * glow);
    wSum += hue;
  }

  float cfield = dotsField(
    P,
    vec2(0.0),
    centersA,
    centersB,
    dirs,
    radii,
    psOn,
    smOn,
    uPairSmoothness,
    uSmoothness,
    uPairSmoothness * 0.25,
    uSmoothness * 0.25
  );
  vec3 col = colAcc / max(wSum, vec3(0.0001));
  float cfm = max(cfield, 0.0);
  float cglow = saturate(uGlowIntensity / pow(cfm + 0.0001, uFalloffPower));
  float cfadeT = clamp((cfm - uGlowFadeStart) / fadeRange, 0.0, 1.0);
  float cfade = 1.0 - cfadeT * cfadeT * (3.0 - 2.0 * cfadeT);
  vec2 mouseUv = uMouse.xy / max(uResolution, vec2(1.0));
  float mouseBoost = 1.0 + uMouse.z * 0.35 + uMouse.w * 0.2 + smoothstep(0.0, 0.16, 1.0 - distance(mouseUv, vec2(0.5))) * 0.05;

  col = (col + (cglow * uCenterCore) * cfade) * appear * mouseBoost;
  float m = max(max(col.r, col.g), col.b);
  col *= (m > 1.0) ? (1.0 / m) : 1.0;
  float alpha = saturate(max(max(col.r, col.g), col.b));
  outColor = vec4(col, alpha);
}`;

    /* ================= GLSL：暗容器 + 光效合成 ================= */
    const COMPOSE_SRC = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform sampler2D uEffectTexture;
uniform vec2 uCanvasSize;
uniform vec2 uEffectOrigin;
uniform vec2 uEffectSize;
uniform float uContainer;
uniform float uContainerBlack;
uniform float uContainerFade;
uniform float uContainerGauss;

out vec4 outColor;

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  vec2 effectUv = (pixel - uEffectOrigin) / uEffectSize;
  vec2 inRect = step(vec2(0.0), effectUv) * step(effectUv, vec2(1.0));
  if (inRect.x * inRect.y < 0.5) discard;

  vec4 effect = texture(uEffectTexture, vec2(effectUv.x, 1.0 - effectUv.y));

  // 暗容器（研究项目原版设计，刻意保留）：
  // gy <= uContainerBlack 的区域是 SOLID black（alpha=1），用于与 Dynamic Island 无缝衔接；
  // 往下按高斯衰减渐隐，形成液态玻璃特有的深色沉底质感。
  float gy = clamp(effectUv.y, 0.0, 1.0);
  float t = clamp((gy - uContainerBlack) / max(uContainerFade, 0.001), 0.0, 1.0);
  float vfade = (gy <= uContainerBlack) ? 1.0 : exp(-uContainerGauss * t * t);
  float edgeLR = smoothstep(0.0, 0.14, min(effectUv.x, 1.0 - effectUv.x));
  float containerA = clamp(uContainer, 0.0, 1.0) * vfade * edgeLR;

  float invEffectA = 1.0 - effect.a;
  vec3 outRGB = effect.rgb;
  float outA = effect.a + containerA * invEffectA;
  outColor = vec4(outRGB, outA);
}`;

    /* ================= GLSL：玻璃折射（形状外透明输出） ================= */
    const GLASS_SRC = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform sampler2D uSceneTexture;

uniform vec2 uPanelSize;
uniform vec2 uCanvasSize;
uniform vec2 uPanelOrigin;
uniform float uMarginPx;
uniform float uCornerRadius;

uniform float uHeight;
uniform float uCurvature;
uniform float uRefractAmount;
uniform float uAngle;
uniform float uGradRadialMix;

uniform float uKeyAngle;
uniform float uFillAngle;
uniform float uHlHeight;
uniform float uHlCut;
uniform float uHlNorm;
uniform float uHlAmount;
uniform float uHlCurv;

uniform float uShadowAmount;
uniform float uCausticAmount;
uniform float uShadowOffsetY;
uniform float uCausticOffsetY;
uniform float uProjectionSoftness;

out vec4 outColor;

float saturate(float x) {
  return clamp(x, 0.0, 1.0);
}

vec2 rotate2d(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
}

vec3 sampleScene(vec2 canvasUv) {
  return texture(uSceneTexture, vec2(canvasUv.x, 1.0 - canvasUv.y)).rgb;
}

float supercircleDistance(vec2 p, vec2 b, float n, vec2 param) {
  const float c = 1.528665;
  float an = abs(n);
  float ac = an * c;
  float m10 = mix(ac, an, max(param.x, param.y));
  vec2 v14 = (p - b) + vec2(m10);
  vec2 q = abs(max(vec2(0.0), (p - b) / max(ac, 0.0001) + vec2(1.0)));
  float l = length(q);
  float qmax = max(q.x, q.y);
  float qmin = min(q.x, q.y);
  float ratio = (qmax == 0.0) ? 0.0 : saturate(qmin / qmax);
  float poly = ((((-0.926054 * ratio + 3.15601) * ratio - 3.64122) * ratio + 1.26803) * ratio + 0.268531);
  float dCorner = (l + 1.0) - 1.0 / (1.0 - ratio * ratio * saturate(l) * poly);
  float dFar = length(max(vec2(0.0), q * c - vec2(0.528665))) * 0.654166 + 0.345834;
  float d57 = mix(dCorner, dFar, param.x);
  float d58 = mix(dCorner, dFar, param.y);
  float s = (q.y > q.x) ? 1.0 : -1.0;
  float t65 = saturate((0.5 - s) + s * ratio);
  float dist = mix(d57, d58, t65) - 1.0;
  float emin = min(max(v14.x, v14.y), 0.0);
  return emin + ac * dist;
}

vec2 cornerParam(vec2 halfSize, float r) {
  if (r < 0.0001) return vec2(0.0);
  return clamp((vec2(1.528665) - halfSize / r) / 0.528665, vec2(0.0), vec2(1.0));
}

float shapeDistance(vec2 p, vec2 halfSize, float cornerRadius) {
  float r = min(cornerRadius, min(halfSize.x, halfSize.y));
  if (r < 0.5) {
    vec2 dd = abs(p) - halfSize;
    return length(max(dd, vec2(0.0))) + min(max(dd.x, dd.y), 0.0);
  }
  return supercircleDistance(abs(p), halfSize, r, cornerParam(halfSize, r));
}

vec2 shapeGradient(vec2 p, vec2 halfSize, float cornerRadius, float radialMix) {
  float r = min(cornerRadius, min(halfSize.x, halfSize.y));
  vec2 param = cornerParam(halfSize, r);
  float ac = mix(r * 1.528665, r, max(param.x, param.y));
  vec2 pf = abs(p);
  vec2 v = max(vec2(0.0), (pf - halfSize) + vec2(ac));
  vec2 g = (v.x + v.y > 0.00001)
    ? normalize(v)
    : ((pf.x - halfSize.x > pf.y - halfSize.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
  vec2 cornerGrad = g * sign(p);
  vec2 centerRadial = normalize(vec2(p.x, halfSize.x * p.y / max(halfSize.y, 0.001)) + vec2(0.00001));
  return normalize(mix(cornerGrad, centerRadial, radialMix));
}

float refractionProfile(float t, float curvature) {
  float flatProfile = 1.0 - 0.2929 * (t < 1.0 ? 1.0 : 0.0);
  float circular = sqrt(max(1.0 - (1.0 - t) * (1.0 - t), 0.0));
  return mix(flatProfile, circular, curvature);
}

vec2 refractedUv(vec2 baseUv, float d, vec2 grad) {
  float t = clamp(-d / max(uHeight, 0.001), 0.0, 1.0);
  float mag = 1.0 - refractionProfile(t, uCurvature);
  vec2 dir = rotate2d(grad, uAngle);
  return baseUv + (uRefractAmount * mag * dir) / uCanvasSize;
}

float highlightLobe(float dist, float aa, vec2 n, float h, vec2 dir, float cut, float curv) {
  if (dist < -5.0) return 0.0;
  float t = saturate(dist / max(h, 0.001));
  float profile = mix(t < 1.0 ? 1.0 : 0.0, 1.0 - t, curv);
  float band = saturate(dist / aa + 0.5) * saturate((h - dist) / aa + 0.5) * profile;
  float angular = saturate((dot(dir, n) - cut) / max(1.0 - cut, 0.001));
  return band * angular;
}

float highlightBand(float d, vec2 grad) {
  float glen = max(length(grad), 0.0001);
  float dist = -d / glen;
  vec2 n = grad / glen;
  float aa = max(max(fwidth(dist), 0.0001), uProjectionSoftness * 0.32);
  vec2 kdir = vec2(cos(uKeyAngle), sin(uKeyAngle));
  vec2 fdir = vec2(cos(uFillAngle), sin(uFillAngle));
  float key = highlightLobe(dist, aa, n, uHlHeight, kdir, uHlCut, uHlCurv);
  float fill = highlightLobe(dist, aa, n, uHlHeight, fdir, uHlCut, uHlCurv);
  float keyN = key / (1.0 + (1.0 - key) * uHlNorm);
  float fillN = fill / (1.0 + (1.0 - fill) * uHlNorm);
  return keyN + fillN;
}

vec4 glassFragment(vec2 pixel) {
  vec2 panelUv = (pixel - uPanelOrigin) / uPanelSize;
  vec2 inQuad = step(vec2(0.0), panelUv) * step(panelUv, vec2(1.0));
  if (inQuad.x * inQuad.y < 0.5) return vec4(0.0);

  vec2 halfSize = uPanelSize * 0.5 - vec2(uMarginPx);
  vec2 p = (panelUv - vec2(0.5)) * uPanelSize;
  float d = shapeDistance(p, halfSize, uCornerRadius);
  float alpha = 1.0 - smoothstep(-1.0, 1.0, d);
  if (alpha <= 0.001) return vec4(0.0);

  vec2 grad = shapeGradient(p, halfSize, uCornerRadius, uGradRadialMix);
  vec2 baseUv = (uPanelOrigin + panelUv * uPanelSize) / uCanvasSize;
  vec2 rUv = clamp(refractedUv(baseUv, d, grad), vec2(0.0), vec2(1.0));

  vec3 col = sampleScene(rUv);
  col += vec3(highlightBand(d, grad) * uHlAmount);
  return vec4(col, alpha);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  vec2 panelUv = (pixel - uPanelOrigin) / uPanelSize;
  vec2 halfSize = uPanelSize * 0.5 - vec2(uMarginPx);
  vec2 p = (panelUv - vec2(0.5)) * uPanelSize;

  vec4 glass = glassFragment(pixel);

  // 形状外：阴影（黑，仅贡献 alpha）+ 焦散（暖光）。整体输出预乘 alpha，形状外透明，
  // 这样玻璃可以悬浮在真实桌面上方，而不是把壁纸重画一遍。
  float r = max(min(halfSize.x, halfSize.y), 1.0);
  float seamSoftness = max(uProjectionSoftness, 1.0);

  vec2 shadowP = p - vec2(0.0, uShadowOffsetY * r);
  float shadowD = shapeDistance(shadowP, halfSize, uCornerRadius);
  float shadowOutside = smoothstep(-seamSoftness, 14.0 + seamSoftness, shadowD);
  float shadowBlur = exp(-max(shadowD, 0.0) * max(shadowD, 0.0) / max(r * r * 0.78, 1.0));
  vec2 sn = shadowP / max(halfSize, vec2(1.0));
  float topBias = smoothstep(0.45, -0.85, sn.y);
  float sideBias = smoothstep(0.18, 1.0, abs(sn.x));
  float shadowA = shadowOutside * shadowBlur
    * (0.24 + 0.14 * topBias + 0.05 * sideBias) * uShadowAmount * (1.0 - glass.a);

  float morphStretch = min(sqrt(max(halfSize.x / max(halfSize.y, 1.0), 1.0)), 1.85);
  vec2 c = vec2(0.0, halfSize.y + r * (0.34 + uCausticOffsetY));
  vec2 q = vec2((p.x - c.x) / max(r * 0.92 * morphStretch, 1.0), (p.y - c.y) / max(r * 0.82, 1.0));
  float caustic = exp(-(q.x * q.x * 1.65 + q.y * q.y * 1.95));
  float core = exp(-(q.x * q.x * 5.0 + q.y * q.y * 5.5));
  vec2 n = p / max(halfSize, vec2(1.0));
  float seam = seamSoftness / r;
  float under = smoothstep(0.02 - seam * 0.7, 0.9 + seam * 0.9, n.y);
  vec3 glow = vec3(1.0, 0.82, 0.46) * caustic + vec3(0.78, 0.9, 1.0) * core * 0.34;
  float glowA = clamp(max(glow.r, max(glow.g, glow.b)), 0.0, 1.0)
    * under * uCausticAmount * 0.22 * (1.0 - glass.a);

  vec3 premul = glass.rgb * glass.a + glow * glowA * (1.0 - glass.a);
  float outA = saturate(glass.a + (glowA + shadowA) * (1.0 - glass.a));
  outColor = vec4(premul, outA);
}`;

    /* ================= GL 管线工具 ================= */
    function compile(gl, type, src) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            const log = gl.getShaderInfoLog(sh) || 'shader compile error';
            gl.deleteShader(sh);
            throw new Error(log);
        }
        return sh;
    }

    function link(gl, vsSrc, fsSrc) {
        const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
        const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            const log = gl.getProgramInfoLog(program) || 'program link error';
            gl.deleteProgram(program);
            throw new Error(log);
        }
        return { program, uniforms: new Map() };
    }

    function loc(gl, pass, name) {
        if (!pass.uniforms.has(name)) pass.uniforms.set(name, gl.getUniformLocation(pass.program, name));
        return pass.uniforms.get(name);
    }

    function makeTarget(gl, w, h) {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return { framebuffer, texture, width: w, height: h };
    }

    function killTarget(gl, t) {
        if (!t) return;
        gl.deleteFramebuffer(t.framebuffer);
        gl.deleteTexture(t.texture);
    }

    function setUniforms(gl, pass, values) {
        for (const name in values) {
            const l = loc(gl, pass, name);
            if (l === null) continue;
            const v = values[name];
            if (typeof v === 'number') gl.uniform1f(l, v);
            else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
            else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
            else if (v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
        }
    }

    function setTextures(gl, pass, entries) {
        if (!entries) return;
        entries.forEach((e, unit) => {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, e.texture);
            const l = loc(gl, pass, e.name);
            if (l !== null) gl.uniform1i(l, unit);
        });
    }

    /* ================= 弹簧（解析阻尼振子，移植自研究项目） ================= */
    function springParams(response, dampingRatio) {
        const r = Math.max(response, 1e-4);
        const damp = Math.max(0, dampingRatio);
        const omega = (Math.PI * 2) / r;
        return { mass: 1, stiffness: omega * omega, damping: 2 * damp * omega, naturalAngularFrequency: omega };
    }

    function integrate(value, velocity, target, p, dt) {
        const omega0 = p.stiffness / p.mass;
        const s = p.naturalAngularFrequency;
        const r = p.damping / (2 * p.mass);
        const t = Math.max(dt, 0);
        const c = value - target;
        if (t <= 0 || (c === 0 && velocity === 0)) return [value, velocity];
        let m, pv;
        if (r < s) {
            const f = Math.sqrt(omega0 - r * r);
            const u = Math.exp(-r * t);
            const h = Math.cos(f * t);
            const d = Math.sin(f * t);
            const S = (velocity + r * c) / f;
            const E = c * h + S * d;
            m = u * E;
            pv = u * (-r * E + (-c * f * d + S * f * h));
        } else if (s < r) {
            const f = Math.sqrt(r * r - omega0);
            const u = -r + f;
            const h = -r - f;
            const d = (velocity - h * c) / (u - h);
            const q = c - d;
            const S = Math.exp(u * t);
            const E = Math.exp(h * t);
            m = d * S + q * E;
            pv = d * u * S + q * h * E;
        } else {
            const f = Math.exp(-r * t);
            const u = velocity + r * c;
            const h = c + u * t;
            m = f * h;
            pv = f * (u - r * h);
        }
        return [target + m, pv];
    }

    class Spring {
        constructor(value, response, dampingRatio) {
            this.value = value;
            this.velocity = 0;
            this.target = value;
            this.params = springParams(response, dampingRatio);
        }
        setOptions(response, dampingRatio) { this.params = springParams(response, dampingRatio); }
        setTarget(t) { this.target = t; }
        step(dt) {
            const next = integrate(this.value, this.velocity, this.target, this.params, dt);
            this.value = next[0];
            this.velocity = next[1];
            return this.value;
        }
    }

    /* ================= 布局与渲染 ================= */
    const DPR_CAP = 2;
    const EFFECT_SCALE_PX = 1.18;
    // 暗容器：研究项目原版参数（black = 顶部实心黑区高度，用于衔接 Dynamic Island；
    // fade = 高斯渐隐长度，gauss = 衰减陡度，strength = 整体浓度）。刻意保留深色区域。
    const CONTAINER = { black: 0.25, fade: 1, gauss: 8, strength: 0.82 };

    const LAYOUT = {
        ballWidth: 132,
        dialogWidth: 420,
        dialogHeight: 64,
        margin: 16,
        cornerMax: 32
    };

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    class Glass {
        constructor(canvas, opts) {
            this.canvas = canvas;
            this.opts = opts || {};
            this.gl = canvas.getContext('webgl2', {
                antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false
            });
            this.passes = {};
            this.effectTarget = null;
            this.sceneTarget = null;
            this.bg = { texture: null, width: 1, height: 1, ready: 0 };
            this.dpr = 1;
            this.width = 1;
            this.height = 1;
            this.time = 0;
            this.running = false;
            this.containerStrength = typeof this.opts.containerStrength === 'number' ? this.opts.containerStrength : CONTAINER.strength;
            // 形变通道：0 = orb，1 = 长条
            this.dialog = new Spring(this.opts.startBar ? 1 : 0, 0.42, 0.62);
            // 长条尺寸弹簧：[宽, 高]，让 ask → answer 的尺寸变化平滑
            const barW0 = typeof this.opts.dialogWidth === 'number' ? this.opts.dialogWidth : LAYOUT.dialogWidth;
            const barH0 = typeof this.opts.dialogHeight === 'number' ? this.opts.dialogHeight : LAYOUT.dialogHeight;
            this.sizeSpring = {
                value: [barW0, barH0],
                velocity: [0, 0],
                target: [barW0, barH0],
                params: springParams(0.38, 0.75)
            };
            // 思考六点环：-1 隐 → 1 显
            this.dots = new Spring(-1, 0.5, 0.85);
            this.effectScale = new Spring(1, 0.5, 1);
            this.channels = {
                dialog: this.dialog.value, dotsResolved: -1, dotsAppear: 0, effectScale: 1, sharedResolved: 1
            };
        }

        async init() {
            if (!this.gl) throw new Error('webgl2_unavailable');
            const gl = this.gl;
            this.passes.background = link(gl, VERT_SRC, BACKGROUND_SRC);
            this.passes.dots = link(gl, VERT_SRC, DOTS_SRC);
            this.passes.compose = link(gl, VERT_SRC, COMPOSE_SRC);
            this.passes.glass = link(gl, VERT_SRC, GLASS_SRC);
            this.vao = gl.createVertexArray();
            gl.bindTexture(gl.TEXTURE_2D, this.fallbackTex = gl.createTexture());
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([18, 18, 24, 255]));
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            this.resize();
            window.addEventListener('resize', () => this.resize(), { passive: true });
            return this;
        }

        setBackground(url) {
            if (!url || !this.gl) return;
            const gl = this.gl;
            const image = new Image();
            image.onload = () => {
                if (!this.gl) return;
                const texture = gl.createTexture();
                gl.bindTexture(gl.TEXTURE_2D, texture);
                gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                const old = this.bg.texture;
                if (old && old !== this.fallbackTex) gl.deleteTexture(old);
                this.bg = { texture, width: image.naturalWidth || image.width, height: image.naturalHeight || image.height, ready: 1 };
            };
            image.onerror = () => { this.bg.ready = 0; };
            image.src = url;
        }

        /** mode: 'orb' | 'bar' — 玻璃在小圆球与长条之间形变 */
        setMode(mode) {
            const toBar = mode !== 'orb';
            this.dialog.setOptions(toBar ? 0.42 : 0.3, toBar ? 0.62 : 0.78);
            this.dialog.setTarget(toBar ? 1 : 0);
        }

        /** 长条态的尺寸（CSS px），可在 ask / answer 之间平滑过渡 */
        setBarSize(w, h) {
            this.opts.dialogWidth = w;
            this.opts.dialogHeight = h;
            if (this.sizeSpring) {
                this.sizeSpring.target[0] = w;
                this.sizeSpring.target[1] = h;
            }
        }

        /** 思考六点环开/关 */
        setThinking(on) {
            this.dots.setTarget(on ? 1 : -1);
            this.effectScale.setTarget(on ? 2 / 3 : 1);
        }

        resize() {
            if (!this.gl) return;
            const gl = this.gl;
            this.dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
            this.width = Math.max(1, Math.floor(this.canvas.clientWidth * this.dpr));
            this.height = Math.max(1, Math.floor(this.canvas.clientHeight * this.dpr));
            if (this.canvas.width !== this.width || this.canvas.height !== this.height) {
                this.canvas.width = this.width;
                this.canvas.height = this.height;
            }
            this._ensureTargets(this._layout());
            gl.viewport(0, 0, this.width, this.height);
        }

        /** 面板中心（CSS px，相对视口）；可用 opts.centerCss 指定 */
        _center() {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const c = this.opts.centerCss;
            if (typeof c === 'function') {
                const v = c();
                return [v[0] * this.dpr, v[1] * this.dpr];
            }
            if (Array.isArray(c)) return [c[0] * this.dpr, c[1] * this.dpr];
            return [this.width * 0.5, this.height * 0.5];
        }

        _layout() {
            const dialog = clamp(this.dialog.value, 0, 1);
            const breathe = Math.sin(this.time * 1.65) * 0.028 * (1 - dialog);
            const a = 1 + breathe;
            const margin = LAYOUT.margin * this.dpr;
            const ballW = typeof this.opts.ballWidth === 'number' ? this.opts.ballWidth : LAYOUT.ballWidth;
            const sizeNow = this.sizeSpring ? this.sizeSpring.value : null;
            const barW = sizeNow ? sizeNow[0] : (typeof this.opts.dialogWidth === 'number' ? this.opts.dialogWidth : LAYOUT.dialogWidth);
            const barH = sizeNow ? sizeNow[1] : (typeof this.opts.dialogHeight === 'number' ? this.opts.dialogHeight : LAYOUT.dialogHeight);
            const cornerMax = typeof this.opts.cornerMax === 'number' ? this.opts.cornerMax : LAYOUT.cornerMax;
            const base = ballW * this.dpr * a;
            const maxDialogW = Math.max(1, window.innerWidth - 48);
            const dw = clamp(barW, 120, maxDialogW) * this.dpr;
            const dh = barH * this.dpr;
            const innerW = base + (dw - base) * dialog;
            const innerH = base + (dh - base) * dialog;
            const panelW = innerW + margin * 2;
            const panelH = innerH + margin * 2;
            const effectW = Math.max(1, Math.round(innerW * EFFECT_SCALE_PX));
            const effectH = Math.max(1, Math.round(innerH * EFFECT_SCALE_PX));
            const half = Math.min(innerW, innerH) * 0.5;
            const corner = Math.min(half, half + (cornerMax * this.dpr - half) * Math.max(0, dialog));
            const center = this._center();
            const cx = center[0] - panelW * 0.5;
            const cy = center[1] - panelH * 0.5;
            const panelCenterY = cy + panelH * 0.5;
            return {
                margin,
                cornerRadius: corner,
                panelOrigin: [cx, cy],
                panelSize: [panelW, panelH],
                effectOrigin: [(this.width - effectW) * 0.5, panelCenterY - effectH * 0.5],
                effectSize: [effectW, effectH]
            };
        }

        /** 长条态内框（CSS px，相对视口），供 DOM 覆盖层对齐 */
        barRect() {
            const maxDialogW = Math.max(1, window.innerWidth - 48);
            const sizeNow = this.sizeSpring ? this.sizeSpring.value : null;
            const barW = sizeNow ? sizeNow[0] : (typeof this.opts.dialogWidth === 'number' ? this.opts.dialogWidth : LAYOUT.dialogWidth);
            const barH = sizeNow ? sizeNow[1] : (typeof this.opts.dialogHeight === 'number' ? this.opts.dialogHeight : LAYOUT.dialogHeight);
            const w = clamp(barW, 120, maxDialogW);
            const h = barH;
            const c = typeof this.opts.centerCss === 'function' ? this.opts.centerCss()
                : (Array.isArray(this.opts.centerCss) ? this.opts.centerCss : [window.innerWidth / 2, window.innerHeight / 2]);
            return { x: c[0] - w / 2, y: c[1] - h / 2, w, h };
        }

        _ensureTargets(L) {
            const gl = this.gl;
            const ew = L.effectSize[0], eh = L.effectSize[1];
            if (!this.effectTarget || this.effectTarget.width !== ew || this.effectTarget.height !== eh) {
                killTarget(gl, this.effectTarget);
                this.effectTarget = makeTarget(gl, ew, eh);
            }
            if (!this.sceneTarget || this.sceneTarget.width !== this.width || this.sceneTarget.height !== this.height) {
                killTarget(gl, this.sceneTarget);
                this.sceneTarget = makeTarget(gl, this.width, this.height);
            }
        }

        _uniforms(L) {
            const ch = this.channels;
            const res = [this.width, this.height];
            return {
                background: {
                    uResolution: res,
                    uTextureSize: [this.bg.width, this.bg.height],
                    uCanvasSize: res,
                    uBackgroundReady: this.bg.ready
                },
                dots: {
                    uResolution: L.effectSize,
                    uTime: this.time,
                    uMouse: [0, 0, 0, 0],
                    uDotsResolved: ch.dotsResolved,
                    uEffectScale: ch.effectScale,
                    uAnchor: [0.5, 0.5],
                    uRotation: 0.7,
                    uRingRadius: 0.55,
                    uDotRadius: 0.12,
                    uPairOffset: 0.085,
                    uPairSmoothness: 0.2,
                    uSmoothness: 0.2,
                    uProgress0: 0, uProgress1: 0, uProgress2: 0,
                    uProgress3: 0, uProgress4: 0, uProgress5: 0,
                    uScaleDuration: 2,
                    uScaleStagger: 0.167,
                    uScaleMin: 0.001,
                    uScaleMax: 0.65,
                    uGlowIntensity: 0.04,
                    uFalloffPower: 0.7,
                    uGlowFadeStart: 0,
                    uGlowFadeEnd: 0.7,
                    uDotsAberration: -0.05,
                    uCenterCore: 0.5,
                    uDotsScale: 1,
                    uAppear: ch.dotsAppear
                },
                compose: {
                    uResolution: res,
                    uCanvasSize: res,
                    uEffectOrigin: L.effectOrigin,
                    uEffectSize: L.effectSize,
                    uContainer: this.containerStrength * ch.sharedResolved,
                    uContainerBlack: CONTAINER.black,
                    uContainerFade: CONTAINER.fade,
                    uContainerGauss: CONTAINER.gauss
                },
                glass: {
                    uResolution: res,
                    uPanelSize: L.panelSize,
                    uCanvasSize: res,
                    uPanelOrigin: L.panelOrigin,
                    uMarginPx: L.margin,
                    uCornerRadius: L.cornerRadius,
                    uHeight: 18 * this.dpr,
                    uCurvature: 1,
                    uRefractAmount: -56 * this.dpr,
                    uAngle: 0,
                    uGradRadialMix: 0.08,
                    uKeyAngle: Math.PI * 0.25,
                    uFillAngle: Math.PI * 1.25,
                    uHlHeight: 2.2 * this.dpr,
                    uHlCut: 0.52,
                    uHlNorm: 8,
                    uHlAmount: 0.72,
                    uHlCurv: 1,
                    uShadowAmount: 0.4,
                    uCausticAmount: 1.6,
                    uShadowOffsetY: 0.3,
                    uCausticOffsetY: -1,
                    uProjectionSoftness: 4.2 * this.dpr
                }
            };
        }

        _draw(pass, uniforms, textures) {
            const gl = this.gl;
            gl.useProgram(pass.program);
            gl.bindVertexArray(this.vao);
            setUniforms(gl, pass, uniforms);
            setTextures(gl, pass, textures);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }

        _premult(on) {
            const gl = this.gl;
            if (!on) { gl.disable(gl.BLEND); return; }
            gl.enable(gl.BLEND);
            gl.blendEquation(gl.FUNC_ADD);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        }

        _step(dt) {
            this.time += dt;
            const dialog = this.dialog.step(dt);
            const dotsV = this.dots.step(dt);
            const effectScale = this.effectScale.step(dt);
            if (this.sizeSpring) {
                const s = this.sizeSpring;
                for (let i = 0; i < 2; i++) {
                    const r = integrate(s.value[i], s.velocity[i], s.target[i], s.params, dt);
                    s.value[i] = r[0];
                    s.velocity[i] = r[1];
                }
            }
            this.channels = {
                dialog: clamp(dialog, 0, 1),
                dotsResolved: dotsV,
                dotsAppear: clamp(dotsV, 0, 1),
                effectScale,
                sharedResolved: 1
            };
        }

        render() {
            if (!this.gl || !this.channels) return;
            const gl = this.gl;
            const L = this._layout();
            this._ensureTargets(L);
            const u = this._uniforms(L);
            const bgTex = this.bg.texture || this.fallbackTex;

            // 1) effect FBO：思考六点环
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.effectTarget.framebuffer);
            gl.viewport(0, 0, this.effectTarget.width, this.effectTarget.height);
            this._premult(false);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            this._premult(true);
            if (this.channels.dotsAppear > 0.001) this._draw(this.passes.dots, u.dots);
            this._premult(false);

            // 2) scene FBO：壁纸 + 暗容器 + 光效
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneTarget.framebuffer);
            gl.viewport(0, 0, this.width, this.height);
            gl.clearColor(0, 0, 0, 1);
            gl.clear(gl.COLOR_BUFFER_BIT);
            this._draw(this.passes.background, u.background, [{ name: 'uBackground', texture: bgTex }]);
            this._premult(true);
            this._draw(this.passes.compose, u.compose, [{ name: 'uEffectTexture', texture: this.effectTarget.texture }]);
            this._premult(false);

            // 3) 默认帧缓冲：玻璃折射，形状外透明
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, this.width, this.height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            this._draw(this.passes.glass, u.glass, [{ name: 'uSceneTexture', texture: this.sceneTarget.texture }]);
        }

        start() {
            if (this.running) return;
            this.running = true;
            this._last = performance.now();
            const tick = (now) => {
                if (!this.running) return;
                const dt = Math.min(0.05, (now - this._last) / 1000);
                this._last = now;
                this._step(dt);
                this.render();
                this._raf = requestAnimationFrame(tick);
            };
            this._raf = requestAnimationFrame(tick);
        }

        stop() {
            this.running = false;
            if (this._raf) cancelAnimationFrame(this._raf);
            this._raf = 0;
        }

        destroy() {
            this.stop();
            const gl = this.gl;
            if (!gl) return;
            killTarget(gl, this.effectTarget);
            killTarget(gl, this.sceneTarget);
            Object.values(this.passes).forEach(p => gl.deleteProgram(p.program));
            if (this.bg.texture && this.bg.texture !== this.fallbackTex) gl.deleteTexture(this.bg.texture);
            if (this.fallbackTex) gl.deleteTexture(this.fallbackTex);
            if (this.vao) gl.deleteVertexArray(this.vao);
            const lose = gl.getExtension('WEBGL_lose_context');
            if (lose) lose.loseContext();
            this.gl = null;
            this.passes = {};
        }
    }

    /* ================= 对外 API ================= */
    window.DaolaGlass = {
        LAYOUT,
        supported() {
            try {
                return !!document.createElement('canvas').getContext('webgl2');
            } catch (_) { return false; }
        },
        create(canvas, opts) {
            return new Glass(canvas, opts);
        }
    };
})();
