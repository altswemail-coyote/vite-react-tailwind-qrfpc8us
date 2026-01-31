import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Stave, StaveNote, Formatter, Renderer, Barline, Accidental, Annotation } from 'vexflow';
import * as Tone from 'tone';
import { 
  Volume2, Trophy, ArrowRight, Music, AlertCircle, Sparkles, Loader2, Heart, Frown, 
  RefreshCw, Star, BookOpen, X, Lock, Check, ChevronDown, Mic, MicOff, Settings, 
  Activity, Clock, Sliders, Hash, MoreHorizontal, Eye, EyeOff, Ear, HelpCircle, 
  Play, Repeat, MousePointer2, Menu, Music2, Keyboard, Cable, Palette, ChevronLeft, 
  PenTool, Trash2, FileJson, Hand, Bot, VolumeX, Terminal, Brain, Mic2, Piano as PianoIcon
} from 'lucide-react';

// --- PLAYABLE INSTRUMENT LIBRARY (WITH TRANSPOSITION OFFSETS) ---
// offset: semitones to add to Concert Pitch to get Written Pitch
const PLAYABLE_INSTRUMENTS = [
  { family: "Keyboards", instruments: [
      { id: "grand_piano", name: "Grand Piano", type: "salamander", offset: 0 }, 
      { id: "church_organ", name: "Church Organ", offset: 0 },
      { id: "accordion", name: "Accordion", offset: 0 },
      { id: "harpsichord", name: "Harpsichord", offset: 0 }
  ]},
  { family: "Strings", instruments: [
      { id: "violin", name: "Violin", offset: 0 }, 
      { id: "viola", name: "Viola", offset: 0 }, 
      { id: "cello", name: "Cello", offset: 0 }, 
      { id: "contrabass", name: "Double Bass", offset: 12 }, // Sounds octave lower -> Write octave higher
      { id: "orchestral_harp", name: "Harp", offset: 0 }, 
      { id: "acoustic_guitar_nylon", name: "Guitar (Nylon)", offset: 12 }, 
      { id: "pizzicato_strings", name: "Pizzicato", offset: 0 }, 
      { id: "string_ensemble_1", name: "Full String Section", offset: 0 }
  ]},
  { family: "Woodwinds", instruments: [
      { id: "flute", name: "Flute", offset: 0 }, 
      { id: "oboe", name: "Oboe", offset: 0 }, 
      { id: "clarinet", name: "Clarinet (Bb)", offset: 2 }, // Concert C -> Written D
      { id: "bassoon", name: "Bassoon", offset: 0 }, 
      { id: "alto_sax", name: "Alto Sax (Eb)", offset: 9 }, // Concert C -> Written A
      { id: "tenor_sax", name: "Tenor Sax (Bb)", offset: 14 }, 
      { id: "baritone_sax", name: "Bari Sax (Eb)", offset: 21 }, 
      { id: "piccolo", name: "Piccolo", offset: -12 }, // Sounds octave high -> Write octave low
      { id: "pan_flute", name: "Pan Flute", offset: 0 }
  ]},
  { family: "Brass", instruments: [
      { id: "trumpet", name: "Trumpet (Bb)", offset: 2 }, 
      { id: "trombone", name: "Trombone", offset: 0 }, 
      { id: "tuba", name: "Tuba", offset: 0 }, 
      { id: "french_horn", name: "French Horn (F)", offset: 7 }, // Concert C -> Written G
      { id: "brass_section", name: "Full Brass Section", offset: 0 }
  ]},
  { family: "Percussion", instruments: [
      { id: "marimba", name: "Marimba", offset: 0 }, 
      { id: "xylophone", name: "Xylophone", offset: -12 }, 
      { id: "glockenspiel", name: "Glockenspiel", offset: -24 }, 
      { id: "vibraphone", name: "Vibraphone", offset: 0 }, 
      { id: "tubular_bells", name: "Tubular Bells", offset: 0 }, 
      { id: "timpani", name: "Timpani", offset: 0 }, 
      { id: "steel_drums", name: "Steel Drums", offset: 0 }
  ]}
];

// --- FINGERING DATA ---
const FINGERING_DATA = {
    brass_valves: { "F#3": [1,1,1], "G3": [1,0,1], "G#3": [0,1,1], "A3": [1,1,0], "A#3": [1,0,0], "B3": [0,1,0], "C4": [0,0,0], "C#4": [1,1,1], "D4": [1,0,1], "D#4": [0,1,1], "E4": [1,1,0], "F4": [1,0,0], "F#4": [0,1,0], "G4": [0,0,0], "G#4": [0,1,1], "A4": [1,1,0], "A#4": [1,0,0], "B4": [0,1,0], "C5": [0,0,0], "C#5": [1,1,0], "D5": [1,0,0], "D#5": [0,1,0], "E5": [0,0,0], "F5": [1,0,0] },
    brass_slide: { "E2": 7, "F2": 6, "F#2": 5, "G2": 4, "G#2": 3, "A2": 2, "A#2": 1, "B2": 7, "C3": 6, "C#3": 5, "D3": 4, "D#3": 3, "E3": 2, "F3": 1, "F#3": 5, "G3": 4, "G#3": 3, "A3": 2, "A#3": 1, "B3": 4, "C4": 3, "C#4": 2, "D4": 1 },
    woodwind_holes: { "C4": [1,1,1,1,1,1,1], "D4": [1,1,1,1,1,1,0], "E4": [1,1,1,1,1,0,0], "F4": [1,1,1,1,0,1,1], "G4": [1,1,1,0,0,0,0], "A4": [1,1,0,0,0,0,0], "B4": [1,0,0,0,0,0,0], "C5": [0,1,0,0,0,0,0] }
};

const NOTE_COLORS = { 'C': '#ef4444', 'D': '#f97316', 'E': '#eab308', 'F': '#22c55e', 'G': '#3b82f6', 'A': '#a855f7', 'B': '#ec4899' };
const SCALE_RULES = { "C Major": ["C", "D", "E", "F", "G", "A", "B"], "G Major": ["G", "A", "B", "C", "D", "E", "F#"], "D Major": ["D", "E", "F#", "G", "A", "B", "C#"], "A Major": ["A", "B", "C#", "D", "E", "F#", "G#"], "E Major": ["E", "F#", "G#", "A", "B", "C#", "D#"], "B Major": ["B", "C#", "D#", "E", "F#", "G#", "A#"], "F Major": ["F", "G", "A", "Bb", "C", "D", "E"], "Bb Major": ["Bb", "C", "D", "Eb", "F", "G", "A"], "Eb Major": ["Eb", "F", "G", "Ab", "Bb", "C", "D"], "Ab Major": ["Ab", "Bb", "C", "Db", "Eb", "F", "G"], "Db Major": ["Db", "Eb", "F", "Gb", "Ab", "Bb", "C"], "Gb Major": ["Gb", "Ab", "Bb", "Cb", "Db", "Eb", "F"], "Cb Major": ["Cb", "Db", "Eb", "Fb", "Gb", "Ab", "Bb"], "A Minor": ["A", "B", "C", "D", "E", "F", "G"], "E Minor": ["E", "F#", "G", "A", "B", "C", "D"], "B Minor": ["B", "C#", "D", "E", "F#", "G", "A"], "F# Minor": ["F#", "G#", "A", "B", "C#", "D", "E"], "C# Minor": ["C#", "D#", "E", "F#", "G#", "A", "B"], "G# Minor": ["G#", "A#", "B", "C#", "D#", "E", "F#"], "D# Minor": ["D#", "E#", "F#", "G#", "A#", "B", "C#"], "D Minor": ["D", "E", "F", "G", "A", "Bb", "C"], "G Minor": ["G", "A", "Bb", "C", "D", "Eb", "F"], "C Minor": ["C", "D", "Eb", "F", "G", "Ab", "Bb"], "F Minor": ["F", "G", "Ab", "Bb", "C", "Db", "Eb"], "Bb Minor": ["Bb", "C", "Db", "Eb", "F", "Gb", "Ab"], "Eb Minor": ["Eb", "F", "Gb", "Ab", "Bb", "Cb", "Db"] };
const SONG_LIBRARY = { 5: { name: "Performance: Ode to Joy", instruction: "Play Beethoven!", clef: "treble", range: "high", keySignature: "C", measures: [["E4", "E4", "F4", "G4"], ["G4", "F4", "E4", "D4"], ["C4", "C4", "D4", "E4"], ["E4", "D4", "D4", "D4"]] }, 10: { name: "Performance: Twinkle Twinkle", instruction: "Extend your range!", clef: "treble", range: "high", keySignature: "C", measures: [["C4", "C4", "G4", "G4"], ["A4", "A4", "G4", "G4"], ["F4", "F4", "E4", "E4"], ["D4", "D4", "C4", "C4"]] }, 15: { name: "Performance: Au Clair de la Lune", instruction: "French folk classic.", clef: "treble", range: "high", keySignature: "C", measures: [["C4", "C4", "C4", "D4"], ["E4", "D4", "C4", "E4"], ["D4", "D4", "C4", "C4"], ["C4", "C4", "C4", "D4"]] }, 20: { name: "Performance: Bass Clef March", instruction: "Left Hand skills!", clef: "bass", range: "low", keySignature: "C", measures: [["C3", "G3", "E3", "C3"], ["G2", "B2", "D3", "G3"], ["C3", "G3", "E3", "C3"], ["F3", "D3", "C3", "C3"]] } };

// --- STICKER COLLECTION ---
const STICKER_COLLECTION = [ { id: 0, name: "Golden Harp", color: "bg-yellow-100 border-yellow-400" }, { id: 1, name: "Electric Guitar", color: "bg-red-100 border-red-400" }, { id: 2, name: "Saxophone", color: "bg-orange-100 border-orange-400" }, { id: 3, name: "Grand Piano", color: "bg-slate-100 border-slate-400" }, { id: 4, name: "Violin", color: "bg-amber-100 border-amber-400" }, { id: 5, name: "Trumpet", color: "bg-yellow-100 border-yellow-500" }, { id: 6, name: "Drums", color: "bg-blue-100 border-blue-400" }, { id: 7, name: "Banjo", color: "bg-green-100 border-green-400" }, { id: 8, name: "Accordion", color: "bg-purple-100 border-purple-400" }, { id: 9, name: "Clarinet", color: "bg-gray-100 border-gray-400" }, { id: 10, name: "Cello", color: "bg-amber-50 border-amber-800" }, { id: 11, name: "Flute", color: "bg-cyan-100 border-cyan-400" }, { id: 12, name: "Tuba", color: "bg-yellow-50 border-yellow-600" }, { id: 13, name: "Singer", color: "bg-pink-100 border-pink-400" }, { id: 14, name: "Synthesizer", color: "bg-indigo-100 border-indigo-400" } ];

