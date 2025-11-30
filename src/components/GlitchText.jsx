import { useState, useRef, useEffect, useCallback } from 'react';
import './GlitchText.css';

const GLITCH_CHARS = '!@#$%^&*()_+-=[]{}|;:,.<>?/~`0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export function GlitchText({ 
  children, 
  className = '', 
  intensity = 1,
  speed = 50 
}) {
  const [glitchText, setGlitchText] = useState(null);
  const [isGlitching, setIsGlitching] = useState(false);
  const intervalRef = useRef(null);
  const frameRef = useRef(0);
  
  // The displayed text is either the glitch text (when glitching) or the children
  const displayText = glitchText !== null ? glitchText : children;
  
  const startGlitch = useCallback(() => {
    const originalText = children;
    setIsGlitching(true);
    frameRef.current = 0;
    
    const glitchDuration = 20 * intensity;
    
    intervalRef.current = setInterval(() => {
      frameRef.current++;
      
      if (frameRef.current > glitchDuration) {
        // Resolve back to original text progressively
        const progress = (frameRef.current - glitchDuration) / glitchDuration;
        const resolved = Math.floor(progress * originalText.length);
        
        let newText = '';
        for (let i = 0; i < originalText.length; i++) {
          if (i < resolved) {
            newText += originalText[i];
          } else if (originalText[i] === ' ') {
            newText += ' ';
          } else {
            newText += GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
          }
        }
        setGlitchText(newText);
        
        if (progress >= 1) {
          clearInterval(intervalRef.current);
          setGlitchText(null);
          setIsGlitching(false);
        }
      } else {
        // Full glitch mode
        let newText = '';
        
        for (let i = 0; i < originalText.length; i++) {
          if (originalText[i] === ' ') {
            newText += ' ';
          } else if (Math.random() < 0.3 * intensity) {
            newText += GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
          } else {
            newText += originalText[i];
          }
        }
        setGlitchText(newText);
      }
    }, speed);
  }, [children, intensity, speed]);
  
  const stopGlitch = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    setGlitchText(null);
    setIsGlitching(false);
  }, []);
  
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);
  
  return (
    <span
      className={`glitch-text ${className} ${isGlitching ? 'glitching' : ''}`}
      onMouseEnter={startGlitch}
      onMouseLeave={stopGlitch}
      data-text={children}
    >
      {displayText}
    </span>
  );
}

// Navigation component with glitch effect
export function GlitchNav({ items }) {
  return (
    <nav className="glitch-nav">
      {items.map((item, index) => (
        <a 
          key={index} 
          href={item.href} 
          className="glitch-nav-item"
        >
          <GlitchText intensity={1.5} speed={40}>
            {item.label}
          </GlitchText>
        </a>
      ))}
    </nav>
  );
}

// Hero title with glitch effect
export function GlitchTitle({ children, subtitle }) {
  return (
    <div className="glitch-title-container">
      <h1 className="glitch-title">
        <GlitchText intensity={2} speed={30}>
          {children}
        </GlitchText>
      </h1>
      {subtitle && (
        <p className="glitch-subtitle">
          <GlitchText intensity={0.8} speed={60}>
            {subtitle}
          </GlitchText>
        </p>
      )}
    </div>
  );
}
