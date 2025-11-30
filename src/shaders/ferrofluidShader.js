/**
 * Chromatic Ferrofluid Refraction Shader
 * 
 * A complex raymarching shader implementing:
 * - Mandelbulb/Gyroid fractal interpolation
 * - Procedural IBL (Image Based Lighting)
 * - Volumetric god-rays
 * - High-index refraction (glass/diamond + mercury)
 * - Soft shadows and ambient occlusion
 * 
 * NO OPTIMIZATION - Maximum visual fidelity
 */

export const ferrofluidVertexShader = /* glsl */ `
  precision highp float;
  
  varying vec2 vUv;
  varying vec3 vPosition;
  
  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const ferrofluidFragmentShader = /* glsl */ `
  precision highp float;
  
  #define MAX_STEPS 256
  #define MAX_DIST 100.0
  #define SURF_DIST 0.0001
  #define PI 3.14159265359
  #define TAU 6.28318530718
  #define EPSILON 0.0001
  
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uMouseSpeed;
  
  varying vec2 vUv;
  varying vec3 vPosition;
  
  // ============================================================
  // ROTATION MATRICES
  // ============================================================
  mat2 rot2D(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat2(c, -s, s, c);
  }
  
  mat3 rotateX(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
  }
  
  mat3 rotateY(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
  }
  
  mat3 rotateZ(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat3(c, -s, 0.0, s, c, 0.0, 0.0, 0.0, 1.0);
  }
  
  // ============================================================
  // NOISE FUNCTIONS
  // ============================================================
  float hash(float n) {
    return fract(sin(n) * 43758.5453123);
  }
  
  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  
  vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
  }
  
  float noise3D(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    
    float n = i.x + i.y * 57.0 + 113.0 * i.z;
    
    float res = mix(
      mix(
        mix(hash(n + 0.0), hash(n + 1.0), f.x),
        mix(hash(n + 57.0), hash(n + 58.0), f.x),
        f.y
      ),
      mix(
        mix(hash(n + 113.0), hash(n + 114.0), f.x),
        mix(hash(n + 170.0), hash(n + 171.0), f.x),
        f.y
      ),
      f.z
    );
    return res;
  }
  
  float fbm(vec3 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    
    for(int i = 0; i < 8; i++) {
      value += amplitude * noise3D(p * frequency);
      amplitude *= 0.5;
      frequency *= 2.0;
    }
    return value;
  }
  
  // ============================================================
  // SDF PRIMITIVES
  // ============================================================
  float sdSphere(vec3 p, float r) {
    return length(p) - r;
  }
  
  float sdBox(vec3 p, vec3 b) {
    vec3 q = abs(p) - b;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
  }
  
  float sdTorus(vec3 p, vec2 t) {
    vec2 q = vec2(length(p.xz) - t.x, p.y);
    return length(q) - t.y;
  }
  
  // ============================================================
  // SMOOTH OPERATIONS
  // ============================================================
  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }
  
  float smax(float a, float b, float k) {
    return -smin(-a, -b, k);
  }
  
  // ============================================================
  // GYROID FUNCTION - Infinite minimal surface
  // ============================================================
  float gyroid(vec3 p, float scale, float thickness) {
    p *= scale;
    float g = sin(p.x) * cos(p.y) + sin(p.y) * cos(p.z) + sin(p.z) * cos(p.x);
    return abs(g) / scale - thickness;
  }
  
  // ============================================================
  // MANDELBULB FRACTAL
  // Power-8 Mandelbulb with full iteration depth
  // ============================================================
  float mandelbulb(vec3 p, float power) {
    vec3 z = p;
    float dr = 1.0;
    float r = 0.0;
    
    for(int i = 0; i < 15; i++) {
      r = length(z);
      if(r > 2.0) break;
      
      // Convert to polar coordinates
      float theta = acos(z.z / r);
      float phi = atan(z.y, z.x);
      dr = pow(r, power - 1.0) * power * dr + 1.0;
      
      // Scale and rotate
      float zr = pow(r, power);
      theta = theta * power;
      phi = phi * power;
      
      // Convert back to cartesian
      z = zr * vec3(
        sin(theta) * cos(phi),
        sin(phi) * sin(theta),
        cos(theta)
      );
      z += p;
    }
    return 0.5 * log(r) * r / dr;
  }
  
  // ============================================================
  // METABALL / FERROFLUID SURFACE
  // ============================================================
  float metaballs(vec3 p, float time) {
    float d = 1e10;
    
    // Dynamic metaball positions influenced by mouse
    vec3 mouseInfluence = vec3(uMouse.x, uMouse.y, 0.0) * 0.5;
    
    // Multiple spheres that merge smoothly
    for(int i = 0; i < 7; i++) {
      float fi = float(i);
      float angle = fi * TAU / 7.0 + time * 0.3;
      float radius = 0.8 + 0.3 * sin(time * 0.5 + fi);
      
      vec3 offset = vec3(
        cos(angle) * radius,
        sin(angle + time * 0.2) * 0.5,
        sin(angle) * radius
      );
      
      // Add mouse influence
      offset += mouseInfluence * sin(fi * 0.5 + time);
      
      float sphereRadius = 0.25 + 0.1 * sin(time * 0.7 + fi * 1.3);
      float sphere = sdSphere(p - offset, sphereRadius);
      
      d = smin(d, sphere, 0.3);
    }
    
    // Central core
    d = smin(d, sdSphere(p, 0.4 + 0.1 * sin(time * 0.4)), 0.4);
    
    return d;
  }
  
  // ============================================================
  // MAIN SDF SCENE
  // Combines Gyroid, Mandelbulb, and Metaballs
  // ============================================================
  float sdfScene(vec3 p) {
    float time = uTime * 0.3;
    
    // Apply rotation based on time and mouse
    mat3 rotation = rotateY(time * 0.2 + uMouse.x * 0.3) * 
                    rotateX(time * 0.15 + uMouse.y * 0.2);
    vec3 rotatedP = rotation * p;
    
    // Base metaball structure
    float metaballSurface = metaballs(rotatedP, time);
    
    // Gyroid pattern - creates organic cellular structure
    float gyroidPattern = gyroid(rotatedP + vec3(time * 0.1), 4.0, 0.03);
    
    // Mandelbulb fractal for complexity
    vec3 mandelbulbP = rotatedP * 1.5;
    float power = 8.0 + 2.0 * sin(time * 0.2);
    float fractal = mandelbulb(mandelbulbP, power) / 1.5;
    
    // Blend between surfaces based on distance and time
    float blendFactor = 0.5 + 0.5 * sin(time * 0.3);
    
    // Complex surface: metaballs carved by gyroid, influenced by mandelbulb
    float surface = metaballSurface;
    
    // Add gyroid carving effect
    surface = smax(surface, -gyroidPattern * 0.5, 0.1);
    
    // Blend with mandelbulb
    surface = smin(surface, fractal * 0.8, 0.2 * blendFactor);
    
    // Add noise displacement for organic feel
    vec3 noiseP = rotatedP * 3.0 + time * 0.2;
    float noiseDisp = fbm(noiseP) * 0.08;
    surface += noiseDisp;
    
    return surface * 0.8;
  }
  
  // ============================================================
  // NORMAL CALCULATION
  // Central difference method for accuracy
  // ============================================================
  vec3 calcNormal(vec3 p) {
    vec2 e = vec2(EPSILON, 0.0);
    return normalize(vec3(
      sdfScene(p + e.xyy) - sdfScene(p - e.xyy),
      sdfScene(p + e.yxy) - sdfScene(p - e.yxy),
      sdfScene(p + e.yyx) - sdfScene(p - e.yyx)
    ));
  }
  
  // ============================================================
  // RAYMARCHING
  // ============================================================
  float rayMarch(vec3 ro, vec3 rd) {
    float dO = 0.0;
    
    for(int i = 0; i < MAX_STEPS; i++) {
      vec3 p = ro + rd * dO;
      float dS = sdfScene(p);
      dO += dS;
      
      if(dO > MAX_DIST || abs(dS) < SURF_DIST) break;
    }
    
    return dO;
  }
  
  // ============================================================
  // SOFT SHADOWS
  // Variable penumbra soft shadows
  // ============================================================
  float softShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
    float res = 1.0;
    float t = mint;
    
    for(int i = 0; i < 64; i++) {
      if(t >= maxt) break;
      
      float h = sdfScene(ro + rd * t);
      
      if(h < SURF_DIST) return 0.0;
      
      res = min(res, k * h / t);
      t += h;
    }
    
    return clamp(res, 0.0, 1.0);
  }
  
  // ============================================================
  // AMBIENT OCCLUSION
  // Multiple sample AO for soft contact shadows
  // ============================================================
  float ambientOcclusion(vec3 p, vec3 n) {
    float occ = 0.0;
    float sca = 1.0;
    
    for(int i = 0; i < 8; i++) {
      float h = 0.01 + 0.12 * float(i) / 7.0;
      float d = sdfScene(p + h * n);
      occ += (h - d) * sca;
      sca *= 0.85;
    }
    
    return clamp(1.0 - 1.5 * occ, 0.0, 1.0);
  }
  
  // ============================================================
  // PROCEDURAL IBL (Image Based Lighting)
  // Generates environment map via code
  // ============================================================
  vec3 proceduralIBL(vec3 rd, float roughness) {
    // Sky gradient
    float t = 0.5 * (rd.y + 1.0);
    vec3 sky = mix(
      vec3(0.05, 0.02, 0.1),  // Deep purple/black horizon
      vec3(0.0, 0.0, 0.02),   // Near black zenith
      t
    );
    
    // Procedural "stars" / distant lights
    vec3 stars = vec3(0.0);
    for(int i = 0; i < 5; i++) {
      float fi = float(i);
      vec3 lightDir = normalize(vec3(
        sin(fi * 1.7 + uTime * 0.1),
        cos(fi * 2.3 + uTime * 0.05) * 0.5 + 0.5,
        cos(fi * 1.3 + uTime * 0.08)
      ));
      
      float intensity = pow(max(dot(rd, lightDir), 0.0), 256.0 / (1.0 + roughness * 128.0));
      
      // Chromatic light colors
      vec3 lightColor = 0.5 + 0.5 * cos(TAU * (fi / 5.0 + vec3(0.0, 0.33, 0.67)));
      stars += intensity * lightColor * 2.0;
    }
    
    // Ground reflection
    float ground = smoothstep(-0.1, 0.0, rd.y);
    vec3 groundColor = vec3(0.02, 0.01, 0.03);
    
    // Nebula-like formations
    vec3 nebulaP = rd * 3.0 + uTime * 0.02;
    float nebula = fbm(nebulaP) * 0.3;
    vec3 nebulaColor = vec3(0.1, 0.02, 0.15) * nebula;
    
    return mix(groundColor, sky + stars + nebulaColor, ground);
  }
  
  // ============================================================
  // FRESNEL
  // Schlick approximation
  // ============================================================
  float fresnel(float cosTheta, float f0) {
    return f0 + (1.0 - f0) * pow(1.0 - cosTheta, 5.0);
  }
  
  vec3 fresnelVec(float cosTheta, vec3 f0) {
    return f0 + (1.0 - f0) * pow(1.0 - cosTheta, 5.0);
  }
  
  // ============================================================
  // REFRACTION
  // High-index material (glass/diamond)
  // ============================================================
  vec3 refract2(vec3 I, vec3 N, float eta) {
    float cosI = -dot(N, I);
    float sinT2 = eta * eta * (1.0 - cosI * cosI);
    
    if(sinT2 > 1.0) {
      // Total internal reflection
      return reflect(I, N);
    }
    
    float cosT = sqrt(1.0 - sinT2);
    return eta * I + (eta * cosI - cosT) * N;
  }
  
  // ============================================================
  // VOLUMETRIC GOD RAYS
  // ============================================================
  vec3 godRays(vec3 ro, vec3 rd, float maxDist) {
    vec3 lightPos = vec3(2.0, 3.0, -2.0);
    vec3 accumColor = vec3(0.0);
    
    float stepSize = maxDist / 32.0;
    
    for(int i = 0; i < 32; i++) {
      vec3 p = ro + rd * stepSize * float(i);
      
      // Light contribution at this point
      vec3 toLight = lightPos - p;
      float lightDist = length(toLight);
      vec3 lightDir = toLight / lightDist;
      
      // Check if light is blocked
      float shadowDist = rayMarch(p + lightDir * 0.01, lightDir);
      
      if(shadowDist > lightDist) {
        // Light reaches this point
        float density = 0.02;
        float attenuation = 1.0 / (1.0 + lightDist * lightDist * 0.1);
        
        // Add some noise for variation
        float noise = noise3D(p * 5.0 + uTime);
        density *= 0.5 + noise * 0.5;
        
        vec3 rayColor = vec3(0.9, 0.8, 1.0) * density * attenuation;
        accumColor += rayColor;
      }
    }
    
    return accumColor;
  }
  
  // ============================================================
  // MERCURY/CHROME MATERIAL
  // ============================================================
  vec3 mercuryMaterial(vec3 p, vec3 n, vec3 rd, vec3 ro) {
    // Base metallic color - liquid chrome
    vec3 baseColor = vec3(0.85, 0.85, 0.9);
    
    // Fresnel for metal
    float NdotV = max(dot(n, -rd), 0.0);
    vec3 f0 = vec3(0.95, 0.93, 0.88); // Mercury-like high reflectance
    vec3 fresn = fresnelVec(NdotV, f0);
    
    // Reflection
    vec3 reflDir = reflect(rd, n);
    vec3 reflColor = proceduralIBL(reflDir, 0.1);
    
    // Refraction with high IOR (diamond-like: 2.42)
    float ior = 2.42;
    vec3 refrDir = refract2(rd, n, 1.0 / ior);
    
    // Secondary ray for refraction
    float refrDist = rayMarch(p - n * 0.01, refrDir);
    vec3 refrPoint = p + refrDir * refrDist;
    vec3 refrNormal = calcNormal(refrPoint);
    
    // Exit refraction
    vec3 exitDir = refract2(refrDir, -refrNormal, ior);
    vec3 refrColor = proceduralIBL(exitDir, 0.2);
    
    // Chromatic dispersion in refraction
    vec3 dispersion = vec3(0.0);
    float dispersionStrength = 0.03;
    for(int i = 0; i < 3; i++) {
      float offsetIor = ior + float(i - 1) * dispersionStrength;
      vec3 dispRefrDir = refract2(rd, n, 1.0 / offsetIor);
      vec3 dispColor = proceduralIBL(dispRefrDir, 0.2);
      dispersion[i] = dispColor[i];
    }
    
    // Combine reflection and refraction
    vec3 color = mix(dispersion, reflColor * fresn, fresn.r);
    
    // Add iridescence
    float iridescence = sin(NdotV * 10.0 + uTime) * 0.5 + 0.5;
    vec3 iridColor = 0.5 + 0.5 * cos(TAU * (iridescence + vec3(0.0, 0.33, 0.67)));
    color = mix(color, color * iridColor, 0.3);
    
    // Soft shadows
    vec3 lightDir = normalize(vec3(1.0, 2.0, -1.0));
    float shadow = softShadow(p + n * 0.01, lightDir, 0.01, 5.0, 16.0);
    
    // Ambient occlusion
    float ao = ambientOcclusion(p, n);
    
    // Apply lighting
    float diffuse = max(dot(n, lightDir), 0.0);
    vec3 halfVec = normalize(lightDir - rd);
    float spec = pow(max(dot(n, halfVec), 0.0), 256.0);
    
    vec3 lighting = vec3(0.02) + // Ambient
                    diffuse * shadow * vec3(1.0, 0.98, 0.95) * 0.5 + // Diffuse
                    spec * shadow * vec3(1.0) * 2.0; // Specular
    
    color *= lighting * ao;
    
    // Add subsurface scattering simulation
    float sss = pow(max(dot(rd, -lightDir), 0.0), 3.0) * 0.3;
    color += vec3(0.2, 0.1, 0.3) * sss;
    
    return color;
  }
  
  // ============================================================
  // MAIN RENDER
  // ============================================================
  void main() {
    // Normalized coordinates
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
    
    // Camera setup
    vec3 ro = vec3(0.0, 0.0, -3.5);
    vec3 rd = normalize(vec3(uv, 1.0));
    
    // Camera rotation based on mouse
    float camRotY = uMouse.x * 0.3;
    float camRotX = uMouse.y * 0.2;
    
    mat3 camRot = rotateY(camRotY) * rotateX(camRotX);
    rd = camRot * rd;
    ro = camRot * ro;
    
    // Background
    vec3 col = proceduralIBL(rd, 1.0);
    
    // Raymarch
    float d = rayMarch(ro, rd);
    
    if(d < MAX_DIST) {
      vec3 p = ro + rd * d;
      vec3 n = calcNormal(p);
      
      // Apply mercury/chrome material
      col = mercuryMaterial(p, n, rd, ro);
      
      // Add volumetric god rays
      col += godRays(ro, rd, d) * 0.5;
    }
    
    // Add atmospheric fog
    float fogAmount = 1.0 - exp(-d * 0.05);
    vec3 fogColor = vec3(0.02, 0.01, 0.04);
    col = mix(col, fogColor, fogAmount * 0.3);
    
    // Tone mapping (ACES approximation)
    col = col / (col + vec3(1.0));
    col = pow(col, vec3(1.0 / 2.2));
    
    // Vignette
    float vignette = 1.0 - dot(vUv - 0.5, vUv - 0.5) * 1.5;
    col *= vignette;
    
    gl_FragColor = vec4(col, 1.0);
  }
`;
