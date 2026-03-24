import React, { useState, useEffect } from 'react';
import './AnimatedLogo.css';

export default function AnimatedLogo({ className = "w-8 h-8", playOnSidebarToggle = false }) {
  const [playing, setPlaying] = useState(false);

  // Play on load
  useEffect(() => {
    const startTimer = setTimeout(() => setPlaying(true), 500);
    const endTimer = setTimeout(() => setPlaying(false), 3000); // 500ms + 2500ms
    return () => {
      clearTimeout(startTimer);
      clearTimeout(endTimer);
    };
  }, []);

  // Hook into sidebar toggle if requested
  useEffect(() => {
    if (playOnSidebarToggle) {
      setPlaying(true);
      const timer = setTimeout(() => setPlaying(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [playOnSidebarToggle]);

  const handleMouseEnter = () => {
    if (!playing) {
      setPlaying(true);
      setTimeout(() => setPlaying(false), 2500);
    }
  };

  const OriginalSVG = () => (
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
      <path d="M 22 30 L 25 30 L 25 67 L 50 67 L 50 70 L 22 70 Z" fill="#E62C27" />
      <rect x="28" y="30" width="22" height="37" fill="#E62C27" />
      <path d="M 50 67 L 75 67 L 75 30 L 78 30 L 78 70 L 54 70 C 52 74, 48 74, 46 70 L 50 70 Z" fill="#053053" />
      <rect x="50" y="30" width="22" height="37" fill="#1685C8" />
      <path d="M 46 70 C 48 74, 52 74, 54 70 Z" fill="#053053" />
      <line x1="50" y1="48" x2="61" y2="37" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="50" y1="48" x2="43" y2="55" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="50" cy="48" r="2.5" fill="white" />
    </svg>
  );

  return (
    <div 
      className={`animated-logo-container ${className}`} 
      onMouseEnter={handleMouseEnter}
      aria-label="CollegeHours Logo"
    >
      <div className="logo-shadow"></div>
      
      <div className={`book-float ${playing ? 'sequence-playing' : ''}`}>
        <div className="book-3d-wrapper">
          
          {/* Sparkles Layer */}
          <div className="sparkles-layer">
            <span className="sparkle" style={{'--tx': '25px', '--ty': '-25px'}}>✨</span>
            <span className="sparkle" style={{'--tx': '-30px', '--ty': '-10px'}}>✨</span>
            <span className="sparkle" style={{'--tx': '20px', '--ty': '30px'}}>✨</span>
            <span className="sparkle" style={{'--tx': '-25px', '--ty': '25px'}}>✨</span>
            <span className="sparkle" style={{'--tx': '0px', '--ty': '-35px'}}>✨</span>
            <span className="sparkle" style={{'--tx': '35px', '--ty': '5px'}}>✨</span>
            <span className="sparkle" style={{'--tx': '-15px', '--ty': '-40px'}}>✨</span>
          </div>

          <div className="book-glow"></div>

          {/* Right stationary half */}
          <div className="book-half book-right-half">
            <OriginalSVG />
            <div className="page-curl-hint"></div>
          </div>

          {/* Left animating front cover */}
          <div className="book-half book-left-half">
            <OriginalSVG />
            <div className="shimmer-effect"></div>
          </div>

        </div>
      </div>
    </div>
  );
}
