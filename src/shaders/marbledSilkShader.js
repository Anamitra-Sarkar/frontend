/**
 * Living Marbled Silk Canvas Shader
 * 
 * An elegant, tactile, organic textile background inspired by hand-marbled ink on silk.
 * Features:
 * - Deep near-black base with muted marbling veins
 * - Silk-like anisotropic sheen
 * - Soft fabric folds and breathing animation
 * - Interactive cursor wake and ripple effects
 * - Micro-normal texture for thread/fiber detail
 * 
 * Design: No glassmorphism, no space/universe visuals - tactile, hand-crafted, premium
 */

export const marbledSilkVertexShader = /* glsl */ `
  precision highp float;
  
  varying vec2 vUv;
  varying vec3 vPosition;
  
  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const marbledSilkFragmentShader = /* glsl */ `
  precision highp float;
  
  #define PI 3.14159265359
  #define TAU 6.28318530718
  
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uMouseSpeed;
  uniform float uMotionAmount;      // 0.0 = static, 1.0 = full motion
  uniform float uSheenIntensity;    // Sheen highlight strength
  uniform vec3 uAccentColor1;       // Deep indigo
  uniform vec3 uAccentColor2;       // Warm clay
  uniform float uReducedMotion;     // 1.0 = reduced motion mode
  uniform float uClickTime;         // Time since last click for ripple
  uniform vec2 uClickPosition;      // Position of last click
  
  varying vec2 vUv;
  varying vec3 vPosition;
  
  // ============================================================
  // NOISE FUNCTIONS - for organic marbling effect
  // ============================================================
  
  // Simple hash function
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  
  // 2D noise
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  
  // Fractal Brownian Motion - creates organic layered noise
  float fbm(vec2 p, int octaves) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    
    for (int i = 0; i < 6; i++) {
      if (i >= octaves) break;
      value += amplitude * noise(p * frequency);
      amplitude *= 0.5;
      frequency *= 2.0;
    }
    return value;
  }
  
  // ============================================================
  // MARBLING FLOW MAP
  // Creates swirling vein-like patterns reminiscent of hand-marbled paper
  // ============================================================
  
  vec2 flowField(vec2 p, float time) {
    float animSpeed = mix(0.0, 0.08, uMotionAmount);
    float t = time * animSpeed;
    
    // Multiple layers of flow for organic feel
    float angle1 = fbm(p * 1.5 + t, 4) * TAU;
    float angle2 = fbm(p * 0.8 - t * 0.5, 3) * TAU;
    
    vec2 flow1 = vec2(cos(angle1), sin(angle1));
    vec2 flow2 = vec2(cos(angle2), sin(angle2));
    
    return normalize(mix(flow1, flow2, 0.5));
  }
  
  // Marbling veins - simulates ink spreading on water
  float marbleVeins(vec2 p, float time) {
    float animSpeed = mix(0.0, 0.05, uMotionAmount);
    float t = time * animSpeed;
    
    // Base marbling pattern
    vec2 q = p;
    q += flowField(p, time) * 0.3;
    
    float pattern = 0.0;
    
    // Layer 1: Large flowing veins
    pattern += fbm(q * 2.0 + t * 0.3, 5) * 0.5;
    
    // Layer 2: Medium detail veins
    pattern += fbm(q * 4.0 - t * 0.2, 4) * 0.3;
    
    // Layer 3: Fine veining
    pattern += fbm(q * 8.0 + t * 0.1, 3) * 0.2;
    
    // Create vein edges - sharpen the pattern slightly
    pattern = pow(pattern, 0.9);
    
    return pattern;
  }
  
  // ============================================================
  // ANISOTROPIC SHEEN
  // Directional highlights that simulate silk fabric reflection
  // ============================================================
  
  float anisotropicSheen(vec2 uv, vec2 normal, vec2 viewDir, float roughness) {
    // Tangent direction along fabric weave
    vec2 tangent = normalize(vec2(1.0, 0.3));
    
    // Calculate anisotropic highlight
    float NoH = max(dot(normal, normalize(viewDir + vec2(0.0, 1.0))), 0.0);
    float ToH = dot(tangent, normalize(viewDir + vec2(0.0, 1.0)));
    
    // Ward-like anisotropic distribution
    float aniso = exp(-2.0 * ToH * ToH / (roughness * roughness));
    float highlight = pow(NoH, 32.0) * aniso;
    
    return highlight * uSheenIntensity;
  }
  
  // ============================================================
  // MICRO-NORMAL TEXTURE
  // Simulates thread/fiber detail at micro scale
  // ============================================================
  
  // Thread texture scale constants
  #define THREAD_SCALE_PRIMARY 200.0
  #define THREAD_SCALE_SECONDARY 150.0
  #define THREAD_DETAIL_SCALE 500.0
  
  vec2 threadNormal(vec2 uv, float scale) {
    float thread = sin(uv.x * scale * THREAD_SCALE_PRIMARY) * sin(uv.y * scale * THREAD_SCALE_PRIMARY);
    thread += sin((uv.x + uv.y) * scale * THREAD_SCALE_SECONDARY) * 0.5;
    
    // Calculate normal from thread pattern
    float eps = 0.001;
    float dx = sin((uv.x + eps) * scale * THREAD_SCALE_PRIMARY) * sin(uv.y * scale * THREAD_SCALE_PRIMARY) - thread;
    float dy = sin(uv.x * scale * THREAD_SCALE_PRIMARY) * sin((uv.y + eps) * scale * THREAD_SCALE_PRIMARY) - thread;
    
    return normalize(vec2(dx, dy)) * 0.05;
  }
  
  // ============================================================
  // FOLD DISPLACEMENT
  // Subtle fabric fold animation - breathing effect
  // ============================================================
  
  float foldDisplacement(vec2 uv, float time) {
    float animSpeed = mix(0.0, 0.3, uMotionAmount);
    float t = time * animSpeed;
    
    // Very slow, large-scale fold movement
    float fold1 = sin(uv.x * 2.0 + t * 0.5) * sin(uv.y * 1.5 + t * 0.3);
    float fold2 = sin(uv.x * 1.5 - t * 0.4) * sin(uv.y * 2.0 + t * 0.2);
    
    // Combine folds with very small amplitude
    float folds = (fold1 + fold2) * 0.015;
    
    return folds;
  }
  
  // ============================================================
  // CURSOR WAKE EFFECT
  // Localized displacement that follows cursor
  // ============================================================
  
  float cursorWake(vec2 uv, vec2 mouse, float time) {
    vec2 mouseNorm = (mouse + 1.0) * 0.5; // Convert from [-1,1] to [0,1]
    float dist = length(uv - mouseNorm);
    
    // Wake radius and falloff
    float wakeRadius = 0.15;
    float wake = smoothstep(wakeRadius, 0.0, dist);
    
    // Add ripple effect
    float ripple = sin(dist * 30.0 - time * 3.0) * 0.5 + 0.5;
    ripple *= smoothstep(wakeRadius, wakeRadius * 0.3, dist);
    
    return (wake * 0.3 + ripple * 0.1) * uMotionAmount;
  }
  
  // ============================================================
  // CLICK RIPPLE EFFECT
  // Expanding ripple from click position
  // ============================================================
  
  float clickRipple(vec2 uv, vec2 clickPos, float timeSinceClick) {
    if (timeSinceClick > 3.0) return 0.0; // Ripple fades after 3 seconds
    
    vec2 clickNorm = (clickPos + 1.0) * 0.5;
    float dist = length(uv - clickNorm);
    
    // Expanding ring
    float ringRadius = timeSinceClick * 0.3;
    float ringWidth = 0.05;
    float ring = smoothstep(ringWidth, 0.0, abs(dist - ringRadius));
    
    // Fade out over time
    float fade = 1.0 - timeSinceClick / 3.0;
    
    return ring * fade * 0.2 * uMotionAmount;
  }
  
  // ============================================================
  // MAIN RENDER
  // ============================================================
  
  void main() {
    vec2 uv = vUv;
    float time = uTime;
    
    // Apply motion reduction if enabled
    float motion = mix(uMotionAmount, 0.0, uReducedMotion);
    
    // ---- FOLD DISPLACEMENT ----
    float fold = foldDisplacement(uv, time);
    vec2 foldedUV = uv + vec2(fold, fold * 0.5);
    
    // ---- CURSOR INTERACTION ----
    float wake = cursorWake(uv, uMouse, time);
    float ripple = clickRipple(uv, uClickPosition, uTime - uClickTime);
    
    // ---- MARBLING PATTERN ----
    float marble = marbleVeins(foldedUV, time);
    
    // Add interaction effects to marbling
    marble += wake * 0.1;
    marble += ripple * 0.05;
    
    // ---- COLOR PALETTE ----
    // Deep near-black base
    vec3 baseColor = vec3(0.015, 0.015, 0.02);
    
    // Accent colors: charcoal, deep indigo, warm clay
    vec3 charcoal = vec3(0.05, 0.045, 0.055);
    vec3 indigo = uAccentColor1;   // Default: vec3(0.04, 0.035, 0.08)
    vec3 clay = uAccentColor2;     // Default: vec3(0.08, 0.05, 0.04)
    
    // Create marbled color by mixing based on pattern
    vec3 veinColor = mix(charcoal, indigo, smoothstep(0.2, 0.6, marble));
    veinColor = mix(veinColor, clay, smoothstep(0.4, 0.85, marble) * 0.5);
    
    // Blend veins with base - increased visibility
    vec3 color = mix(baseColor, veinColor, marble * 0.7);
    
    // ---- ANISOTROPIC SHEEN ----
    vec2 viewDir = normalize(uMouse - (uv * 2.0 - 1.0));
    vec2 microNormal = threadNormal(uv, 1.0);
    vec2 surfaceNormal = vec2(0.0, 1.0) + microNormal;
    
    float sheen = anisotropicSheen(uv, surfaceNormal, viewDir, 0.3);
    
    // Sheen color - subtle warm/cool shift
    vec3 sheenColor = mix(vec3(0.8, 0.78, 0.85), vec3(0.85, 0.82, 0.78), uv.x);
    color += sheenColor * sheen * 0.08;
    
    // ---- THREAD TEXTURE ----
    float threadDetail = (noise(uv * THREAD_DETAIL_SCALE) - 0.5) * 0.02;
    color += threadDetail;
    
    // ---- SOFT SHADOWS FROM FOLDS ----
    float foldShadow = fold * 2.0;
    color *= 1.0 - abs(foldShadow) * 0.3;
    
    // ---- WAKE HIGHLIGHT ----
    color += vec3(0.03) * wake;
    
    // ---- VIGNETTE ----
    float vignette = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.8;
    color *= vignette;
    
    // ---- FINAL OUTPUT ----
    // Keep the dark, muted aesthetic
    // No gamma correction needed as post-processing handles tone mapping
    color = clamp(color, 0.0, 0.2);
    
    gl_FragColor = vec4(color, 1.0);
  }