function getLevelContent(levelNum, config = null) {
  if (config && config.mode === 'custom') {
      const isBass = config.clef === 'bass'; const scaleName = config.scale; const validNotes = SCALE_RULES[scaleName] || SCALE_RULES['C Major']; let vfKey = scaleName.split(' ')[0]; let minOctave = isBass ? 2 : 4; let maxOctave = isBass ? 3 : 5; const measures = [];
      for (let m = 0; m < 4; m++) { const measureNotes = []; for (let n = 0; n < 4; n++) { const noteName = validNotes[Math.floor(Math.random() * validNotes.length)]; let octave = Math.floor(Math.random() * (maxOctave - minOctave + 1)) + minOctave; if (config.clef === 'bass' && octave > 3 && ["G","A","B"].includes(noteName)) octave = 3; if (config.clef === 'treble' && octave === 5 && ["C","D","E"].includes(noteName) === false) octave = 4; measureNotes.push(noteName + octave); } measures.push(measureNotes); }
      return { id: 999, name: `Practice: ${scaleName}`, instruction: `Drill: ${scaleName} (${config.clef})`, clef: config.clef, range: isBass ? "low" : "high", keySignature: vfKey, measures: measures, type: "drill" };
  }
  if (SONG_LIBRARY[levelNum]) return { id: levelNum, ...SONG_LIBRARY[levelNum], type: "song" };
  const isBass = (levelNum >= 11 && levelNum < 15) || (levelNum > 20 && Math.random() > 0.5); let keySig = "C"; if (levelNum >= 16 && levelNum < 20) keySig = "G"; if (levelNum >= 21) keySig = Math.random() > 0.5 ? "G" : "F"; const clef = isBass ? "bass" : "treble"; const validNotes = SCALE_RULES[keySig + " Major"]; let minOctave = isBass ? 2 : 4; let maxOctave = isBass ? 3 : 5; if (levelNum < 5) maxOctave = 4; const measures = [];
  for (let m = 0; m < 4; m++) { const measureNotes = []; for (let n = 0; n < 4; n++) { const noteName = validNotes[Math.floor(Math.random() * validNotes.length)]; let octave = Math.floor(Math.random() * (maxOctave - minOctave + 1)) + minOctave; if (clef === "bass" && octave > 3 && ["G","A","B"].includes(noteName)) octave = 3; if (clef === "treble" && octave === 5 && ["C","D","E"].includes(noteName) === false) octave = 4; measureNotes.push(noteName + octave); } measures.push(measureNotes); }
  return { id: levelNum, name: `Level ${levelNum}: ${isBass ? 'Bass' : 'Treble'} Training`, instruction: `Drill: ${keySig} Major Scale`, clef: clef, range: isBass ? "low" : "high", keySignature: keySig, measures: measures, type: "drill" };
}

const KEYS_HIGH = [{ note: "C4", type: "white" }, { note: "C#4", type: "black" }, { note: "D4", type: "white" }, { note: "D#4", type: "black" }, { note: "E4", type: "white" }, { note: "F4", type: "white" }, { note: "F#4", type: "black" }, { note: "G4", type: "white" }, { note: "G#4", type: "black" }, { note: "A4", type: "white" }, { note: "A#4", type: "black" }, { note: "B4", type: "white" }, { note: "C5", type: "white" }, { note: "C#5", type: "black" }, { note: "D5", type: "white" }, { note: "D#5", type: "black" }, { note: "E5", type: "white" }, { note: "F5", type: "white" }, { note: "F#5", type: "black" }, { note: "G5", type: "white" }, { note: "G#5", type: "black" }, { note: "A5", type: "white" }, { note: "A#5", type: "black" }, { note: "B5", type: "white" }, { note: "C6", type: "white" }];
const KEYS_LOW = [{ note: "C2", type: "white" }, { note: "C#2", type: "black" }, { note: "D2", type: "white" }, { note: "D#2", type: "black" }, { note: "E2", type: "white" }, { note: "F2", type: "white" }, { note: "F#2", type: "black" }, { note: "G2", type: "white" }, { note: "G#2", type: "black" }, { note: "A2", type: "white" }, { note: "A#2", type: "black" }, { note: "B2", type: "white" }, { note: "C3", type: "white" }, { note: "C#3", type: "black" }, { note: "D3", type: "white" }, { note: "D#3", type: "black" }, { note: "E3", type: "white" }, { note: "F3", type: "white" }, { note: "F#3", type: "black" }, { note: "G3", type: "white" }, { note: "G#3", type: "black" }, { note: "A3", type: "white" }, { note: "A#3", type: "black" }, { note: "B3", type: "white" }, { note: "C4", type: "white" }];

const Particle = ({ x, y, color }) => { const style = { left: x, top: y, backgroundColor: color, '--tx': `${(Math.random() - 0.5) * 100}px`, '--ty': `${(Math.random() - 0.5) * 100}px` }; return <div className="particle" style={style} />; };
const ScorePopup = ({ x, y, text, color }) => <div className="score-popup" style={{ left: x, top: y, color: color }}>{text}</div>;

const getTargetPitch = (noteName, keySignature) => { if (!noteName) return ""; if (noteName.includes("b")) { const map = { "Bb": "A#", "Eb": "D#", "Ab": "G#", "Db": "C#", "Gb": "F#" }; const letter = noteName.slice(0, 2); const octave = noteName.slice(2); if (map[letter]) return map[letter] + octave; } if (noteName.includes("#")) return noteName; const letter = noteName.charAt(0); if (keySignature === "G" && letter === "F") return noteName.replace("F", "F#"); if (keySignature === "F" && letter === "B") return noteName.replace("B", "A#"); return noteName; };
const autoCorrelate = (buffer, sampleRate) => { let SIZE = buffer.length; let rms = 0; for (let i = 0; i < SIZE; i++) { const val = buffer[i]; rms += val * val; } rms = Math.sqrt(rms / SIZE); if (rms < 0.01) return -1; let r1 = 0, r2 = SIZE - 1, thres = 0.2; for (let i = 0; i < SIZE / 2; i++) { if (Math.abs(buffer[i]) < thres) { r1 = i; break; } } for (let i = 1; i < SIZE / 2; i++) { if (Math.abs(buffer[SIZE - i]) < thres) { r2 = SIZE - i; break; } } buffer = buffer.slice(r1, r2); SIZE = buffer.length; let c = new Array(SIZE).fill(0); for (let i = 0; i < SIZE; i++) { for (let j = 0; j < SIZE - i; j++) { c[i] = c[i] + buffer[j] * buffer[j + i]; } } let d = 0; while (c[d] > c[d + 1]) d++; let maxval = -1, maxpos = -1; for (let i = d; i < SIZE; i++) { if (c[i] > maxval) { maxval = c[i]; maxpos = i; } } let T0 = maxpos; let x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1]; let a = (x1 + x3 - 2 * x2) / 2; let b = (x3 - x1) / 2; if (a) T0 = T0 - b / (2 * a); return sampleRate / T0; };
const noteFromPitch = (frequency) => { const noteStrings = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]; const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2)) + 69; const note = Math.round(noteNum); const cents = Math.floor((noteNum - note) * 100); const noteName = noteStrings[note % 12]; const octave = Math.floor(note / 12) - 1; return { note: noteName + octave, cents }; };

// --- TRANSPOSITION LOGIC ENGINE ---
const TranspositionEngine = {
    // Concert Root -> Transposed Root based on interval
    getKeySignature: (concertKey, offset) => {
        if (offset === 0) return concertKey;
        const rootNote = concertKey.split(" ")[0] + "4"; 
        const transposedMidi = Tone.Frequency(rootNote).toMidi() + offset;
        const transposedNote = Tone.Frequency(transposedMidi, "midi").toNote();
        let root = transposedNote.replace(/[0-9]/g, '');
        const enharmonicMap = { "A#": "Bb", "D#": "Eb", "G#": "Ab", "C#": "Db", "F#": "Gb" };
        if (enharmonicMap[root]) root = enharmonicMap[root];
        return root;
    },
    // Concert Note -> Written Note
    getWrittenNote: (concertNote, offset, writtenKeySig) => {
        if (!concertNote) return null;
        if (offset === 0) return concertNote;
        const midi = Tone.Frequency(concertNote).toMidi();
        const writtenMidi = midi + offset;
        const rawNote = Tone.Frequency(writtenMidi, "midi").toNote(); 
        let letter = rawNote.replace(/[0-9]/g, ''); 
        const octave = rawNote.replace(/[^0-9]/g, '');
        const flatKeys = ["F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"];
        if (flatKeys.includes(writtenKeySig)) {
            const sharpToFlat = { "C#": "Db", "D#": "Eb", "F#": "Gb", "G#": "Ab", "A#": "Bb" };
            if (sharpToFlat[letter]) letter = sharpToFlat[letter];
        }
        return letter + octave;
    }
};

// --- CONTEXT-AWARE TEACHER BRAIN ---
const TeacherBrain = {
  getSystemPrompt: (mode) => `
    You are a master music teacher. Current Student Mode: ${mode}.
    ROLE: Mentor with calm authority.
    TONE: Encouraging, concise, direct.
     
    RULES:
    1. DURING PLAY: Use "Micro-feedback" only. Maximum 1 short sentence.
    2. MODE SPECIFIC ADVICE:
       - If Mode is 'Piano', focus on hand shape, fingering, wrist position.
       - If Mode is 'Instrumental', focus on breath support, embouchure, slide/valve precision.
       - If Mode is 'Theory', focus on intervals, key signatures, and note names. Do NOT mention physical technique.
    3. SUCCESS: If the student plays correctly, BE SILENT. Only speak on errors or when specifically asked.
    4. OUTPUT: Plain text only. Spoken word format.
  `,
  
  getErrorPhrases: (mode, errorType) => {
      const phrases = {
          piano: {
              wrong_octave: ["Check your hand position.", "Wrong register, shift your hand.", "Too high, move down."],
              semitone_error: ["Watch the key signature.", "That was a half-step off.", "Check for sharps or flats."],
              general_error: ["Curve your fingers.", "Relax your wrist.", "Reset your hand."]
          },
          instrumental: {
              wrong_octave: ["Overblowing.", "Check your embouchure tightness.", "Too high, relax your lips."],
              semitone_error: ["Check your slide position.", "Adjust your valve combination.", "Listen to the tuning."],
              general_error: ["More breath support.", "Steady airstream.", "Listen closely."]
          },
          theory: {
              wrong_octave: ["That is the right note name, but wrong octave.", "Look at the clef again.", "Check the register."],
              semitone_error: ["Missed the accidental.", "Check the Key Signature.", "Is that sharp or flat?"],
              general_error: ["Review the staff line.", "Count the lines.", "Take your time."]
          }
      };
      
      const category = phrases[mode] || phrases.theory;
      return category[errorType] || category.general_error;
  },

  consult: async (apiKey, logs, recentScore, state, mode) => {
    if (!apiKey) return TeacherBrain.demoResponse(logs, mode);
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
        body: JSON.stringify({ 
            model: "gpt-4o-mini", 
            messages: [
                { role: "system", content: TeacherBrain.getSystemPrompt(mode) }, 
                { role: "user", content: `Score: ${recentScore}. Last 3 events: ${JSON.stringify(logs.slice(-3))}` }
            ], 
            max_tokens: 60 
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error.message);
      return data.choices[0].message.content;
    } catch (e) { console.error("AI Error", e); return "Focus. Let's try again."; }
  },
  
  demoResponse: (logs, mode) => {
    const last = logs[logs.length - 1];
    if (!last) return "Ready when you are.";
    if (last.result === 'correct') return ""; // Silence on success
    
    // Fallback logic if no API key
    const phrases = TeacherBrain.getErrorPhrases(mode, last.result);
    return phrases[Math.floor(Math.random() * phrases.length)];
  }
};

