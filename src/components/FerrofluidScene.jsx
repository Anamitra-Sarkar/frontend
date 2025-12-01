import { useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { shaderMaterial } from '@react-three/drei';
import { extend } from '@react-three/fiber';
import * as THREE from 'three';
import { 
  marbledSilkVertexShader, 
  marbledSilkFragmentShader, 
  marbledSilkStaticFragmentShader 
} from '../shaders/marbledSilkShader';
import { useReducedMotion, useLowPowerMode } from '../hooks/useMotionPreference';

// Create the marbled silk shader material
const MarbledSilkMaterial = shaderMaterial(
  {
    uTime: 0,
    uResolution: new THREE.Vector2(1, 1),
    uMouse: new THREE.Vector2(0, 0),
    uMouseSpeed: 0,
    uMotionAmount: 1.0,           // Animation intensity (0 = static, 1 = full)
    uSheenIntensity: 1.0,         // Sheen highlight strength
    uAccentColor1: new THREE.Vector3(0.04, 0.035, 0.08), // Deep indigo
    uAccentColor2: new THREE.Vector3(0.08, 0.05, 0.04),  // Warm clay
    uReducedMotion: 0.0,          // Reduced motion mode
    uClickTime: 0,                // Time of last click for ripple
    uClickPosition: new THREE.Vector2(0, 0), // Last click position
  },
  marbledSilkVertexShader,
  marbledSilkFragmentShader
);

// Static fallback material for low-power mode
const MarbledSilkStaticMaterial = shaderMaterial(
  {
    uResolution: new THREE.Vector2(1, 1),
    uAccentColor1: new THREE.Vector3(0.04, 0.035, 0.08),
    uAccentColor2: new THREE.Vector3(0.08, 0.05, 0.04),
  },
  marbledSilkVertexShader,
  marbledSilkStaticFragmentShader
);

// Extend React Three Fiber with our custom materials
extend({ MarbledSilkMaterial, MarbledSilkStaticMaterial });

// Mouse tracking hook with click detection
function useMouseInteraction() {
  const mouse = useRef({ x: 0, y: 0, speed: 0 });
  const prevMouse = useRef({ x: 0, y: 0 });
  const click = useRef({ x: 0, y: 0, time: 0 });
  
  useEffect(() => {
    const handleMouseMove = (event) => {
      const x = (event.clientX / window.innerWidth) * 2 - 1;
      const y = -(event.clientY / window.innerHeight) * 2 + 1;
      
      // Calculate mouse speed
      const dx = x - prevMouse.current.x;
      const dy = y - prevMouse.current.y;
      mouse.current.speed = Math.sqrt(dx * dx + dy * dy);
      
      prevMouse.current.x = x;
      prevMouse.current.y = y;
      
      mouse.current.x = x;
      mouse.current.y = y;
    };
    
    const handleClick = (event) => {
      click.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      click.current.y = -(event.clientY / window.innerHeight) * 2 + 1;
      click.current.time = performance.now() / 1000;
    };
    
    const handleTouch = (event) => {
      if (event.touches.length > 0) {
        const touch = event.touches[0];
        mouse.current.x = (touch.clientX / window.innerWidth) * 2 - 1;
        mouse.current.y = -(touch.clientY / window.innerHeight) * 2 + 1;
      }
    };
    
    const handleTouchStart = (event) => {
      if (event.touches.length > 0) {
        const touch = event.touches[0];
        click.current.x = (touch.clientX / window.innerWidth) * 2 - 1;
        click.current.y = -(touch.clientY / window.innerHeight) * 2 + 1;
        click.current.time = performance.now() / 1000;
      }
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('click', handleClick);
    window.addEventListener('touchmove', handleTouch, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('click', handleClick);
      window.removeEventListener('touchmove', handleTouch);
      window.removeEventListener('touchstart', handleTouchStart);
    };
  }, []);
  
  return { mouse, click };
}

// Keyboard focus tracking for accessibility
function useKeyboardFocusWake(setFocusPosition) {
  useEffect(() => {
    const handleFocus = (event) => {
      const element = event.target;
      if (element && element.getBoundingClientRect) {
        const rect = element.getBoundingClientRect();
        const x = ((rect.left + rect.width / 2) / window.innerWidth) * 2 - 1;
        const y = -((rect.top + rect.height / 2) / window.innerHeight) * 2 + 1;
        setFocusPosition({ x, y, time: performance.now() / 1000 });
      }
    };
    
    document.addEventListener('focusin', handleFocus);
    return () => document.removeEventListener('focusin', handleFocus);
  }, [setFocusPosition]);
}

export function FerrofluidScene() {
  const meshRef = useRef();
  const materialRef = useRef();
  const { viewport, size } = useThree();
  const { mouse, click } = useMouseInteraction();
  const reducedMotion = useReducedMotion();
  const lowPower = useLowPowerMode();
  const [focusPosition, setFocusPosition] = useState({ x: 0, y: 0, time: 0 });
  
  // Keyboard focus wake for accessibility
  useKeyboardFocusWake(setFocusPosition);
  
  // Determine if we should use the static fallback
  const useStatic = lowPower || reducedMotion;
  
  // Update uniforms every frame
  useFrame((state) => {
    if (materialRef.current) {
      const currentTime = state.clock.elapsedTime;
      
      if (!useStatic) {
        // Full animated mode
        materialRef.current.uTime = currentTime;
        materialRef.current.uResolution.set(size.width, size.height);
        materialRef.current.uMouse.set(mouse.current.x, mouse.current.y);
        materialRef.current.uMouseSpeed = mouse.current.speed;
        materialRef.current.uReducedMotion = reducedMotion ? 1.0 : 0.0;
        
        // Handle click ripple
        if (click.current.time > 0) {
          materialRef.current.uClickTime = click.current.time;
          materialRef.current.uClickPosition.set(click.current.x, click.current.y);
        }
        
        // Handle keyboard focus wake (treat similar to click)
        if (focusPosition.time > click.current.time) {
          materialRef.current.uClickTime = focusPosition.time;
          materialRef.current.uClickPosition.set(focusPosition.x, focusPosition.y);
        }
      } else {
        // Static mode - minimal updates
        materialRef.current.uResolution.set(size.width, size.height);
      }
    }
  });
  
  if (useStatic) {
    return (
      <mesh ref={meshRef} scale={[viewport.width, viewport.height, 1]}>
        <planeGeometry args={[1, 1]} />
        <marbledSilkStaticMaterial ref={materialRef} />
      </mesh>
    );
  }
  
  return (
    <mesh ref={meshRef} scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <marbledSilkMaterial ref={materialRef} />
    </mesh>
  );
}
