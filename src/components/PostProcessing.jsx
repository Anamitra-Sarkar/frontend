import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  EffectComposer,
  Bloom,
  ChromaticAberration,
  Noise,
  SMAA,
  Vignette,
  ToneMapping,
} from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { Vector2 } from 'three';

// Mouse speed tracker for chromatic aberration
function useMouseSpeed() {
  const speed = useRef(0);
  const prevPos = useRef({ x: 0, y: 0 });
  
  useEffect(() => {
    const handleMouseMove = (event) => {
      const x = event.clientX / window.innerWidth;
      const y = event.clientY / window.innerHeight;
      
      const dx = x - prevPos.current.x;
      const dy = y - prevPos.current.y;
      speed.current = Math.sqrt(dx * dx + dy * dy) * 10;
      
      prevPos.current.x = x;
      prevPos.current.y = y;
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);
  
  return speed;
}

export function PostProcessing() {
  const chromaticRef = useRef();
  const mouseSpeed = useMouseSpeed();
  const targetOffset = useRef(new Vector2(0, 0));
  
  useFrame(() => {
    if (chromaticRef.current) {
      // Dynamic chromatic aberration based on mouse speed
      const baseOffset = 0.001;
      const speedMultiplier = Math.min(mouseSpeed.current * 0.05, 0.02);
      
      // Smooth interpolation
      targetOffset.current.x += (speedMultiplier - targetOffset.current.x) * 0.1;
      targetOffset.current.y += (speedMultiplier - targetOffset.current.y) * 0.1;
      
      const offset = new Vector2(
        baseOffset + targetOffset.current.x,
        baseOffset + targetOffset.current.y
      );
      
      chromaticRef.current.offset = offset;
    }
  });
  
  return (
    <EffectComposer multisampling={0}>
      {/* SMAA Antialiasing - High quality */}
      <SMAA />
      
      {/* High intensity bloom for that ethereal glow */}
      <Bloom
        intensity={2.0}
        luminanceThreshold={0.2}
        luminanceSmoothing={0.9}
        mipmapBlur={true}
        radius={0.8}
      />
      
      {/* Chromatic Aberration - reacts to mouse speed */}
      <ChromaticAberration
        ref={chromaticRef}
        offset={new Vector2(0.002, 0.002)}
        radialModulation={true}
        modulationOffset={0.3}
      />
      
      {/* Film grain noise for analog feel */}
      <Noise
        premultiply
        blendFunction={BlendFunction.ADD}
        opacity={0.15}
      />
      
      {/* Vignette for dramatic framing */}
      <Vignette
        darkness={0.6}
        offset={0.3}
      />
      
      {/* Tone mapping for HDR */}
      <ToneMapping
        mode={ToneMappingMode.ACES_FILMIC}
        resolution={256}
        whitePoint={4.0}
        middleGrey={0.6}
        minLuminance={0.01}
        maxLuminance={16.0}
      />
    </EffectComposer>
  );
}
