import React, { useEffect, useRef } from 'react';
import * as Tone from 'tone';

interface DisplayProps {
  mode: 'synth' | 'envelope' | 'fx' | 'lfo';
  parameters: any;
  analyzer?: Tone.Waveform;
}

export function Display({ mode, parameters, analyzer }: DisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !analyzer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    const render = () => {
      // Clear screen
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Grid lines
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < canvas.width; i += 40) { ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); }
      for (let i = 0; i < canvas.height; i += 40) { ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); }
      ctx.stroke();

      // Main Content based on Mode
      if (mode === 'synth' || mode === 'fx') {
        // Waveform Visualizer
        const values = analyzer.getValue();
        ctx.beginPath();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'hsl(200 100% 50%)'; // Blue
        
        const sliceWidth = canvas.width / values.length;
        let x = 0;

        for (let i = 0; i < values.length; i++) {
          const v = (values[i] as number) * 0.8; // Scale amplitude
          const y = (canvas.height / 2) + (v * (canvas.height / 2));

          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);

          x += sliceWidth;
        }
        ctx.stroke();

        // Overlay text
        ctx.fillStyle = 'white';
        ctx.font = '20px Space Mono';
        ctx.fillText(mode.toUpperCase(), 20, 30);
      } 
      else if (mode === 'envelope') {
        // Draw ADSR Envelope
        const { attack, decay, sustain, release } = parameters.envelope;
        const w = canvas.width;
        const h = canvas.height;
        const floor = h - 20;
        
        // Scale duration for visualization
        const totalTime = attack + decay + release + 1; // +1 for hold visualization
        
        const aX = (attack / totalTime) * w * 0.8;
        const dX = (decay / totalTime) * w * 0.8;
        const sX = (1.0 / totalTime) * w * 0.8; // Arbitrary hold time
        const rX = (release / totalTime) * w * 0.8;

        const peakY = 40;
        const sustainY = floor - (sustain * (floor - peakY));

        ctx.beginPath();
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'hsl(135 65% 50%)'; // Green
        
        ctx.moveTo(10, floor);
        ctx.lineTo(10 + aX, peakY); // Attack
        ctx.lineTo(10 + aX + dX, sustainY); // Decay to Sustain
        ctx.lineTo(10 + aX + dX + sX, sustainY); // Hold
        ctx.lineTo(10 + aX + dX + sX + rX, floor); // Release
        
        ctx.stroke();

        // Dots at vertices
        ctx.fillStyle = 'white';
        [
            [10, floor], 
            [10 + aX, peakY], 
            [10 + aX + dX, sustainY], 
            [10 + aX + dX + sX, sustainY],
            [10 + aX + dX + sX + rX, floor]
        ].forEach(([px, py]) => {
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.fillStyle = 'white';
        ctx.font = '20px Space Mono';
        ctx.fillText("ENVELOPE", 20, 30);
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationId);
  }, [mode, parameters, analyzer]);

  return (
    <div className="relative w-full aspect-[2/1] bg-black rounded-lg overflow-hidden border-4 border-[#111] shadow-inner group">
      {/* Glass Reflection Effect */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none z-10" />
      <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/5 to-transparent pointer-events-none z-10" />
      
      {/* Scanline Effect */}
      <div className="absolute inset-0 bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAACCAYAAACZgbYnAAAAB3RJTUUH5gMFEBMd0u2L4QAAAAlwSFlzAAALEgAACxIB0t1+/AAAAB1pVFh0Q29tbWVudAAAAAAAQ3JlYXRlZCB3aXRoIEdJTVBkLmUHAAAAE0lEQVQI12P4//8/AxMDAwMDAwAkBgMBh4149AAAAABJRU5ErkJggg==')] opacity-10 pointer-events-none z-20" style={{ backgroundSize: '100% 4px' }} />
      
      <canvas 
        ref={canvasRef} 
        width={600} 
        height={300}
        className="w-full h-full crt-flicker"
      />
    </div>
  );
}
