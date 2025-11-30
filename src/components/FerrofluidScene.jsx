import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { shaderMaterial } from '@react-three/drei';
import { extend } from '@react-three/fiber';
import * as THREE from 'three';
import { ferrofluidVertexShader, ferrofluidFragmentShader } from '../shaders/ferrofluidShader';

// Create the custom shader material
const FerrofluidMaterial = shaderMaterial(
  {
    uTime: 0,
    uResolution: new THREE.Vector2(1, 1),
    uMouse: new THREE.Vector2(0, 0),
    uMouseSpeed: 0,
  },
  ferrofluidVertexShader,
  ferrofluidFragmentShader
);

// Extend React Three Fiber with our custom material
extend({ FerrofluidMaterial });

// Mouse tracking hook
function useMousePosition() {
  const mouse = useRef({ x: 0, y: 0, speed: 0 });
  const prevMouse = useRef({ x: 0, y: 0 });
  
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
    
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);
  
  return mouse;
}

export function FerrofluidScene() {
  const meshRef = useRef();
  const materialRef = useRef();
  const { viewport, size } = useThree();
  const mouse = useMousePosition();
  
  // Update uniforms every frame
  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uTime = state.clock.elapsedTime;
      materialRef.current.uResolution.set(size.width, size.height);
      materialRef.current.uMouse.set(mouse.current.x, mouse.current.y);
      materialRef.current.uMouseSpeed = mouse.current.speed;
    }
  });
  
  return (
    <mesh ref={meshRef} scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <ferrofluidMaterial ref={materialRef} />
    </mesh>
  );
}
