import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface KnobProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  color: 'blue' | 'green' | 'white' | 'orange';
  label: string;
  onChange: (value: number) => void;
}

export function Knob({ value, min, max, step = 1, color, label, onChange }: KnobProps) {
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef<number>(0);
  const startValue = useRef<number>(0);

  // Map color names to hex/hsl variables for SVG usage
  const colors = {
    blue: 'hsl(200 100% 50%)',
    green: 'hsl(135 65% 50%)',
    white: 'hsl(0 0% 95%)',
    orange: 'hsl(20 100% 55%)',
  };

  const percentage = (value - min) / (max - min);
  const rotation = -135 + (percentage * 270); // -135deg to +135deg

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    startY.current = e.clientY;
    startValue.current = value;
    document.body.style.cursor = 'ns-resize';
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaY = startY.current - e.clientY;
      const range = max - min;
      // Adjust sensitivity: 200px drag = full range
      const deltaValue = (deltaY / 200) * range;
      
      let newValue = startValue.current + deltaValue;
      newValue = Math.max(min, Math.min(max, newValue));
      
      // Snap to step
      if (step) {
        newValue = Math.round(newValue / step) * step;
      }
      
      onChange(newValue);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.body.style.cursor = 'default';
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, max, min, step, onChange]);

  return (
    <div className="flex flex-col items-center gap-2 group select-none">
      <div 
        className="relative w-16 h-16 cursor-ns-resize"
        onMouseDown={handleMouseDown}
      >
        {/* Shadow/Base */}
        <div className="absolute inset-0 rounded-full bg-black/40 blur-sm translate-y-1" />
        
        {/* Knob Body */}
        <div className="absolute inset-0 rounded-full bg-[#333] border-4 border-[#222] shadow-inner flex items-center justify-center">
          {/* Indicator Dot/Line container */}
          <motion.div 
            className="w-full h-full rounded-full"
            style={{ rotate: rotation }}
            transition={{ type: "tween", duration: 0.1 }}
          >
            {/* The colored indicator */}
            <div 
              className="absolute top-1 left-1/2 -translate-x-1/2 w-2 h-4 rounded-full shadow-[0_0_8px_rgba(255,255,255,0.5)]"
              style={{ backgroundColor: colors[color] }}
            />
          </motion.div>
        </div>
      </div>
      
      <div className="text-center">
        <div className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-0.5">
          {label}
        </div>
        <div 
          className="text-xs font-mono font-bold" 
          style={{ color: colors[color] }}
        >
          {Number.isInteger(value) ? value : value.toFixed(1)}
        </div>
      </div>
    </div>
  );
}
