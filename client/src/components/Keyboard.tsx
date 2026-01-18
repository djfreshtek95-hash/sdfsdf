import { useEffect } from "react";
import * as Tone from "tone";
import { cn } from "@/lib/utils";

interface KeyboardProps {
  onNoteOn: (note: string) => void;
  onNoteOff: (note: string) => void;
  activeNotes: string[];
}

const KEYS = [
  { note: "C4", type: "white", key: "z" },
  { note: "C#4", type: "black", key: "s" },
  { note: "D4", type: "white", key: "x" },
  { note: "D#4", type: "black", key: "d" },
  { note: "E4", type: "white", key: "c" },
  { note: "F4", type: "white", key: "v" },
  { note: "F#4", type: "black", key: "g" },
  { note: "G4", type: "white", key: "b" },
  { note: "G#4", type: "black", key: "h" },
  { note: "A4", type: "white", key: "n" },
  { note: "A#4", type: "black", key: "j" },
  { note: "B4", type: "white", key: "m" },
  { note: "C5", type: "white", key: "," },
];

export function Keyboard({ onNoteOn, onNoteOff, activeNotes }: KeyboardProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const keyMap = KEYS.find((k) => k.key === e.key.toLowerCase());
      if (keyMap && !activeNotes.includes(keyMap.note)) {
        onNoteOn(keyMap.note);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const keyMap = KEYS.find((k) => k.key === e.key.toLowerCase());
      if (keyMap) {
        onNoteOff(keyMap.note);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [onNoteOn, onNoteOff, activeNotes]);

  return (
    <div className="relative flex justify-center items-start h-48 select-none p-4 bg-[#222] rounded-b-xl border-t border-white/5">
      {KEYS.map((keyObj) => {
        const isActive = activeNotes.includes(keyObj.note);
        const isWhite = keyObj.type === "white";
        
        return (
          <div
            key={keyObj.note}
            className={cn(
              "relative transition-all duration-75 cursor-pointer flex-shrink-0 flex items-end justify-center pb-4",
              isWhite 
                ? "w-14 h-40 bg-[hsl(var(--bg-key-white))] rounded-b-md mx-[1px] z-10 text-gray-400 font-bold shadow-key" 
                : "w-10 h-24 bg-[hsl(var(--bg-key-black))] rounded-b-md -mx-5 z-20 text-gray-500 shadow-key-black border border-gray-800",
              isActive && isWhite && "bg-gray-300 translate-y-1 shadow-none",
              isActive && !isWhite && "bg-black translate-y-1 shadow-none"
            )}
            onMouseDown={() => onNoteOn(keyObj.note)}
            onMouseUp={() => onNoteOff(keyObj.note)}
            onMouseLeave={() => isActive && onNoteOff(keyObj.note)}
            onTouchStart={(e) => { e.preventDefault(); onNoteOn(keyObj.note); }}
            onTouchEnd={(e) => { e.preventDefault(); onNoteOff(keyObj.note); }}
          >
            <span className="text-xs uppercase">{keyObj.key}</span>
          </div>
        );
      })}
    </div>
  );
}