// --- DIGITAL MAESTRO COMPONENT ---
const DigitalMaestro = ({ message, audioRef, isSpeaking }) => {
  const canvasRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const sourceRef = useRef(null);
  const rafIdRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    let audioCtx;
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { console.warn("AudioContext blocked"); }

    if (audioCtx && audioRef.current && !sourceRef.current) {
        try {
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64; 
            const source = audioCtx.createMediaElementSource(audioRef.current);
            source.connect(analyser);
            analyser.connect(audioCtx.destination);
            analyserRef.current = analyser;
            sourceRef.current = source;
            dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
        } catch (e) { console.warn("Audio Context Error (CORS/State):", e); }
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const bars = 20; 

    const draw = () => {
        rafIdRef.current = requestAnimationFrame(draw);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const barWidth = (canvas.width / bars);
        const center = Math.floor(bars / 2);
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        gradient.addColorStop(0, '#06b6d4'); gradient.addColorStop(0.5, '#a855f7'); gradient.addColorStop(1, '#06b6d4'); 
        ctx.fillStyle = gradient;

        let hasAudioData = false;
        if (analyserRef.current && dataArrayRef.current) {
            analyserRef.current.getByteFrequencyData(dataArrayRef.current);
            if (dataArrayRef.current.some(v => v > 0)) hasAudioData = true;
        }

        for (let i = 0; i < bars; i++) {
            let barHeight = 2; 
            if (isSpeaking) {
                if (hasAudioData) {
                    let dataIndex = Math.abs(i - center);
                    let value = dataArrayRef.current[dataIndex] || 0;
                    let shapeMod = 1 - (Math.abs(i - center) / center); 
                    barHeight = (value * 0.8 * shapeMod) + (Math.random() * 5);
                } else {
                    const time = Date.now() / 150;
                    const shapeMod = 1 - (Math.abs(i - center) / center); 
                    const wave = Math.sin(time + (Math.abs(i - center) * 0.5)); 
                    const noise = Math.random() * 20;
                    barHeight = (30 * wave * shapeMod) + 20 + noise;
                    barHeight = Math.max(5, barHeight);
                }
            } else {
                const time = Date.now() / 800;
                barHeight = 4 + Math.sin(time + i) * 2;
            }
            const blocks = Math.floor(barHeight / 6); 
            for(let b=0; b<blocks; b++) {
                ctx.globalAlpha = 0.8 + (Math.random() * 0.2); 
                ctx.fillRect(i * barWidth + 2, (canvas.height/2) - (b*7), barWidth - 4, 5);
                ctx.fillRect(i * barWidth + 2, (canvas.height/2) + (b*7), barWidth - 4, 5);
            }
        }
    };
    draw();
    return () => { if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current); };
  }, [isSpeaking, audioRef]);

  return (
    <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-900 rounded-2xl p-4 border border-slate-700 shadow-2xl relative overflow-hidden flex flex-col justify-center items-center min-h-[160px]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800 to-slate-950 -z-10"></div>
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-10 bg-[length:100%_4px,6px_100%] pointer-events-none"></div>
            <div className="flex justify-between w-full mb-2 px-2">
                <div className="flex gap-1"><div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div><div className="w-2 h-2 rounded-full bg-slate-700"></div></div>
                <div className="text-[9px] font-mono text-cyan-500 tracking-widest opacity-70">MAESTRO_AI_V1</div>
            </div>
            <canvas ref={canvasRef} width={300} height={100} className="w-full h-24 z-0 opacity-90" />
            {!isSpeaking && <div className="text-cyan-500/30 font-mono text-xs mt-2 animate-pulse">AWAITING INPUT...</div>}
        </div>
        <div className="md:col-span-2 bg-slate-900 rounded-2xl p-6 border border-slate-700 shadow-xl flex flex-col relative overflow-hidden min-h-[160px]">
             <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 via-purple-500 to-cyan-500"></div>
             <div className="flex items-center gap-2 mb-3 text-slate-400 border-b border-slate-800 pb-2">
                <Terminal size={16} />
                <span className="text-xs font-mono font-bold uppercase">System Output</span>
             </div>
             <div className="flex-grow flex items-center">
                <p className="font-mono text-lg md:text-xl text-slate-200 leading-relaxed">
                    <span className="text-cyan-400 mr-2">{">"}</span>
                    {message || "System ready. Begin playing to receive feedback."}
                    <span className="inline-block w-2.5 h-5 bg-cyan-500 ml-1 animate-pulse align-middle"></span>
                </p>
             </div>
        </div>
    </div>
  );
};

const FingeringDiagram = ({ instrumentId, noteName }) => {
    const family = PLAYABLE_INSTRUMENTS.find(f => f.instruments.some(i => i.id === instrumentId))?.family;
    const normalize = (n) => n.replace("Bb", "A#").replace("Eb", "D#").replace("Ab", "G#").replace("Db", "C#").replace("Gb", "F#");
    const cleanNote = normalize(noteName);
    if (family === "Keyboards") {
        const isBlack = cleanNote.includes("#"); const keyBase = cleanNote.slice(0, isBlack ? 2 : 1);
        return (<div className="flex flex-col items-center bg-white p-2 rounded-lg shadow-lg border border-slate-200"><div className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Keyboard</div><div className="flex relative h-16 w-32 justify-center border-t-4 border-slate-800 bg-slate-100 rounded-sm overflow-hidden">{['C','D','E','F','G','A','B'].map((k, i) => { const active = k === keyBase.charAt(0); return <div key={k} className={`w-4 h-full border-r border-slate-300 ${active && !isBlack ? 'bg-red-500' : 'bg-white'}`} /> })}<div className={`absolute top-0 w-3 h-8 left-3 ${keyBase === 'C#' ? 'bg-red-500' : 'bg-black'}`} /><div className={`absolute top-0 w-3 h-8 left-8 ${keyBase === 'D#' ? 'bg-red-500' : 'bg-black'}`} /><div className={`absolute top-0 w-3 h-8 left-16 ${keyBase === 'F#' ? 'bg-red-500' : 'bg-black'}`} /><div className={`absolute top-0 w-3 h-8 left-20 ${keyBase === 'G#' ? 'bg-red-500' : 'bg-black'}`} /><div className={`absolute top-0 w-3 h-8 ${keyBase === 'A#' ? 'bg-red-500' : 'bg-black'}`} style={{ left: '6.25rem' }} /></div></div>);
    }
    if (family === "Brass") {
        if (instrumentId === "trombone") { const pos = FINGERING_DATA.brass_slide[cleanNote] || "?"; return (<div className="flex flex-col items-center bg-white p-2 rounded-lg shadow-lg border border-slate-200 w-24"><div className="text-[10px] font-bold text-slate-400 mb-1 uppercase">Position</div><div className="text-4xl font-black text-slate-800">{pos}</div></div>);
        } else { const valves = FINGERING_DATA.brass_valves[cleanNote] || [0,0,0]; return (<div className="flex flex-col items-center bg-white p-2 rounded-lg shadow-lg border border-slate-200"><div className="text-[10px] font-bold text-slate-400 mb-1 uppercase">Valves</div><div className="flex gap-1">{valves.map((isPressed, i) => (<div key={i} className={`w-4 h-12 rounded-full border-2 ${isPressed ? 'bg-slate-800 border-slate-800 mt-2' : 'bg-white border-slate-400'}`} />))}</div></div>); }
    }
    if (family === "Woodwinds") { const holes = FINGERING_DATA.woodwind_holes[cleanNote] || [0,0,0,0,0,0,0]; return (<div className="flex flex-col items-center bg-white p-2 rounded-lg shadow-lg border border-slate-200"><div className="text-[10px] font-bold text-slate-400 mb-1 uppercase">Fingering</div><div className="flex flex-col gap-1">{holes.map((covered, i) => (<div key={i} className={`w-3 h-3 rounded-full border ${covered ? 'bg-black border-black' : 'bg-white border-slate-400'}`} />))}</div></div>); }
    return null; 
};

