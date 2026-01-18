import React, { useState, useEffect, useRef, useCallback } from "react";
import * as Tone from "tone";
import { Knob } from "@/components/Knob";
import { Keyboard } from "@/components/Keyboard";
import { Display } from "@/components/Display";
import { Op1Button } from "@/components/Op1Button";
import { usePresets, useCreatePreset, useDeletePreset } from "@/hooks/use-presets";
import { 
  Loader2, 
  Settings2, 
  Activity, 
  Mic2, 
  Save, 
  Trash2, 
  Play, 
  Volume2,
  Zap 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

// --- Synth Engine Config ---
const DEFAULT_SETTINGS = {
  oscillator: { type: "fatsawtooth", detune: 0 },
  envelope: { attack: 0.1, decay: 0.2, sustain: 0.5, release: 1 },
  filter: { frequency: 2000, type: "lowpass", Q: 1 },
  lfo: { frequency: 1, depth: 0, target: "frequency" },
  effects: { 
    delay: { wet: 0.2, delayTime: 0.3, feedback: 0.3 }, 
    reverb: { wet: 0.3, decay: 2.0 } 
  },
};

export default function Synthesizer() {
  const [isStarted, setIsStarted] = useState(false);
  const [activeNotes, setActiveNotes] = useState<string[]>([]);
  const [activeMode, setActiveMode] = useState<'synth' | 'envelope' | 'fx'>('synth');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [masterVolume, setMasterVolume] = useState(-5);

  const { toast } = useToast();
  const { data: presets, isLoading: loadingPresets } = usePresets();
  const { mutate: createPreset, isPending: creatingPreset } = useCreatePreset();
  const { mutate: deletePreset, isPending: deletingPreset } = useDeletePreset();

  // Tone Refs
  const synthRef = useRef<Tone.PolySynth | null>(null);
  const filterRef = useRef<Tone.Filter | null>(null);
  const delayRef = useRef<Tone.FeedbackDelay | null>(null);
  const reverbRef = useRef<Tone.Reverb | null>(null);
  const analyzerRef = useRef<Tone.Waveform | null>(null);

  // Initialize Audio
  const startAudio = async () => {
    await Tone.start();
    
    if (!synthRef.current) {
      // 1. Create nodes
      const filter = new Tone.Filter(settings.filter.frequency, settings.filter.type as any).toDestination();
      const delay = new Tone.FeedbackDelay(settings.effects.delay.delayTime, settings.effects.delay.feedback);
      const reverb = new Tone.Reverb(settings.effects.reverb.decay);
      const analyzer = new Tone.Waveform(256);
      
      const synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: settings.oscillator.type as any },
        envelope: settings.envelope
      });

      // 2. Chain
      // Synth -> Filter -> Delay -> Reverb -> Master
      // Also connect to analyzer for visuals
      synth.connect(filter);
      filter.connect(delay);
      delay.connect(reverb);
      reverb.toDestination();
      Tone.Destination.connect(analyzer);

      // Set initial values
      synth.volume.value = masterVolume;
      delay.wet.value = settings.effects.delay.wet;
      reverb.wet.value = settings.effects.reverb.wet;

      // 3. Store refs
      synthRef.current = synth;
      filterRef.current = filter;
      delayRef.current = delay;
      reverbRef.current = reverb;
      analyzerRef.current = analyzer;
    }
    
    setIsStarted(true);
  };

  // --- Parameter Handlers ---

  const updateParam = useCallback((category: keyof typeof DEFAULT_SETTINGS, param: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [param]: value
      }
    }));

    // Apply to Engine
    if (!synthRef.current) return;

    if (category === 'envelope') {
      synthRef.current.set({ envelope: { [param]: value } });
    }
    else if (category === 'oscillator') {
      if (param === 'type') synthRef.current.set({ oscillator: { type: value } });
      if (param === 'detune') synthRef.current.set({ oscillator: { detune: value } });
    }
    else if (category === 'filter' && filterRef.current) {
      if (param === 'frequency') filterRef.current.frequency.rampTo(value, 0.1);
      if (param === 'Q') filterRef.current.Q.value = value;
    }
    else if (category === 'effects') {
      if (param === 'delay' && delayRef.current) {
        // @ts-ignore - handling nested updates via full object replacement is cleaner in react state
      }
      // Note: For deep nested effects, we just handled state above. 
      // Individual hooks below should actually sync tone.
    }
  }, []);

  // Separate effect updaters for simpler hook logic
  useEffect(() => {
    if (delayRef.current) {
      delayRef.current.wet.value = settings.effects.delay.wet;
      delayRef.current.delayTime.value = settings.effects.delay.delayTime;
      delayRef.current.feedback.value = settings.effects.delay.feedback;
    }
  }, [settings.effects.delay]);

  useEffect(() => {
    if (reverbRef.current) {
      reverbRef.current.wet.value = settings.effects.reverb.wet;
      reverbRef.current.decay = settings.effects.reverb.decay;
    }
  }, [settings.effects.reverb]);

  const handleNoteOn = (note: string) => {
    if (!isStarted) return;
    synthRef.current?.triggerAttack(note);
    setActiveNotes(prev => [...prev, note]);
  };

  const handleNoteOff = (note: string) => {
    if (!isStarted) return;
    synthRef.current?.triggerRelease(note);
    setActiveNotes(prev => prev.filter(n => n !== note));
  };

  const savePreset = () => {
    const name = prompt("Preset Name:");
    if (name) {
      createPreset({ name, settings });
      toast({ title: "Preset Saved", description: `Saved as ${name}` });
    }
  };

  const loadPreset = (preset: any) => {
    setSettings(preset.settings);
    // Force sync engine
    if (synthRef.current) {
      synthRef.current.set({
        oscillator: preset.settings.oscillator,
        envelope: preset.settings.envelope
      });
      // trigger other updates via effects
    }
    toast({ title: "Preset Loaded", description: preset.name });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-8 select-none">
      {!isStarted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md">
          <button 
            onClick={startAudio}
            className="group relative px-8 py-4 bg-transparent border-2 border-op-blue text-op-blue font-mono text-xl font-bold uppercase tracking-widest hover:bg-op-blue hover:text-white transition-all duration-300"
          >
            <span className="relative z-10 flex items-center gap-3">
              <Play className="w-6 h-6 fill-current" />
              Initialize Engine
            </span>
            <div className="absolute inset-0 bg-op-blue opacity-0 group-hover:opacity-20 blur-xl transition-opacity" />
          </button>
        </div>
      )}

      {/* Main Chassis */}
      <div className="relative w-full max-w-4xl bg-[#2a2a2a] rounded-3xl p-6 md:p-10 shadow-2xl border-t border-white/10 flex flex-col gap-8">
        
        {/* Top Section: Speaker/Logo & Power */}
        <div className="flex justify-between items-center text-[#555]">
          <div className="flex gap-2">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="w-1.5 h-1.5 rounded-full bg-[#1a1a1a] shadow-inner" />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Zap className={cn("w-4 h-4", isStarted ? "text-op-orange animate-pulse" : "text-[#333]")} />
            <span className="font-bold text-sm tracking-widest">OP-WEB</span>
          </div>
          <div className="flex gap-2">
            <Volume2 className="w-5 h-5" />
          </div>
        </div>

        {/* Screen Area */}
        <div className="grid grid-cols-1 lg:grid-cols-[100px_1fr_100px] gap-6">
          {/* Left Controls */}
          <div className="flex flex-row lg:flex-col justify-between lg:justify-center gap-4">
             <Op1Button 
                variant={activeMode === 'synth' ? 'active' : 'default'} 
                onClick={() => setActiveMode('synth')}
                icon={<Activity className="w-6 h-6" />}
                label="Synth"
             />
             <Op1Button 
                variant={activeMode === 'envelope' ? 'active' : 'default'} 
                onClick={() => setActiveMode('envelope')}
                icon={<Settings2 className="w-6 h-6" />}
                label="Env"
             />
             <Op1Button 
                variant={activeMode === 'fx' ? 'active' : 'default'} 
                onClick={() => setActiveMode('fx')}
                icon={<Mic2 className="w-6 h-6" />}
                label="FX"
             />
          </div>

          {/* Center Screen */}
          <Display 
            mode={activeMode} 
            parameters={settings}
            analyzer={analyzerRef.current || undefined}
          />

          {/* Right Controls (Presets) */}
          <div className="flex flex-col gap-4 bg-[#222] rounded-xl p-3 h-[300px] border border-[#333]">
            <div className="text-[10px] text-center font-bold text-muted-foreground uppercase mb-1">Presets</div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {loadingPresets ? (
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
              ) : presets?.map((p: any) => (
                <div key={p.id} className="group flex items-center justify-between p-2 rounded bg-[#333] hover:bg-[#444] cursor-pointer text-xs" onClick={() => loadPreset(p)}>
                  <span className="truncate max-w-[50px]">{p.name}</span>
                  <Trash2 
                    className="w-3 h-3 text-muted-foreground hover:text-red-400 opacity-0 group-hover:opacity-100" 
                    onClick={(e) => { e.stopPropagation(); deletePreset(p.id); }}
                  />
                </div>
              ))}
            </div>
            <Op1Button 
              className="w-full h-10 rounded-lg mt-auto" 
              onClick={savePreset}
              icon={<Save className="w-4 h-4" />}
            />
          </div>
        </div>

        {/* Encoders Row */}
        <div className="flex justify-around items-center px-4 py-8 bg-[#222] rounded-xl shadow-inner border border-white/5">
          {activeMode === 'synth' && (
            <>
              <Knob 
                label="Osc Type" 
                color="blue" 
                min={0} max={3} step={1}
                value={['fatsawtooth', 'sine', 'square', 'triangle'].indexOf(settings.oscillator.type)}
                onChange={(v) => updateParam('oscillator', 'type', ['fatsawtooth', 'sine', 'square', 'triangle'][v])} 
              />
              <Knob 
                label="Detune" 
                color="green" 
                min={-50} max={50} 
                value={settings.oscillator.detune}
                onChange={(v) => updateParam('oscillator', 'detune', v)} 
              />
              <Knob 
                label="Cutoff" 
                color="white" 
                min={100} max={10000} 
                value={settings.filter.frequency}
                onChange={(v) => updateParam('filter', 'frequency', v)} 
              />
              <Knob 
                label="Resonance" 
                color="orange" 
                min={0} max={10} 
                value={settings.filter.Q}
                onChange={(v) => updateParam('filter', 'Q', v)} 
              />
            </>
          )}

          {activeMode === 'envelope' && (
            <>
              <Knob 
                label="Attack" 
                color="blue" 
                min={0} max={2} step={0.01}
                value={settings.envelope.attack}
                onChange={(v) => updateParam('envelope', 'attack', v)} 
              />
              <Knob 
                label="Decay" 
                color="green" 
                min={0} max={2} step={0.01}
                value={settings.envelope.decay}
                onChange={(v) => updateParam('envelope', 'decay', v)} 
              />
              <Knob 
                label="Sustain" 
                color="white" 
                min={0} max={1} step={0.01}
                value={settings.envelope.sustain}
                onChange={(v) => updateParam('envelope', 'sustain', v)} 
              />
              <Knob 
                label="Release" 
                color="orange" 
                min={0} max={5} step={0.1}
                value={settings.envelope.release}
                onChange={(v) => updateParam('envelope', 'release', v)} 
              />
            </>
          )}

          {activeMode === 'fx' && (
            <>
              <Knob 
                label="Delay Time" 
                color="blue" 
                min={0} max={1} step={0.01}
                value={settings.effects.delay.delayTime}
                onChange={(v) => updateParam('effects', 'delay', { ...settings.effects.delay, delayTime: v })} 
              />
              <Knob 
                label="Feedback" 
                color="green" 
                min={0} max={0.9} step={0.01}
                value={settings.effects.delay.feedback}
                onChange={(v) => updateParam('effects', 'delay', { ...settings.effects.delay, feedback: v })} 
              />
              <Knob 
                label="Reverb" 
                color="white" 
                min={0} max={10} step={0.1}
                value={settings.effects.reverb.decay}
                onChange={(v) => updateParam('effects', 'reverb', { ...settings.effects.reverb, decay: v })} 
              />
              <Knob 
                label="Mix" 
                color="orange" 
                min={0} max={1} step={0.01}
                value={settings.effects.reverb.wet}
                onChange={(v) => updateParam('effects', 'reverb', { ...settings.effects.reverb, wet: v })} 
              />
            </>
          )}
        </div>

        {/* Keyboard */}
        <Keyboard 
          activeNotes={activeNotes}
          onNoteOn={handleNoteOn}
          onNoteOff={handleNoteOff}
        />
        
        <div className="flex justify-center text-[10px] text-[#555] uppercase tracking-widest gap-8">
           <span>Shift</span>
           <span>Metronome</span>
           <span>Tape</span>
           <span>Mic</span>
           <span>Com</span>
        </div>

      </div>
      
      {/* Background Decor */}
      <div className="fixed inset-0 pointer-events-none -z-10 bg-[#151515]" />
    </div>
  );
}
