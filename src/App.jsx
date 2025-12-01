import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { FerrofluidScene } from './components/FerrofluidScene';
import { PostProcessing } from './components/PostProcessing';
import { GlitchNav, GlitchTitle } from './components/GlitchText';
import { MotionContext, useMotionPreference, useSystemReducedMotion } from './hooks/useMotionPreference';
import './App.css';

// Navigation items
const navItems = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

// Loading component
function Loader() {
  return (
    <div className="loader">
      <div className="loader-text">INITIALIZING</div>
      <div className="loader-bar">
        <div className="loader-progress" />
      </div>
    </div>
  );
}

// Motion toggle button for accessibility
function MotionToggle() {
  const { reducedMotion, toggleReducedMotion } = useMotionPreference();
  
  return (
    <button
      className="motion-toggle"
      onClick={toggleReducedMotion}
      aria-label={reducedMotion ? 'Enable animations' : 'Reduce animations'}
      title={reducedMotion ? 'Enable animations' : 'Reduce animations'}
    >
      <span className="motion-toggle-icon">
        {reducedMotion ? '▶' : '⏸'}
      </span>
      <span className="motion-toggle-text">
        {reducedMotion ? 'Play' : 'Pause'}
      </span>
    </button>
  );
}

function App() {
  // Track both system preference and user override
  const systemPrefersReduced = useSystemReducedMotion();
  const [userOverride, setUserOverride] = useState(null);
  
  // Effective reduced motion state
  const reducedMotion = userOverride !== null ? userOverride : systemPrefersReduced;
  
  const toggleReducedMotion = () => {
    setUserOverride(prev => prev === null ? !systemPrefersReduced : !prev);
  };
  
  return (
    <MotionContext.Provider value={{ reducedMotion, toggleReducedMotion }}>
      <div className={`app ${reducedMotion ? 'reduced-motion' : ''}`}>
        {/* WebGL Canvas with R3F */}
        <Canvas
          className="canvas"
          gl={{
            antialias: false,
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
            depth: false,
          }}
          dpr={[1, 2]}
          camera={{ position: [0, 0, 5], fov: 75 }}
        >
          <Suspense fallback={null}>
            <FerrofluidScene />
            <PostProcessing />
          </Suspense>
        </Canvas>

        {/* Overlay UI */}
        <div className="overlay">
          {/* Text contrast overlay - enhances hero text legibility */}
          <div className="text-contrast-overlay" aria-hidden="true" />
          
          {/* Navigation */}
          <GlitchNav items={navItems} />

          {/* Hero Title */}
          <GlitchTitle subtitle="Creative Developer & Visual Artist">
            CHROMATIC FERROFLUID
          </GlitchTitle>

          {/* Motion toggle for accessibility */}
          <MotionToggle />

          {/* Scroll indicator */}
          <div className="scroll-indicator">
            <div className="scroll-line" />
            <span className="scroll-text">SCROLL</span>
          </div>
        </div>

        {/* Loading screen - shown via CSS animation */}
        <Loader />
      </div>
    </MotionContext.Provider>
  );
}

export default App;
