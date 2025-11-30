import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { FerrofluidScene } from './components/FerrofluidScene';
import { PostProcessing } from './components/PostProcessing';
import { GlitchNav, GlitchTitle } from './components/GlitchText';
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

function App() {
  return (
    <div className="app">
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
        {/* Navigation */}
        <GlitchNav items={navItems} />

        {/* Hero Title */}
        <GlitchTitle subtitle="Creative Developer & Visual Artist">
          CHROMATIC FERROFLUID
        </GlitchTitle>

        {/* Scroll indicator */}
        <div className="scroll-indicator">
          <div className="scroll-line" />
          <span className="scroll-text">SCROLL</span>
        </div>
      </div>

      {/* Loading screen - shown via CSS animation */}
      <Loader />
    </div>
  );
}

export default App;