`;

// Static fallback shader for low-power mode
export const marbledSilkStaticFragmentShader = /* glsl */ `
  precision highp float;
  
  uniform vec2 uResolution;
  uniform vec3 uAccentColor1;
  uniform vec3 uAccentColor2;
  
  varying vec2 vUv;
  
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  
  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }
  
  void main() {
    vec2 uv = vUv;
    
    // Static marbling pattern
    float marble = fbm(uv * 3.0);
    marble += fbm(uv * 6.0) * 0.5;
    marble = pow(marble, 0.9);
    
    // Colors
    vec3 baseColor = vec3(0.015, 0.015, 0.02);
    vec3 charcoal = vec3(0.05, 0.045, 0.055);
    vec3 indigo = uAccentColor1;
    vec3 clay = uAccentColor2;
    
    vec3 veinColor = mix(charcoal, indigo, smoothstep(0.2, 0.6, marble));
    veinColor = mix(veinColor, clay, smoothstep(0.4, 0.85, marble) * 0.5);
    
    vec3 color = mix(baseColor, veinColor, marble * 0.7);
    
    // Vignette
    float vignette = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.8;
    color *= vignette;
    
    color = clamp(color, 0.0, 0.2);
    
    gl_FragColor = vec4(color, 1.0);
  }
`;
