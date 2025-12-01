import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  EffectComposer,
  Bloom,
  Noise,
  SMAA,
  Vignette,
  ToneMapping,
} from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { useReducedMotion, useLowPowerMode } from '../hooks/useMotionPreference';

export function PostProcessing() {
  const noiseRef = useRef();
  const reducedMotion = useReducedMotion();
  const lowPower = useLowPowerMode();
  
  // Animate subtle grain variation
  useFrame((state) => {
    if (noiseRef.current && !reducedMotion && !lowPower) {
      // Very subtle grain animation
      noiseRef.current.seed = state.clock.elapsedTime * 0.5;
    }
  });
  
  // Simplified effects for low-power/reduced motion
  if (lowPower || reducedMotion) {
    return (
      <EffectComposer multisampling={0}>
        {/* Minimal SMAA for antialiasing */}
        <SMAA />
        
        {/* Subtle vignette for text contrast */}
        <Vignette
          darkness={0.5}
          offset={0.35}
        />
      </EffectComposer>
    );
  }
  
  return (
    <EffectComposer multisampling={0}>
      {/* SMAA Antialiasing */}
      <SMAA />
      
      {/* Subtle bloom for sheen highlights - small radius, high threshold */}
      <Bloom
        intensity={0.4}
        luminanceThreshold={0.6}
        luminanceSmoothing={0.9}
        mipmapBlur={true}
        radius={0.3}
      />
      
      {/* Film grain overlay - very subtle for premium feel */}
      <Noise
        ref={noiseRef}
        premultiply
        blendFunction={BlendFunction.SOFT_LIGHT}
        opacity={0.08}
      />
      
      {/* Vignette for text contrast and dramatic framing */}
      <Vignette
        darkness={0.5}
        offset={0.35}
      />
      
      {/* Subtle tone mapping */}
      <ToneMapping
        mode={ToneMappingMode.ACES_FILMIC}
        resolution={256}
        whitePoint={4.0}
        middleGrey={0.5}
        minLuminance={0.01}
        maxLuminance={8.0}
      />
    </EffectComposer>
  );
}