const ControlPanel = ({ 
  isOpen, onClose, 
  activeInstrumentId, onInstrumentChange, 
  inputMode, setInputMode, 
  metronomeOn, setMetronomeOn, 
  bpm, setBpm, 
  beatsPerMeasure, setBeatsPerMeasure, 
  subdivision, setSubdivision, 
  currentBeat, 
  isMysteryMode, setIsMysteryMode, 
  showNoteHints, setShowNoteHints, 
  isRainbowMode, setIsRainbowMode, 
  practiceConfig, setPracticeConfig, 
  onGeneratePractice, 
  onResetData, onDownloadReport, 
  apiKey, setApiKey, 
  gameMode, setGameMode 
}) => {
  const [isInstrumentMenuOpen, setIsInstrumentMenuOpen] = useState(false); 
  const activeInstrument = PLAYABLE_INSTRUMENTS.flatMap(f => f.instruments).find(i => i.id === activeInstrumentId) || PLAYABLE_INSTRUMENTS[0].instruments[0];

  const handleModeSwitch = (newMode) => {
      setGameMode(newMode);
      if (newMode === 'piano') setInputMode('midi');
      if (newMode === 'instrumental') setInputMode('mic');
      if (newMode === 'theory') setInputMode('keyboard');
  };

  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-black/50 z-[60] backdrop-blur-sm" onClick={onClose} />}
      <div className={`fixed top-0 right-0 h-full w-80 bg-slate-900 shadow-2xl z-[70] transform transition-transform duration-300 ease-in-out border-l border-slate-700 overflow-y-auto ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
            <h2 className="text-xl font-bold text-white flex items-center gap-2"><Settings className="text-blue-400"/> Studio Tools</h2>
            <button onClick={onClose} className="p-2 bg-slate-800 text-slate-300 rounded-full hover:bg-slate-700 hover:text-white transition-colors"><X size={20} /></button>
        </div>
        
        <div className="p-6 space-y-8">
            <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Training Focus</h3>
                <div className="grid grid-cols-3 gap-2 bg-slate-800 p-1 rounded-xl border border-slate-700">
                    <button onClick={() => handleModeSwitch('theory')} className={`flex flex-col items-center justify-center py-2 rounded-lg text-[10px] font-bold transition-all ${gameMode === 'theory' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                        <Brain size={16} className="mb-1" /> Theory
                    </button>
                    <button onClick={() => handleModeSwitch('instrumental')} className={`flex flex-col items-center justify-center py-2 rounded-lg text-[10px] font-bold transition-all ${gameMode === 'instrumental' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                        <Mic2 size={16} className="mb-1" /> Inst.
                    </button>
                    <button onClick={() => handleModeSwitch('piano')} className={`flex flex-col items-center justify-center py-2 rounded-lg text-[10px] font-bold transition-all ${gameMode === 'piano' ? 'bg-amber-600 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}>
                        <PianoIcon size={16} className="mb-1" /> Piano
                    </button>
                </div>
            </div>

            <div className="bg-indigo-900/30 p-4 rounded-xl border border-indigo-500/30">
                <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-wider mb-2 flex items-center gap-2"><Bot size={14}/> Maestro Max (AI)</h3>
                <p className="text-[10px] text-slate-400 mb-3">Mode: <span className="text-white font-bold">{gameMode?.toUpperCase()}</span>. Coaching style adapted.</p>
                <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Paste OpenAI Key (sk-...)" className="w-full bg-slate-800 text-white text-xs p-2 rounded border border-slate-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 mb-2"/>
                <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-[10px] text-indigo-400 hover:text-indigo-300 underline">Get a Key Here</a>
            </div>

          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Game Mode</h3>
            <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700">
                <button onClick={() => setIsMysteryMode(false)} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-colors ${!isMysteryMode ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}><Eye size={16} /> Sight Read</button>
                <button onClick={() => setIsMysteryMode(true)} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-colors ${isMysteryMode ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'}`}><Ear size={16} /> Ear Training</button>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2"><PenTool size={12}/> Custom Practice</h3>
            <div className="bg-slate-800 p-3 rounded-xl border border-slate-700 space-y-3">
                <div className="grid grid-cols-1 gap-2">
                    <div>
                        <label className="text-[10px] text-slate-500 font-bold block mb-1">Clef</label>
                        <select value={practiceConfig.clef} onChange={(e) => setPracticeConfig({...practiceConfig, clef: e.target.value})} className="w-full bg-slate-700 text-white text-xs font-bold py-2 px-2 rounded-lg border-none focus:ring-2 focus:ring-blue-500"><option value="treble">Treble 🎼</option><option value="bass">Bass 🦻</option></select>
                    </div>
                    <div>
                        <label className="text-[10px] text-slate-500 font-bold block mb-1">Scale / Key Center</label>
                        <select value={practiceConfig.scale} onChange={(e) => setPracticeConfig({...practiceConfig, scale: e.target.value})} className="w-full bg-slate-700 text-white text-xs font-bold py-2 px-2 rounded-lg border-none focus:ring-2 focus:ring-blue-500 max-h-40">{Object.keys(SCALE_RULES).map(scaleName => (<option key={scaleName} value={scaleName}>{scaleName}</option>))}</select>
                    </div>
                </div>
                <button onClick={onGeneratePractice} className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2">Generate Level <RefreshCw size={14} /></button>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Input Source</h3>
            <div className="flex flex-col gap-2">
                <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700">
                    <button onClick={() => setInputMode('keyboard')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-colors ${inputMode === 'keyboard' ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'}`}><Keyboard size={16} /> Keys</button>
                    <button onClick={() => setInputMode('mic')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-bold transition-colors ${inputMode === 'mic' ? 'bg-red-500 text-white' : 'text-slate-400 hover:text-white'}`}><Mic size={16} /> Microphone</button>
                </div>
                <button onClick={() => setInputMode('midi')} className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-colors border border-slate-700 ${inputMode === 'midi' ? 'bg-green-600 text-white border-green-500' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}><Cable size={16} /> MIDI Keyboard</button>
            </div>
          </div>

          <div><h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Instrument Sound</h3><div className="bg-slate-800 p-4 rounded-xl border border-slate-700"><div className="flex items-center gap-3 mb-3"><div><div className="text-xs text-slate-500 font-bold uppercase">Current</div><div className="text-sm font-bold text-white">{activeInstrument.name}</div></div></div><button onClick={() => setIsInstrumentMenuOpen(!isInstrumentMenuOpen)} className="w-full flex items-center justify-center gap-2 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-bold transition-colors">{isInstrumentMenuOpen ? "Close List" : "Change Instrument"} <ChevronLeft size={16} className={`transition-transform ${isInstrumentMenuOpen ? "rotate-180" : ""}`} /></button></div></div>
          <div><div className="flex justify-between items-center mb-3"><h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Metronome</h3><button onClick={() => setMetronomeOn(!metronomeOn)} className={`px-3 py-1 rounded-full text-xs font-bold ${metronomeOn ? 'bg-green-500 text-white' : 'bg-slate-700 text-slate-400'}`}>{metronomeOn ? "ON" : "OFF"}</button></div><div className={`transition-opacity duration-300 ${metronomeOn ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}><div className="flex items-center gap-3 mb-4 bg-slate-800 p-3 rounded-lg border border-slate-700"><Clock size={20} className="text-slate-400" /><span className="font-mono text-2xl font-black text-white w-12 text-center">{bpm}</span><input type="range" min="40" max="200" value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="flex-grow h-2 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"/></div><div className="grid grid-cols-2 gap-2 mb-4"><div><label className="text-[10px] text-slate-500 font-bold block mb-1">Time Sig</label><div className="flex bg-slate-800 rounded-lg p-1">{[3, 4].map(num => (<button key={num} onClick={() => setBeatsPerMeasure(num)} className={`flex-1 py-1 text-xs font-bold rounded ${beatsPerMeasure === num ? 'bg-slate-600 text-white' : 'text-slate-500'}`}>{num}/4</button>))}</div></div><div><label className="text-[10px] text-slate-500 font-bold block mb-1">Subdivision</label><div className="flex bg-slate-800 rounded-lg p-1"><button onClick={() => setSubdivision('4n')} className={`flex-1 py-1 text-xs font-bold rounded ${subdivision === '4n' ? 'bg-slate-600 text-white' : 'text-slate-500'}`}>1/4</button><button onClick={() => setSubdivision('8n')} className={`flex-1 py-1 text-xs font-bold rounded ${subdivision === '8n' ? 'bg-slate-600 text-white' : 'text-slate-500'}`}>1/8</button></div></div></div><div className="flex justify-center gap-2 h-4">{Array.from({ length: beatsPerMeasure }).map((_, i) => (<div key={i} className={`w-2 h-2 rounded-full transition-all duration-75 ${metronomeOn && currentBeat === i ? "bg-blue-500 scale-150" : "bg-slate-700"}`} />))}</div></div></div>
          <div><h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Assistance & Data</h3><div className="space-y-2"><button onClick={() => setShowNoteHints(!showNoteHints)} disabled={isMysteryMode} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-700 font-bold transition-all ${showNoteHints ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 text-slate-400'} ${isMysteryMode ? 'opacity-50 cursor-not-allowed' : ''}`}><span className="flex items-center gap-2"><Eye size={18}/> Show Note Names</span><span>{showNoteHints ? "ON" : "OFF"}</span></button><button onClick={() => setIsRainbowMode(!isRainbowMode)} className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-700 font-bold transition-all ${isRainbowMode ? 'bg-pink-600 border-pink-500 text-white' : 'bg-slate-800 text-slate-400'}`}><span className="flex items-center gap-2"><Palette size={18}/> Rainbow Notes</span><span>{isRainbowMode ? "ON" : "OFF"}</span></button><button onClick={onDownloadReport} className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-slate-700 font-bold bg-emerald-900/40 border-emerald-800 text-emerald-400 hover:bg-emerald-900/60 transition-all"><span className="flex items-center gap-2"><FileJson size={18}/> Download Report</span><span className="text-[10px] uppercase font-bold tracking-wider">Teacher</span></button></div>{isMysteryMode && <p className="text-[10px] text-slate-500 mt-2 text-center">Hints disabled in Ear Training mode.</p>}<div className="mt-8 pt-4 border-t border-slate-700"><button onClick={onResetData} className="w-full py-2 bg-red-900/50 hover:bg-red-900 text-red-400 hover:text-red-200 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors"><Trash2 size={14}/> Reset All Progress & Data</button></div></div>
        </div>
      </div>
      <div className={`fixed top-0 right-80 h-full w-72 bg-slate-800 shadow-2xl z-[65] border-l border-slate-600 overflow-y-auto transform transition-transform duration-300 ease-in-out ${isOpen && isInstrumentMenuOpen ? 'translate-x-0' : 'translate-x-full opacity-0 pointer-events-none'}`}><div className="p-4 border-b border-slate-700 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10"><h3 className="font-bold text-white flex items-center gap-2"><Music2 size={18} className="text-blue-400"/> Select Instrument</h3></div><div className="p-4 space-y-6">{PLAYABLE_INSTRUMENTS.map((family) => (<div key={family.family}><div className="text-[10px] font-bold text-slate-500 uppercase mb-2 tracking-wider">{family.family}</div><div className="space-y-1">{family.instruments.map((inst) => (<button key={inst.id} onClick={() => { onInstrumentChange(inst.id); setIsInstrumentMenuOpen(false); }} className={`w-full text-left px-3 py-3 flex items-center gap-3 rounded-lg transition-all ${activeInstrumentId === inst.id ? 'bg-blue-600 text-white shadow-md' : 'text-slate-300 hover:bg-slate-700 hover:text-white'}`}><span className="font-semibold text-sm">{inst.name}</span>{activeInstrumentId === inst.id && <Check size={16} className="ml-auto" />}</button>))}</div></div>))}</div></div>
    </>
  );
};
const StickerBook = ({ unlockedIndices, onClose }) => { const safeIndices = Array.isArray(unlockedIndices) ? unlockedIndices : []; return (<div className="fixed inset-0 bg-slate-900/90 z-50 flex items-center justify-center p-4 backdrop-blur-sm"><div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in duration-300"><div className="bg-blue-600 p-6 flex justify-between items-center"><div><h2 className="text-3xl font-black text-white flex items-center gap-3"><BookOpen /> Reward Stickers</h2></div><button onClick={onClose} className="text-white/80 hover:text-white bg-white/10 p-2 rounded-full"><X size={24} /></button></div><div className="p-8 grid grid-cols-5 gap-4 bg-slate-50">{STICKER_COLLECTION.map((sticker, i) => { const isUnlocked = safeIndices.includes(i); const rot = i % 3 === 0 ? 'rotate-2' : (i % 3 === 1 ? '-rotate-2' : 'rotate-6'); return (<div key={i} className={`aspect-square rounded-xl flex items-center justify-center relative border-4 transition-all ${isUnlocked ? `${sticker.color} border-white shadow-md ${rot}` : "bg-slate-200 border-slate-300 grayscale"}`}>{isUnlocked ? <div className="text-xs font-bold text-slate-700 p-1 text-center leading-tight">{sticker.name}</div> : <Lock className="text-slate-400" />}</div>); })}</div></div></div>); };
const RewardSelector = ({ unlockedIds, onSelect }) => { const safeUnlocked = Array.isArray(unlockedIds) ? unlockedIds : []; const available = STICKER_COLLECTION.map((_, i) => i).filter(i => !safeUnlocked.includes(i)); if (available.length === 0) return null; const choices = available.sort(() => 0.5 - Math.random()).slice(0, 3).map(i => ({ id: i, ...STICKER_COLLECTION[i] })); return (<div className="fixed inset-0 bg-slate-900/95 z-[60] flex items-center justify-center p-4"><div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl p-8 text-center animate-in zoom-in duration-300"><h2 className="text-4xl font-black text-slate-800 mb-2">Performance Perfect!</h2><p className="text-slate-500 mb-8 text-xl">Choose a new instrument for your orchestra:</p><div className="grid grid-cols-3 gap-6">{choices.map(inst => (<button key={inst.id} onClick={() => onSelect(inst.id)} className={`group flex flex-col items-center justify-center p-8 rounded-2xl border-4 border-slate-100 hover:border-blue-500 hover:bg-blue-50 transition-all ${inst.color}`}><div className="text-2xl font-bold text-slate-800">{inst.name}</div></button>))}</div></div></div>); };
const TunerBar = ({ cents }) => { const clamped = Math.max(-50, Math.min(50, cents)); const percent = clamped + 50; const absCents = Math.abs(clamped); let color = "bg-red-500 shadow-red-500/50"; if (absCents < 15) color = "bg-yellow-400 shadow-yellow-400/50"; if (absCents < 5) color = "bg-green-500 shadow-green-500/50"; return (<div className="flex flex-col items-center w-80 relative group mt-2 sm:mt-0"><div className={`absolute -top-6 text-xs font-bold font-mono transition-colors ${absCents < 5 ? 'text-green-400' : 'text-slate-400'}`}>{cents > 0 ? "+" : ""}{Math.round(cents)} cents</div><div className="relative w-full h-8 bg-slate-800 rounded-full border-2 border-slate-700 overflow-hidden shadow-inner">{[...Array(11)].map((_, i) => { const pos = i * 10; const isCenter = i === 5; return ( <div key={i} className={`absolute top-0 bottom-0 w-0.5 ${isCenter ? 'bg-slate-400 h-full opacity-80' : 'bg-slate-600 h-1/3 top-1/3 opacity-50'}`} style={{ left: `${pos}%` }} /> ); })}<div className={`absolute top-0 bottom-0 w-1.5 ${color} shadow-[0_0_15px_currentColor] transition-all duration-100 ease-out z-10`} style={{ left: `${percent}%`, transform: 'translateX(-50%)' }} /></div><div className="flex justify-between w-full text-[9px] text-slate-500 font-mono mt-1 px-1"><span>Flat (b)</span><span>-25</span><span>0</span><span>+25</span><span>Sharp (#)</span></div></div>); };

// --- INTRO SCREEN COMPONENT ---
const IntroScreen = ({ onSelectMode }) => {
    return (
        <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
            <div className="text-center mb-12">
                <div className="inline-block p-4 rounded-full bg-blue-600 mb-4 shadow-[0_0_40px_rgba(37,99,235,0.5)]">
                    <Music2 size={64} className="text-white" />
                </div>
                <h1 className="text-5xl font-black mb-4 tracking-tight">Ensemble Note Quest</h1>
                <p className="text-slate-400 text-xl max-w-md mx-auto">Choose your training path to begin the simulation.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl">
                <button onClick={() => onSelectMode('theory')} className="group relative bg-slate-800 hover:bg-indigo-900/40 p-8 rounded-2xl border border-slate-700 hover:border-indigo-500 transition-all duration-300 text-left hover:-translate-y-2">
                    <div className="absolute top-4 right-4 text-slate-600 group-hover:text-indigo-400 transition-colors"><Brain size={32} /></div>
                    <h3 className="text-2xl font-bold mb-2 text-indigo-400">Theory Mode</h3>
                    <p className="text-slate-400 text-sm mb-6">Focus on sight reading, intervals, and key signatures. No physical instrument required.</p>
                    <div className="inline-flex items-center gap-2 text-sm font-bold text-indigo-400 group-hover:translate-x-2 transition-transform">Start Path <ArrowRight size={16}/></div>
                </button>

                <button onClick={() => onSelectMode('instrumental')} className="group relative bg-slate-800 hover:bg-emerald-900/40 p-8 rounded-2xl border border-slate-700 hover:border-emerald-500 transition-all duration-300 text-left hover:-translate-y-2">
                    <div className="absolute top-4 right-4 text-slate-600 group-hover:text-emerald-400 transition-colors"><Mic2 size={32} /></div>
                    <h3 className="text-2xl font-bold mb-2 text-emerald-400">Instrumental</h3>
                    <p className="text-slate-400 text-sm mb-6">For brass, woodwind, and strings. Connect your microphone. Feedback on tuning and pitch.</p>
                    <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-400 group-hover:translate-x-2 transition-transform">Start Path <ArrowRight size={16}/></div>
                </button>

                <button onClick={() => onSelectMode('piano')} className="group relative bg-slate-800 hover:bg-amber-900/40 p-8 rounded-2xl border border-slate-700 hover:border-amber-500 transition-all duration-300 text-left hover:-translate-y-2">
                    <div className="absolute top-4 right-4 text-slate-600 group-hover:text-amber-400 transition-colors"><PianoIcon size={32} /></div>
                    <h3 className="text-2xl font-bold mb-2 text-amber-400">Piano / Keys</h3>
                    <p className="text-slate-400 text-sm mb-6">Connect via MIDI or use the on-screen keys. Focus on dexterity and accuracy.</p>
                    <div className="inline-flex items-center gap-2 text-sm font-bold text-amber-400 group-hover:translate-x-2 transition-transform">Start Path <ArrowRight size={16}/></div>
                </button>
            </div>
        </div>
    );
};

// --- MAIN APP ---
const STORAGE_KEY = "ENSEMBLE_QUEST_SAVE_V1";

export default function App() {
  const loadSave = () => { try { const saved = localStorage.getItem(STORAGE_KEY); const parsed = saved ? JSON.parse(saved) : null; if (parsed && (!Array.isArray(parsed.unlockedIds) || typeof parsed.highScore !== 'number')) return null; return parsed; } catch(e) { return null; } };
  const saveData = loadSave();

  const [gameMode, setGameMode] = useState(null); // 'theory', 'instrumental', 'piano'
  const [currentLevel, setCurrentLevel] = useState(getLevelContent(1));
  
  // FIX #1: Define missing memoized variables to prevent crash
  const flatVisualSequence = useMemo(() => {
    return (currentLevel?.measures ? currentLevel.measures.flat() : []);
  }, [currentLevel]);

  const currentKeys = useMemo(() => {
    const isBass = currentLevel?.clef === 'bass' || currentLevel?.range === 'low';
    return isBass ? KEYS_LOW : KEYS_HIGH;
  }, [currentLevel]);

  const [globalNoteIndex, setGlobalNoteIndex] = useState(0); 
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(saveData?.highScore || 0);
  const [status, setStatus] = useState("start"); 
  const [audioStarted, setAudioStarted] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false); 
  const [errorMsg, setErrorMsg] = useState("");
  const [health, setHealth] = useState(3);
  const [combo, setCombo] = useState(0);
  const [inputMode, setInputMode] = useState("keyboard"); 
  const [micStatus, setMicStatus] = useState("Mic Off"); 
  const [detectedPitch, setDetectedPitch] = useState("");
  const [pitchCents, setPitchCents] = useState(0); 

  const [metronomeOn, setMetronomeOn] = useState(false);
  const [bpm, setBpm] = useState(90);
  const [beatsPerMeasure, setBeatsPerMeasure] = useState(4); 
  const [subdivision, setSubdivision] = useState('4n');
  const [currentBeat, setCurrentBeat] = useState(0); 
  const metroSynth = useRef(null);
  const metroLoop = useRef(null);
  const beatCountRef = useRef(0);

  const [showNoteHints, setShowNoteHints] = useState(false);
  const [isMysteryMode, setIsMysteryMode] = useState(false); 
  const [isRainbowMode, setIsRainbowMode] = useState(false); 
  const [isPlayingReference, setIsPlayingReference] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState(""); 
  const [isControlPanelOpen, setIsControlPanelOpen] = useState(false); 
  const [practiceConfig, setPracticeConfig] = useState({ clef: 'treble', scale: 'C Major', mode: 'story' }); 
  
  const [showFingerings, setShowFingerings] = useState(false);
  const [apiKey, setApiKey] = useState(""); // FIX #4: Don't load key from storage
  const [teacherMessage, setTeacherMessage] = useState("");
  const [teacherMood, setTeacherMood] = useState("happy");
  
  const [avatarTargetPos, setAvatarTargetPos] = useState(null);
  const audioRef = useRef(null);
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const speechRequestId = useRef(0);

  const micContextRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);
  const stabilityBuffer = useRef([]); 
  const lastTriggerTime = useRef(0); 
  
  // FIX #3: Ref to hold media stream for proper cleanup
  const micStreamRef = useRef(null);

  const [unlockedIds, setUnlockedIds] = useState(Array.isArray(saveData?.unlockedIds) ? saveData.unlockedIds : []); 
  const [showStickerBook, setShowStickerBook] = useState(false);
  const [showRewardSelector, setShowRewardSelector] = useState(false);
  const [activeInstrumentId, setActiveInstrumentId] = useState(saveData?.activeInstrumentId || "grand_piano"); 
  const [sessionLogs, setSessionLogs] = useState(Array.isArray(saveData?.sessionLogs) ? saveData.sessionLogs : []);

  const [particles, setParticles] = useState([]);
  const [popups, setPopups] = useState([]);
  const [shake, setShake] = useState(false);

  const containerRef = useRef(null);
  const sampler = useRef(null); 

  // --- AUDIO INITIALIZATION ---
  const unlockAudio = async () => {
     if (Tone.context.state !== 'running') {
        try {
           await Tone.start();
           setAudioStarted(true);
           console.log("Audio Context Resumed");
        } catch(e) {
           console.error("Context Resume Error", e);
        }
     } else {
        setAudioStarted(true);
     }
  };

  // FIX #4: Remove apiKey from storage effect
  useEffect(() => { 
      const data = { highScore, unlockedIds, activeInstrumentId, sessionLogs }; 
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); 
  }, [highScore, unlockedIds, activeInstrumentId, sessionLogs]);

  const resetData = () => { if(window.confirm("Are you sure? This will delete all your rewards, high scores, and logs.")) { localStorage.removeItem(STORAGE_KEY); setUnlockedIds([]); setHighScore(0); setSessionLogs([]); window.location.reload(); } };
  const downloadReport = () => { const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sessionLogs, null, 2)); const downloadAnchorNode = document.createElement('a'); downloadAnchorNode.setAttribute("href", dataStr); downloadAnchorNode.setAttribute("download", `student_report_${new Date().toISOString().slice(0,10)}.json`); document.body.appendChild(downloadAnchorNode); downloadAnchorNode.click(); downloadAnchorNode.remove(); };
  
  // --- ROBUST AUDIO CONTROL FUNCTIONS ---
  const stopSpeech = () => {
    // 1. Cancel browser TTS
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    
    // 2. Stop OpenAI Audio Element
    if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
    }
    
    // 3. Reset State
    setIsSpeakingAudio(false);
  };

  // --- SIMPLIFIED BROWSER TTS (NO COMPLEX LOGIC) ---
  const playBrowserTTS = (text) => {
    if (!window.speechSynthesis) return;
    
    // Force stop previous
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.1;
    utterance.onstart = () => { setIsSpeakingAudio(true); setTeacherMessage(text); };
    utterance.onend = () => setIsSpeakingAudio(false);
    utterance.onerror = (e) => { console.error("TTS Error", e); setIsSpeakingAudio(false); };
    
    window.speechSynthesis.speak(utterance);
  };

  const playTTS = async (text) => {
    // Increment ID to invalidate previous pending requests
    const currentId = ++speechRequestId.current;
    
    stopSpeech();
    setTeacherMessage(text);
    
    if (!apiKey || !apiKey.startsWith('sk-')) {
        playBrowserTTS(text);
        return;
    }

    try {
        setIsSpeakingAudio(true); 
        const response = await fetch("https://api.openai.com/v1/audio/speech", {
            method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
            body: JSON.stringify({ model: "tts-1", input: text, voice: "fable" })
        });
        
        // RACE CONDITION CHECK: If a new request started while we were fetching, ABORT.
        if (currentId !== speechRequestId.current) return;

        if (!response.ok) throw new Error("OpenAI TTS Failed");
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        
        const audio = new Audio(url);
        audio.crossOrigin = "anonymous";
        audioRef.current = audio;
        
        audio.oncanplaythrough = () => { 
            // Double check ID again before playing
            if (currentId === speechRequestId.current) {
                setIsSpeakingAudio(true); 
                audio.play().catch(e => { console.warn("Autoplay blocked:", e); setIsSpeakingAudio(false); }); 
            }
        };
        audio.onended = () => { setIsSpeakingAudio(false); URL.revokeObjectURL(url); };
        audio.onerror = () => { setIsSpeakingAudio(false); playBrowserTTS(text); };
    } catch (e) {
        if (currentId === speechRequestId.current) {
            console.warn("TTS Fetch Error, falling back", e);
            setIsSpeakingAudio(false); 
            playBrowserTTS(text);
        }
    }
  };

  const speak = (msg) => { playTTS(msg); };

  const triggerTeacher = async (mood = "happy") => {
     setTeacherMood(mood);
     setTeacherMessage(mood === 'happy' ? "Checking analysis..." : "Analyzing...");
     const msg = await TeacherBrain.consult(apiKey, sessionLogs, score, status, gameMode);
     speak(msg);
  };

  const triggerLiveComment = (type, logItem) => {
      // SILENCE RULE: If success and playing, do not interrupt.
      if (type === 'success' && status === 'playing') return;
      
      const now = Date.now();
      // Rate Limit: Only speak every 2.5 seconds max
      if (now - lastTriggerTime.current < 2500) return;
      lastTriggerTime.current = now;

      const phrases = TeacherBrain.getErrorPhrases(gameMode, logItem?.result);
      const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
      setTeacherMood('neutral'); 
      speak(randomPhrase);
  };

  useEffect(() => {
      if (status === 'playing' && containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          const noteX = 10 + (Math.floor(globalNoteIndex / 4) * 220) + ((globalNoteIndex % 4) * 50); 
          const screenX = rect.left + (noteX * (rect.width / 900)); 
          const screenY = rect.top + (rect.height / 2);
          setAvatarTargetPos({ x: screenX, y: screenY });
      } else { setAvatarTargetPos(null); }
  }, [globalNoteIndex, status]);

  useEffect(() => {
    setIsLoaded(false); 
    if (sampler.current) { sampler.current.dispose(); sampler.current = null; }
    metroSynth.current = new Tone.MembraneSynth().toDestination();
    metroSynth.current.volume.value = -10; 
    
    const loadTimer = setTimeout(() => { if(!isLoaded) setIsLoaded(true); }, 3000);

    try {
      const activeInstrument = PLAYABLE_INSTRUMENTS.flatMap(f => f.instruments).find(i => i.id === activeInstrumentId) || PLAYABLE_INSTRUMENTS[0].instruments[0];
      const baseUrl = activeInstrument.type === "salamander" 
         ? "https://tonejs.github.io/audio/salamander/" 
         : `https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM/${activeInstrumentId}-mp3/`;
      
      const mapping = activeInstrument.type === "salamander" 
        ? { A0: "A0.mp3", C1: "C1.mp3", "D#1": "Ds1.mp3", "F#1": "Fs1.mp3", A1: "A1.mp3", C2: "C2.mp3", "D#2": "Ds2.mp3", "F#2": "Fs2.mp3", A2: "A2.mp3", C3: "C3.mp3", "D#3": "Ds3.mp3", "F#3": "Fs3.mp3", A3: "A3.mp3", C4: "C4.mp3", "D#4": "Ds4.mp3", "F#4": "Fs4.mp3", A4: "A4.mp3", C5: "C5.mp3", "D#5": "Ds5.mp3", "F#5": "Fs5.mp3", A5: "A5.mp3", C6: "C6.mp3" }
        : { A2: "A2.mp3", C3: "C3.mp3", D3: "D3.mp3", E3: "E3.mp3", G3: "G3.mp3", A3: "A3.mp3", C4: "C4.mp3", D4: "D4.mp3", E4: "E4.mp3", G4: "G4.mp3", A4: "A4.mp3", C5: "C5.mp3", D5: "D5.mp3", E5: "E5.mp3", G5: "G5.mp3", A5: "A5.mp3", C6: "C6.mp3" };

      sampler.current = new Tone.Sampler({
          urls: mapping,
          release: 1, 
          baseUrl: baseUrl, 
          onload: () => { setIsLoaded(true); clearTimeout(loadTimer); },
          onerror: () => { 
             console.warn("Sample Load Failed. Using Synth."); 
             sampler.current = new Tone.PolySynth(Tone.Synth).toDestination(); 
             setIsLoaded(true); 
             clearTimeout(loadTimer); 
          }
      }).toDestination();
    } catch (e) { 
        console.error("Audio Setup Error", e); 
        sampler.current = new Tone.PolySynth(Tone.Synth).toDestination();
        setIsLoaded(true); 
    }
    return () => clearTimeout(loadTimer);
  }, [activeInstrumentId]); 

  useEffect(() => {
    if (inputMode === 'midi') {
      if (navigator.requestMIDIAccess) { setMicStatus("Looking for MIDI..."); navigator.requestMIDIAccess().then(onMIDISuccess, onMIDIFailure); } else { alert("Web MIDI not supported."); setInputMode('keyboard'); }
    }
  }, [inputMode]);
  const onMIDISuccess = (midiAccess) => { const inputs = midiAccess.inputs.values(); let deviceFound = false; for (let input of inputs) { input.onmidimessage = getMIDIMessage; deviceFound = true; } if (deviceFound) setMicStatus("MIDI Active 🎹"); else setMicStatus("No MIDI Device Found"); midiAccess.onstatechange = (e) => { if(e.port.state === 'connected') setMicStatus("MIDI Active 🎹"); } };
  const onMIDIFailure = () => { setMicStatus("MIDI Access Denied"); };
  const getMIDIMessage = (message) => { const command = message.data[0]; const midiNote = message.data[1]; const velocity = (message.data.length > 2) ? message.data[2] : 0; if (command === 144 && velocity > 0) { const noteName = Tone.Frequency(midiNote, "midi").toNote(); setDetectedPitch(noteName); handleNoteCheck(noteName, null); setTimeout(() => setDetectedPitch(""), 300); } };

  useEffect(() => {
      if (metroLoop.current) { metroLoop.current.dispose(); metroLoop.current = null; }
      if (metroSynth.current) {
          let ticksPerBeat = 1; if (subdivision === '8n') ticksPerBeat = 2; if (subdivision === '8t') ticksPerBeat = 3;
          metroLoop.current = new Tone.Loop((time) => {
              const rawCount = beatCountRef.current;
              if (rawCount % ticksPerBeat === 0) { const visualBeatIndex = (rawCount / ticksPerBeat) % beatsPerMeasure; Tone.Draw.schedule(() => { setCurrentBeat(visualBeatIndex); }, time); }
              const isDownbeat = rawCount % (ticksPerBeat * beatsPerMeasure) === 0; const isMainBeat = rawCount % ticksPerBeat === 0;
              if (isDownbeat) { metroSynth.current.triggerAttackRelease("E2", "32n", time, 1.0); } else if (isMainBeat) { metroSynth.current.triggerAttackRelease("C2", "32n", time, 0.6); } else { metroSynth.current.triggerAttackRelease("G1", "32n", time, 0.2); }
              beatCountRef.current++;
          }, subdivision);
      }
      Tone.Transport.bpm.value = bpm;
      if (metronomeOn) { if (Tone.context.state !== 'running') Tone.start(); if (Tone.Transport.state !== 'started') { beatCountRef.current = 0; setCurrentBeat(0); } metroLoop.current.start(0); Tone.Transport.start(); } else { if (metroLoop.current) metroLoop.current.stop(); Tone.Transport.stop(); setCurrentBeat(0); }
      return () => { if (metroLoop.current) { metroLoop.current.dispose(); metroLoop.current = null; } }
  }, [metronomeOn, bpm, beatsPerMeasure, subdivision]);

  const startMic = async () => { 
    try { 
        await unlockAudio(); 
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); 
        
        // FIX #3: Save stream to ref
        micStreamRef.current = stream;

        const audioCtx = new (window.AudioContext || window.webkitAudioContext)(); 
        micContextRef.current = audioCtx; 
        const analyser = audioCtx.createAnalyser(); 
        analyser.fftSize = 2048; 
        analyserRef.current = analyser; 
        const source = audioCtx.createMediaStreamSource(stream); 
        source.connect(analyser); 
        setMicStatus("Listening"); 
        detectPitch(); 
    } catch (e) { 
        console.error(e); 
        setMicStatus("Permission Denied"); 
        setInputMode("keyboard"); 
        alert("Mic denied."); 
    } 
  };
  
  const stopMic = () => { 
    if (rafRef.current) cancelAnimationFrame(rafRef.current); 
    if (micContextRef.current) micContextRef.current.close(); 
    
    // FIX #3: Clean up tracks
    if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(t => t.stop());
        micStreamRef.current = null;
    }

    setMicStatus("Mic Off"); 
    setDetectedPitch(""); 
  };
  
  const detectPitch = () => {
    if (!analyserRef.current) return;
    const buffer = new Float32Array(analyserRef.current.fftSize);
    analyserRef.current.getFloatTimeDomainData(buffer);
    const freq = autoCorrelate(buffer, micContextRef.current.sampleRate);
    if (freq !== -1) {
      const { note, cents } = noteFromPitch(freq); stabilityBuffer.current.push(note); if (stabilityBuffer.current.length > 5) stabilityBuffer.current.shift();
      if (stabilityBuffer.current.every(val => val === note)) { setDetectedPitch(prev => prev !== note ? note : prev); setPitchCents(cents); const now = Date.now(); if (now - lastTriggerTime.current > 400) { handleNoteCheck(note, null); lastTriggerTime.current = now; } }
    }
    rafRef.current = requestAnimationFrame(detectPitch);
  };
  useEffect(() => { if (inputMode === 'mic' && status === 'playing') { startMic(); } else { stopMic(); } return () => stopMic(); }, [inputMode, status]);

  useEffect(() => {
    if (status === 'start' || status === 'won' || status === 'gameover' || !currentLevel) return;
    const container = containerRef.current; if (!container) return; container.innerHTML = '';
    
    try {
      if (!currentLevel.measures) return;
      const renderer = new Renderer(container, Renderer.Backends.SVG);
      renderer.resize(900, 200); const context = renderer.getContext();
      
      // GET ACTIVE INSTRUMENT OFFSET
      const activeInstrument = PLAYABLE_INSTRUMENTS.flatMap(f => f.instruments).find(i => i.id === activeInstrumentId) || PLAYABLE_INSTRUMENTS[0].instruments[0];
      const transOffset = activeInstrument.offset || 0;

      // CALCULATE WRITTEN KEY SIGNATURE
      const writtenKey = TranspositionEngine.getKeySignature(currentLevel.keySignature, transOffset);

      let noteTracker = 0; const measureWidth = 220; const startX = 10; const startY = 40;
      
      currentLevel.measures.forEach((measureNotes, i) => {
        const x = startX + (i * measureWidth); const stave = new Stave(x, startY, measureWidth);
        
        // RENDER WRITTEN KEY
        if (i === 0) stave.addClef(currentLevel.clef).addTimeSignature("4/4").addKeySignature(writtenKey);
        if (i === currentLevel.measures.length - 1) stave.setEndBarType(Barline.type.END);
        
        stave.setContext(context).draw();
        
        const staveNotes = measureNotes.map((concertNote) => {
          if (!concertNote) return null;

          // CONVERT CONCERT PITCH -> WRITTEN PITCH
          const writtenNote = TranspositionEngine.getWrittenNote(concertNote, transOffset, writtenKey);
          
          let cleanName = writtenNote.replace('#', '').replace('b', ''); 
          let isSharp = writtenNote.includes('#'); 
          let isFlat = writtenNote.includes('b'); 
          let letter = cleanName.charAt(0).toUpperCase(); 
          let octave = cleanName.charAt(1);
          
          const isMystery = isMysteryMode && noteTracker >= globalNoteIndex; 
          
          // Determine VexFlow Key
          let vexKey = `${letter.toLowerCase()}/${octave}`;
          if (isMystery) { 
              vexKey = currentLevel.clef === 'bass' ? 'd/3' : 'b/4'; 
              isSharp = false; isFlat = false; 
          } else { 
              if (isSharp) vexKey = `${letter.toLowerCase()}#/${octave}`; 
              if (isFlat) vexKey = `${letter.toLowerCase()}b/${octave}`; 
          }

          const note = new StaveNote({ keys: [vexKey], duration: "q", auto_stem: true, clef: currentLevel.clef });
          
          if (!isMystery) { 
              if (isSharp) note.addModifier(new Accidental("#")); 
              if (isFlat) note.addModifier(new Accidental("b")); 
          }

          if (isRainbowMode && !isMystery) { const color = NOTE_COLORS[letter] || '#000'; note.setStyle({ fillStyle: color, strokeStyle: color }); }
          if (isMystery) { note.setStyle({ fillStyle: "#94a3b8", strokeStyle: "#94a3b8" }); const question = new Annotation("?").setFont("Arial", 14, "bold").setVerticalJustification(Annotation.VerticalJustify.CENTER_STEM); note.addModifier(question); } 
          else if (showNoteHints) { const annotation = new Annotation(cleanName).setFont("Arial", 10, "bold").setVerticalJustification(Annotation.VerticalJustify.BOTTOM); note.addModifier(annotation); }
          
          if (!isMystery) { 
              if (noteTracker < globalNoteIndex) { note.setStyle({ fillStyle: "#4ade80", strokeStyle: "#4ade80" }); } 
              else if (noteTracker === globalNoteIndex) { const color = shake ? "#ef4444" : (isPlayingReference ? "#60a5fa" : (isRainbowMode ? NOTE_COLORS[letter] : "#3b82f6")); note.setStyle({ fillStyle: color, strokeStyle: color }); } 
              else if (!isRainbowMode) { note.setStyle({ fillStyle: "#94a3b8", strokeStyle: "#94a3b8" }); } 
          }
          
          noteTracker++; return note;
        }).filter(n => n !== null); 
        
        Formatter.FormatAndDraw(context, stave, staveNotes);
      });
      setErrorMsg(""); 
    } catch (e) { console.error(e); setErrorMsg("Rendering Error. Please Refresh."); }
  }, [currentLevel, globalNoteIndex, status, shake, showNoteHints, isPlayingReference, isMysteryMode, isRainbowMode, activeInstrumentId]); 

  const triggerJuice = (e, type, multiplier) => {
    const x = e ? e.clientX : window.innerWidth / 2; const y = e ? e.clientY : window.innerHeight / 2;
    if (type === 'success') { const newParticles = Array.from({ length: 8 }).map((_, i) => ({ id: Date.now() + i, x, y, color: ['#4ade80', '#60a5fa', '#fbbf24'][i % 3] })); setParticles(prev => [...prev, ...newParticles]); const text = multiplier > 1 ? `+${100 * multiplier} (x${multiplier})` : "+100"; setPopups(prev => [...prev, { id: Date.now(), x, y, text, color: '#4ade80' }]); } else { setPopups(prev => [...prev, { id: Date.now(), x, y, text: "-1 ❤️", color: '#ef4444' }]); setShake(true); setTimeout(() => setShake(false), 300); }
    setTimeout(() => { setParticles(prev => prev.filter(p => p.id < Date.now() - 1000)); setPopups(prev => prev.filter(p => p.id < Date.now() - 1000)); }, 1000);
  };

  const playTargetNote = async () => { 
      stopSpeech(); 
      const currentNote = flatVisualSequence[globalNoteIndex]; if (!currentNote || !sampler.current) return; const targetPitch = getTargetPitch(currentNote, currentLevel.keySignature); await unlockAudio(); setIsPlayingReference(true); sampler.current.triggerAttackRelease(targetPitch, "2n"); setTimeout(() => setIsPlayingReference(false), 500); 
  };
  useEffect(() => { const handleKeyDown = (e) => { if (e.code === 'Space' && status === 'playing') { e.preventDefault(); playTargetNote(); } }; window.addEventListener('keydown', handleKeyDown); return () => window.removeEventListener('keydown', handleKeyDown); }, [status, globalNoteIndex, currentLevel]);
  const startGame = async () => { try { await unlockAudio(); setStatus("playing"); setHealth(3); setCombo(0); setGlobalNoteIndex(0); setFeedbackMessage(""); } catch (e) { console.error("Start Error", e); } };
  const handleNoteCheck = (inputNote, e) => { checkNoteLogic(inputNote, e); };
  const gameStateRef = useRef({ globalNoteIndex: 0, level: currentLevel, status: 'start', health: 3, inputMode: "keyboard", activeInstrumentId: "grand_piano" });
  
  useEffect(() => { 
      gameStateRef.current = { 
          globalNoteIndex, 
          level: currentLevel, 
          status, 
          health, 
          inputMode, 
          activeInstrumentId 
      }; 
  }, [globalNoteIndex, currentLevel, status, health, inputMode, activeInstrumentId]);

  const checkNoteLogic = async (inputNote, e) => {
    // Only stop speech if it's talking, don't kill synth
    if(audioRef.current && !audioRef.current.paused) stopSpeech();
    
    // Ensure Context is alive
    if(Tone.context.state !== 'running') await Tone.start();

    const { globalNoteIndex: currentIdx, level, status: currentStatus, health: currentHealth, inputMode: currentInputMode, activeInstrumentId: currentInstrumentId } = gameStateRef.current;
    
    if (currentStatus !== "playing") return;
    const visualNote = level.measures.flat()[currentIdx]; if (!visualNote) return;

    // FIX #2: Correct Transposition Logic Comparison
    const activeInstrument = PLAYABLE_INSTRUMENTS.flatMap(f => f.instruments).find(i => i.id === currentInstrumentId);
    const offset = activeInstrument?.offset ?? 0;
    const writtenKey = TranspositionEngine.getKeySignature(level.keySignature, offset);

    // Target Pitch depends on Input Mode (Concert vs Written)
    const concertTarget = getTargetPitch(visualNote, level.keySignature);
    const writtenTarget = TranspositionEngine.getWrittenNote(visualNote, offset, writtenKey);
    
    // Mic/Midi -> User plays Concert Pitch. Keyboard/UI -> User matches Written Pitch.
    const targetPitch = (currentInputMode === 'mic' || currentInputMode === 'midi') ? concertTarget : writtenTarget;

    const normalize = (n) => n.replace("Bb", "A#").replace("Eb", "D#").replace("Ab", "G#").replace("Db", "C#").replace("Gb", "F#");
    const getNoteOnly = (n) => n.replace(/[0-9]/g, ''); const getOctave = (n) => parseInt(n.replace(/[^0-9]/g, '') || "4");
    const inputNorm = normalize(inputNote); const targetNorm = normalize(targetPitch);
    const isNoteMatch = getNoteOnly(inputNorm) === getNoteOnly(targetNorm);
    const inputOctave = getOctave(inputNorm); const targetOctave = getOctave(targetNorm);
    const isOctaveForgivable = Math.abs(inputOctave - targetOctave) <= 1;

    let resultType = "correct";
    if (isNoteMatch && !isOctaveForgivable) resultType = "wrong_octave";
    else if (!isNoteMatch) { try { const inputMidi = Tone.Frequency(inputNorm).toMidi(); const targetMidi = Tone.Frequency(targetNorm).toMidi(); const diff = Math.abs(inputMidi - targetMidi); if (diff === 1) resultType = "semitone_error"; else resultType = "wrong_note"; } catch(e) { resultType = "wrong_note"; } }
    
    const logItem = { timestamp: Date.now(), target: targetNorm, input: inputNorm, result: resultType, level: level.id, keySig: level.keySignature, instrument: currentInstrumentId };
    setSessionLogs(prev => [...prev.slice(-999), logItem]);

    if (isNoteMatch && isOctaveForgivable) {
      setScore(s => s + 100); setCombo(c => c + 1); setFeedbackMessage("Bullseye! 🎯"); 
      triggerLiveComment('success', logItem);
      
      // Only play audio feedback if NOT using Microphone
      if (currentInputMode !== 'mic') {
          const isPiano = currentInstrumentId === 'grand_piano'; 
          const duration = isPiano ? "2n" : "8n"; 
          if (sampler.current) sampler.current.triggerAttackRelease(concertTarget, duration); // Always play concert sound
      }
      
      triggerJuice(e, 'success', 1); const flatSeq = level.measures.flat();
      if (currentIdx + 1 >= flatSeq.length) { 
          setStatus("won"); 
          triggerTeacher("happy"); 
          if (level.type === 'song') { setTimeout(() => setShowRewardSelector(true), 1000); } 
      } else { setGlobalNoteIndex(prev => prev + 1); }
    } else {
      triggerLiveComment('fail', logItem); 
      if (isMysteryMode) { try { const inputMidi = Tone.Frequency(inputNote).toMidi(); const targetMidi = Tone.Frequency(targetPitch).toMidi(); const diff = inputMidi - targetMidi; if (diff > 2) setFeedbackMessage("Too High! 🚀"); else if (diff > 0) setFeedbackMessage("So Close! 🔥"); else if (diff < -2) setFeedbackMessage("Too Low! 🧊"); else if (diff < 0) setFeedbackMessage("So Close! 🔥"); else setFeedbackMessage("Check Octave?"); } catch(e) { setFeedbackMessage("Try Again!"); } }
      if (inputMode !== 'mic' && !isMysteryMode) { 
          setCombo(0); const newHealth = currentHealth - 1; setHealth(newHealth); if(sampler.current) sampler.current.triggerAttackRelease("A0", "8n"); triggerJuice(e, 'error'); 
          if (newHealth <= 0) { 
              if (score > highScore) setHighScore(score); 
              setStatus("gameover"); 
              triggerTeacher("sad"); 
          } 
      }
    }
  };

  const generatePracticeLevel = () => { setPracticeConfig(prev => ({ ...prev, mode: 'custom' })); const newLevel = getLevelContent(0, { ...practiceConfig, mode: 'custom' }); setCurrentLevel(newLevel); setGlobalNoteIndex(0); setHealth(3); setStatus("playing"); setFeedbackMessage(""); };
  const unlockInstrument = (id) => { setUnlockedIds(prev => [...prev, id]); setShowRewardSelector(false); };
  const restartLevel = () => { setGlobalNoteIndex(0); setHealth(3); setCombo(0); setStatus("playing"); setFeedbackMessage(""); };
  const nextLevel = () => { if (practiceConfig.mode === 'custom') { generatePracticeLevel(); } else { const nextId = currentLevel.id + 1; const nextLevelData = getLevelContent(nextId); setCurrentLevel(nextLevelData); setGlobalNoteIndex(0); setHealth(3); setCombo(0); setStatus("playing"); setFeedbackMessage(""); } };

  if (!gameMode) {
      return <IntroScreen onSelectMode={(mode) => {
          setGameMode(mode);
          unlockAudio();
          // Smart Defaults
          if (mode === 'piano') { setInputMode('midi'); setActiveInstrumentId('grand_piano'); }
          if (mode === 'instrumental') { setInputMode('mic'); }
          if (mode === 'theory') { setInputMode('keyboard'); }
      }} />;
  }

  return (
    <div className={`min-h-screen bg-slate-900 text-white flex flex-col items-center p-4 font-sans ${shake ? 'animate-shake' : ''}`} onClick={unlockAudio}>
      <style>{`
        .particle { position: fixed; width: 8px; height: 8px; border-radius: 50%; pointer-events: none; z-index: 9999; animation: explode 0.8s ease-out forwards; }
        .score-popup { position: fixed; font-weight: 900; font-size: 1.5rem; pointer-events: none; z-index: 9999; text-shadow: 0 2px 4px rgba(0,0,0,0.5); animation: floatUp 0.8s ease-out forwards; }
        @keyframes explode { 0% { transform: translate(0, 0) scale(1); opacity: 1; } 100% { transform: translate(var(--tx), var(--ty)) scale(0); opacity: 0; } }
        @keyframes floatUp { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(-50px); opacity: 0; } }
        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
        .animate-shake { animation: shake 0.2s ease-in-out; }
      `}</style>
      
      {!audioStarted && <div className="fixed top-0 left-0 w-full p-2 bg-red-600 text-white text-center font-bold z-[200] cursor-pointer animate-pulse">⚠️ Audio Locked - Tap Anywhere to Start</div>}

      {particles.map(p => <Particle key={p.id} {...p} />)}
      {popups.map(p => <ScorePopup key={p.id} {...p} />)}
      {showStickerBook && <StickerBook unlockedIndices={unlockedIds} onClose={() => setShowStickerBook(false)} />}
      {showRewardSelector && <RewardSelector unlockedIds={unlockedIds} onSelect={unlockInstrument} />}
      
      <ControlPanel 
        isOpen={isControlPanelOpen} 
        onClose={() => setIsControlPanelOpen(false)} 
        activeInstrumentId={activeInstrumentId} 
        onInstrumentChange={setActiveInstrumentId} 
        inputMode={inputMode} 
        setInputMode={setInputMode} 
        metronomeOn={metronomeOn} 
        setMetronomeOn={setMetronomeOn} 
        bpm={bpm} 
        setBpm={setBpm} 
        beatsPerMeasure={beatsPerMeasure} 
        setBeatsPerMeasure={setBeatsPerMeasure} 
        subdivision={subdivision} 
        setSubdivision={setSubdivision} 
        currentBeat={currentBeat} 
        isMysteryMode={isMysteryMode} 
        setIsMysteryMode={setIsMysteryMode} 
        showNoteHints={showNoteHints} 
        setShowNoteHints={setShowNoteHints} 
        isRainbowMode={isRainbowMode} 
        setIsRainbowMode={setIsRainbowMode} 
        practiceConfig={practiceConfig} 
        setPracticeConfig={setPracticeConfig} 
        onGeneratePractice={generatePracticeLevel} 
        onResetData={resetData} 
        onDownloadReport={downloadReport} 
        apiKey={apiKey} 
        setApiKey={setApiKey}
        gameMode={gameMode}
        setGameMode={setGameMode}
      />

      <header className="w-full max-w-5xl flex justify-between items-center mb-6 p-4 bg-slate-800 rounded-2xl shadow-lg border border-slate-700">
        <div className="flex items-center gap-3"><div className="bg-blue-600 p-2 rounded-lg"><Volume2 size={24} /></div><div><h1 className="font-bold text-xl leading-none">Ensemble Note Quest</h1><p className="text-xs text-slate-400 mt-1">Mode: <span className="text-blue-400 font-bold uppercase">{gameMode}</span></p></div></div>
        <div className="flex items-center gap-4">
          <button onClick={() => setShowFingerings(!showFingerings)} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-colors ${showFingerings ? 'bg-amber-500 text-white' : 'bg-slate-700 text-slate-400 hover:text-white'}`}><Hand size={18} /> {showFingerings ? "Hide" : "Show"} Fingering</button>
          <button onClick={() => setShowStickerBook(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold transition-colors"><BookOpen size={18} /> Rewards <span className="bg-indigo-800 px-2 py-0.5 rounded-full text-xs">{unlockedIds.length}</span></button>
          {!isMysteryMode ? (<div className="flex flex-col items-end"><div className="text-xs text-slate-400 uppercase tracking-wider mb-1">Integrity</div><div className="flex gap-1">{[...Array(3)].map((_, i) => (<Heart key={i} size={24} className={i < health ? "fill-red-500 text-red-500" : "fill-slate-700 text-slate-700"} />))}</div></div>) : (<div className="flex flex-col items-end opacity-50 grayscale"><div className="text-xs text-slate-400 uppercase tracking-wider mb-1">Practice Mode</div><div className="flex gap-1"><Heart size={24} className="text-slate-600 fill-slate-600" /></div></div>)}
          <button onClick={() => setIsControlPanelOpen(true)} className="p-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"><Menu size={24} /></button>
        </div>
      </header>

      {/* --- DIGITAL MAESTRO --- */}
      <div className="w-full max-w-5xl">
          <DigitalMaestro message={teacherMessage} audioRef={audioRef} isSpeaking={isSpeakingAudio} />
      </div>

      {(inputMode === 'mic' || inputMode === 'midi') && (<div className="w-full max-w-5xl mb-4 bg-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between border border-slate-700 shadow-md gap-4"><div className="flex items-center gap-3"><Activity className={micStatus.includes('Active') || micStatus.includes('Listening') ? 'text-green-400 animate-pulse' : 'text-slate-500'} /><span className="font-mono text-sm text-slate-300">{micStatus}</span></div>{inputMode === 'mic' && <div className="flex justify-center flex-grow"><TunerBar cents={pitchCents} /></div>}<div className="flex items-center gap-4"><span className="text-xs uppercase text-slate-500">Detected:</span><span className="text-xl font-black text-white w-12 text-center">{detectedPitch || "--"}</span></div></div>)}

      <main className="w-full max-w-5xl bg-white rounded-xl shadow-2xl overflow-hidden relative min-h-[300px] flex flex-col">
        <div className="bg-slate-100 p-3 border-b flex justify-between items-center text-slate-600 text-sm font-semibold"><span className="flex items-center gap-2">{isMysteryMode && <Ear size={16} className="text-purple-600" />}{currentLevel.name}</span><span>{status === 'playing' ? `Note ${globalNoteIndex + 1} / ${flatVisualSequence.length}` : 'Quest Status'}</span></div>

        <div className="flex-grow flex flex-col justify-center items-center p-4 bg-white relative overflow-x-auto">
          {errorMsg && <div className="text-red-500 p-4 font-bold">{errorMsg}</div>}
          {isMysteryMode && status === 'playing' && (<div className="mb-6 flex flex-col items-center animate-in fade-in slide-in-from-top-4"><div className="text-slate-400 text-sm font-bold mb-2 flex items-center gap-1"><MousePointer2 size={14} /> Tap staff or button to hear note</div><button onClick={playTargetNote} className={`group relative flex items-center gap-3 px-8 py-4 rounded-full text-lg font-black transition-all transform hover:scale-105 ${isPlayingReference ? 'bg-purple-600 text-white shadow-xl scale-95' : 'bg-slate-100 text-slate-700 hover:bg-purple-50'}`}><Volume2 size={32} className={isPlayingReference ? "animate-ping" : "text-purple-600"} />{isPlayingReference ? "Listening..." : "Repeat Note"}</button>{feedbackMessage && (<div className={`mt-4 px-6 py-2 rounded-lg font-bold text-lg animate-bounce ${feedbackMessage.includes('Bullseye') ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{feedbackMessage}</div>)}</div>)}
          
          {status === 'playing' && showFingerings && !isMysteryMode && (gameMode !== 'theory') && (
             <div className="mb-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
                <FingeringDiagram instrumentId={activeInstrumentId} noteName={TranspositionEngine.getWrittenNote(flatVisualSequence[globalNoteIndex], (PLAYABLE_INSTRUMENTS.flatMap(f => f.instruments).find(i => i.id === activeInstrumentId)?.offset ?? 0), TranspositionEngine.getKeySignature(currentLevel.keySignature, (PLAYABLE_INSTRUMENTS.flatMap(f => f.instruments).find(i => i.id === activeInstrumentId)?.offset ?? 0)))} />
             </div>
          )}

          {status === "start" && !errorMsg && (<div className="text-center p-8"><div className="mb-6 relative inline-block"><Music size={64} className="text-blue-500 mx-auto" />{!isLoaded && <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-full"><Loader2 className="animate-spin text-blue-600" size={32} /></div>}</div><h2 className="text-3xl font-bold text-slate-800 mb-2">Ready, Apprentice?</h2><p className="text-slate-500 mb-6">{currentLevel.instruction}</p>{isLoaded ? <button onClick={startGame} className="px-8 py-3 bg-blue-600 text-white font-bold rounded-full hover:bg-blue-500 shadow-lg transition-transform hover:scale-105">Begin Quest</button> : <button disabled className="px-8 py-3 bg-slate-300 text-slate-500 font-bold rounded-full cursor-not-allowed">Loading Instruments...</button>}</div>)}
          {(status === "playing") && !errorMsg && (<div key={currentLevel.id} ref={containerRef} className={`transform scale-100 origin-center transition-opacity ${isMysteryMode ? 'cursor-pointer hover:opacity-80 active:scale-95' : ''}`} onClick={isMysteryMode ? playTargetNote : undefined} title={isMysteryMode ? "Click to hear the hidden note" : ""} />)}
          {status === "won" && (<div className="text-center">{currentLevel.type === 'song' ? <div className="mb-4 animate-bounce"><Star size={80} className="text-yellow-400 mx-auto drop-shadow-lg fill-yellow-200" /></div> : <Trophy size={64} className="text-yellow-500 mx-auto mb-4" />}<h2 className="text-3xl font-bold text-slate-800 mb-2">{currentLevel.type === 'song' ? 'Performance Perfect!' : 'Level Complete'}</h2><p className="text-slate-500 mb-6">Score: {score}</p><div className="flex gap-4 justify-center"><button onClick={restartLevel} className="flex items-center gap-2 px-6 py-2 rounded-full bg-slate-200 text-slate-700 font-bold hover:bg-slate-300">Replay</button><button onClick={nextLevel} className="flex items-center gap-2 px-6 py-2 rounded-full bg-blue-600 text-white font-bold hover:bg-blue-500 shadow-lg">{practiceConfig.mode === 'custom' ? "Next Drill" : "Next Level"} <ArrowRight size={18} /></button></div></div>)}
          {status === "gameover" && (<div className="text-center animate-in fade-in zoom-in duration-300"><Frown size={64} className="text-red-500 mx-auto mb-4" /><h2 className="text-3xl font-bold text-slate-800 mb-2">Quest Failed</h2><p className="text-slate-500 mb-6">The dissonance was too strong.</p><button onClick={restartLevel} className="flex items-center gap-2 px-8 py-3 bg-red-600 text-white font-bold rounded-full hover:bg-red-500 shadow-lg mx-auto"><RefreshCw size={18} /> Try Again</button></div>)}
        </div>
      </main>

      <div className="mt-8 flex justify-center w-full max-w-5xl px-2 overflow-x-auto pb-4 gap-0">
        {currentKeys.map((k) => {
            const normalize = (n) => n.replace("Bb", "A#").replace("Eb", "D#").replace("Ab", "G#").replace("Db", "C#").replace("Gb", "F#");
            const isMicMatch = (inputMode === 'mic' || inputMode === 'midi') && detectedPitch !== "..." && normalize(detectedPitch).replace(/[0-9]/g, '') === normalize(k.note).replace(/[0-9]/g, '');
          return (<button key={k.note} onClick={(e) => handleNoteCheck(k.note, e)} disabled={status !== 'playing' || inputMode === 'mic' || inputMode === 'midi'} className={`flex-shrink-0 relative transition-all rounded-b-md shadow-sm ${k.type === "white" ? "h-32 w-14 bg-gradient-to-b from-white to-slate-100 text-slate-900 border-x border-b border-slate-300 active:bg-slate-200 z-0" : "h-20 w-10 bg-gradient-to-b from-black to-slate-800 text-white border-x border-b border-black -mx-5 z-10"} ${isMicMatch ? "ring-4 ring-green-400 z-50 scale-105 shadow-[0_0_20px_rgba(74,222,128,0.5)] bg-green-50" : ""} ${inputMode === 'mic' || inputMode === 'midi' ? 'opacity-90' : 'active:translate-y-1 active:border-b-0'} disabled:cursor-not-allowed`}><span className={`absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-black ${k.type === "white" ? "text-black" : "text-white"}`}>{k.note.replace(/[0-9]/g, '')}</span></button>);
        })}
      </div>
    </div>
  );
}