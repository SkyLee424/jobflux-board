
import React, { useEffect, useRef } from 'react';

interface VisualizerProps {
  stream: MediaStream | null;
  active: boolean;
}

const Visualizer: React.FC<VisualizerProps> = ({ stream, active }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!active || !stream || !canvasRef.current) return;

    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    // FFT size determines the number of bars
    analyser.fftSize = 256;
    source.connect(analyser);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const draw = () => {
      if (!ctx) return;
      animationRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      // Detect theme for dynamic coloring
      const isDark = document.documentElement.classList.contains('dark');
      const baseColor = isDark ? '255, 255, 255' : '0, 0, 0';

      for (let i = 0; i < bufferLength; i++) {
        // Adjust scale to make waveform more dramatic
        barHeight = (dataArray[i] / 255) * canvas.height;
        
        // Dynamic opacity based on bar height for a sleek gradient look
        const opacity = 0.2 + (barHeight / canvas.height) * 0.8;
        ctx.fillStyle = `rgba(${baseColor}, ${opacity})`;
        
        // Draw bars from bottom
        // Rounding values for sharper rendering on high-DPI screens
        ctx.fillRect(Math.floor(x), canvas.height - barHeight, Math.floor(barWidth), barHeight);
        
        x += barWidth + 1;
      }
    };

    draw();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      audioCtx.close();
    };
  }, [stream, active]);

  return (
    <canvas 
      ref={canvasRef} 
      width={400} 
      height={150} 
      className="w-full h-32 md:h-40 rounded-xl bg-transparent"
    />
  );
};

export default Visualizer;
