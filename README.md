# Chromatic Ferrofluid Portfolio

A next-generation portfolio frontend that pushes the boundaries of what's possible in a web browser. The design features a "Living Marbled Silk Canvas" — an elegant, tactile, organic textile background inspired by hand-marbled ink on silk.

## Features

### Living Marbled Silk Canvas Background
- **Deep near-black base** with muted marbling veins
- **Silk-like anisotropic sheen** with directional highlights
- **Soft fabric folds** and breathing animation
- **Interactive cursor wake** and ripple effects
- **Micro-thread texture** for authentic fabric feel
- **Accessibility-first design** with reduced motion support

### Post-Processing Effects
- **Subtle Bloom**: Enhances sheen highlights (small radius, high threshold)
- **Film Grain**: Very subtle for premium analog feel
- **SMAA Antialiasing**: High-quality edge smoothing
- **Vignette**: Dramatic framing and text contrast
- **ACES Tone Mapping**: Cinematic color management

### Interactions
- Cursor wake effect follows pointer movement
- Click/tap ripple effects
- Keyboard focus wake for accessibility
- Glitch text effects on hover

### Accessibility
- Respects `prefers-reduced-motion` system preference
- Manual motion toggle button (Play/Pause)
- Low-power mode fallback for mobile devices
- Text contrast overlay for hero content legibility
- Keyboard focus tracking for screen reader users

## Tech Stack

- **Framework**: React 19
- **3D Rendering**: React Three Fiber (R3F)
- **Shader System**: Custom GLSL marbled silk shader
- **Post-Processing**: @react-three/postprocessing
- **Build Tool**: Vite

## Dependencies

```json
{
  "@react-three/fiber": "^9.x",
  "@react-three/drei": "^10.x",
  "@react-three/postprocessing": "^3.x",
  "three": "^0.181.x",
  "postprocessing": "^6.x",
  "react": "^19.x",
  "react-dom": "^19.x"
}
```

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── components/
│   ├── FerrofluidScene.jsx    # Main 3D scene with marbled silk background
│   ├── PostProcessing.jsx     # Post-processing effects chain
│   ├── GlitchText.jsx         # Interactive glitch text component
│   └── GlitchText.css         # Glitch effect styles
├── hooks/
│   └── useMotionPreference.js # Motion preference context and hooks
├── shaders/
│   ├── marbledSilkShader.js   # Marbled silk canvas shader (new)
│   └── ferrofluidShader.js    # Original ferrofluid shader (legacy)
├── App.jsx                     # Main application component
├── App.css                     # Application styles
├── main.jsx                    # React entry point
└── index.css                   # Global styles
```

## Shader Uniforms

The marbled silk shader accepts the following uniforms:

| Uniform | Type | Description |
|---------|------|-------------|
| `uTime` | float | Animation time in seconds |
| `uResolution` | vec2 | Viewport resolution |
| `uMouse` | vec2 | Normalized mouse position (-1 to 1) |
| `uMouseSpeed` | float | Mouse movement speed |
| `uMotionAmount` | float | Animation intensity (0 = static, 1 = full) |
| `uSheenIntensity` | float | Sheen highlight strength |
| `uAccentColor1` | vec3 | Deep indigo accent color |
| `uAccentColor2` | vec3 | Warm clay accent color |
| `uReducedMotion` | float | Reduced motion flag (0 or 1) |
| `uClickTime` | float | Time of last click for ripple effect |
| `uClickPosition` | vec2 | Position of last click |

## Disabling Animations

There are several ways to disable or reduce animations:

1. **System Preference**: Enable "Reduce motion" in your operating system settings
2. **UI Toggle**: Click the Play/Pause button in the bottom-left corner
3. **Low-Power Mode**: Automatically enabled on mobile devices and low-end hardware

When animations are disabled, a static marbled texture is displayed instead.

## Design Philosophy

**Tactile & Hand-Crafted** — No glassmorphism, space themes, or science visuals. The aesthetic is inspired by traditional marbled paper and silk fabric.

**Subtle & Premium** — Motion is slow, refined, and non-distracting. The hero typography remains the primary focus.

**Accessible by Default** — Respects user preferences and provides fallbacks for all interaction modes.

**Performance-Conscious** — Automatic fallback to static rendering on low-power devices.

## License

APACHE-2.0
