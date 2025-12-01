import { createContext, useContext, useState, useEffect } from 'react';

// Context for motion preferences
export const MotionContext = createContext({
  reducedMotion: false,
  toggleReducedMotion: () => {},
});

export const useMotionPreference = () => useContext(MotionContext);

// Hook for checking system reduced motion preference
export function useSystemReducedMotion() {
  const [systemPrefersReduced, setSystemPrefersReduced] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const handleChange = (event) => {
      setSystemPrefersReduced(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return systemPrefersReduced;
}

// Hook for reduced motion - shared between components
export function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    const handleChange = (event) => {
      setReducedMotion(event.matches);
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);
  
  return reducedMotion;
}

// Hook for low-power mode detection - shared between components
export function useLowPowerMode() {
  const [lowPower] = useState(() => {
    if (typeof window === 'undefined') return false;
    
    // Check device memory (if available)
    const memory = navigator.deviceMemory;
    if (memory && memory < 4) return true;
    
    // Check hardware concurrency (CPU cores)
    const cores = navigator.hardwareConcurrency;
    if (cores && cores < 4) return true;
    
    // Check for mobile devices
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
    
    // On mobile, use reduced settings by default for battery
    return isMobile;
  });
  
  return lowPower;
}
