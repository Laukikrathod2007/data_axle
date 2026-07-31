import { useEffect, useRef, useState } from 'react'

// Avatar style presets — inspired by TruGen.ai avatar gallery
export const AVATAR_STYLES = [
  { id: 'priya',  name: 'Priya',  skin: '#c4956a', hair: '#2d1b0e', eyes: '#6366f1', lips: '#c97a6a', shirt: '#1e293b', gender: 'f' },
  { id: 'clara',  name: 'Clara',  skin: '#e8c9a0', hair: '#4a3728', eyes: '#8b5cf6', lips: '#d4877a', shirt: '#0f172a', gender: 'f' },
  { id: 'sofia',  name: 'Sofia',  skin: '#dbb892', hair: '#1a1a2e', eyes: '#3b82f6', lips: '#c4706a', shirt: '#1e1b4b', gender: 'f' },
  { id: 'lisa',   name: 'Lisa',   skin: '#f0d5b0', hair: '#3d2914', eyes: '#06b6d4', lips: '#e08e7a', shirt: '#1e293b', gender: 'f' },
  { id: 'alex',   name: 'Alex',   skin: '#d4a574', hair: '#1c1c1c', eyes: '#6366f1', shirt: '#1e293b', gender: 'm' },
  { id: 'aman',   name: 'Aman',   skin: '#b8845c', hair: '#0f0f0f', eyes: '#8b5cf6', shirt: '#0f172a', gender: 'm' },
  { id: 'jason',  name: 'Jason',  skin: '#e0b890', hair: '#2c1810', eyes: '#3b82f6', shirt: '#1e1b4b', gender: 'm' },
  { id: 'sameer', name: 'Sameer', skin: '#c49a6c', hair: '#1a1a1a', eyes: '#06b6d4', shirt: '#1e293b', gender: 'm' },
]

/**
 * TruGen Avatar — animated AI interviewer face.
 * SVG-based: smooth animations, no 3D/WebGL needed.
 * Props:
 *   speaking: boolean — triggers waveform + glow when AI is talking
 *   size: number — pixel size (default 200)
 *   style: string — avatar style ID (default 'priya')
 */
export default function TruGenAvatar({ speaking = false, size = 200, style = 'priya' }) {
  const [blinking, setBlinking] = useState(false)
  const [pupilX, setPupilX] = useState(0)
  const [pupilY, setPupilY] = useState(0)
  const blinkTimer = useRef(null)
  const pupilTimer = useRef(null)
  const s = size
  const cx = s / 2
  const cy = s / 2
  const r = s * 0.42
  const st = AVATAR_STYLES.find(a => a.id === style) || AVATAR_STYLES[0]

  // Blink every 3-5 seconds
  useEffect(() => {
    const blink = () => {
      setBlinking(true)
      setTimeout(() => setBlinking(false), 150)
      blinkTimer.current = setTimeout(blink, 2500 + Math.random() * 3500)
    }
    blinkTimer.current = setTimeout(blink, 2000)
    return () => clearTimeout(blinkTimer.current)
  }, [])

  // Subtle pupil movement every 2-3 seconds
  useEffect(() => {
    const move = () => {
      setPupilX((Math.random() - 0.5) * 4)
      setPupilY((Math.random() - 0.5) * 3)
      pupilTimer.current = setTimeout(move, 2000 + Math.random() * 2000)
    }
    pupilTimer.current = setTimeout(move, 1500)
    return () => clearTimeout(pupilTimer.current)
  }, [])

  // Waveform bars
  const bars = [0.4, 1, 0.6, 0.85, 0.5, 0.9, 0.35, 1, 0.55, 0.7]

  return (
    <div className="relative" style={{ width: s, height: s }}>
      {/* Glow ring when speaking */}
      {speaking && (
        <div className="absolute inset-0 rounded-full animate-pulse"
          style={{
            background: 'radial-gradient(circle, rgba(99,102,241,0.15) 40%, transparent 70%)',
            transform: 'scale(1.3)',
          }}
        />
      )}
      <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} className="relative z-10">
        <defs>
          <radialGradient id="faceGrad" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#4a4f5e"/>
            <stop offset="100%" stopColor="#1e2128"/>
          </radialGradient>
          <radialGradient id="glowGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(99,102,241,0.2)"/>
            <stop offset="100%" stopColor="transparent"/>
          </radialGradient>
          <filter id="softShadow">
            <feDropShadow dx="0" dy="4" stdDeviation="8" floodColor="rgba(0,0,0,0.5)"/>
          </filter>
        </defs>

        {/* Hair (behind head) */}
        <ellipse cx={cx} cy={cy - r * 0.15} rx={r * 1.02} ry={r * 0.65} fill={st.hair} opacity="0.9"/>
        <rect x={cx - r * 1.02} y={cy - r * 0.35} width={r * 2.04} height={r * 0.7} fill={st.hair} rx={r * 0.5}/>

        {/* Head with skin tone */}
        <circle cx={cx} cy={cy} r={r} fill={st.skin} filter="url(#softShadow)"/>

        {/* Subtle face highlight */}
        <ellipse cx={cx - r * 0.15} cy={cy - r * 0.35} rx={r * 0.3} ry={r * 0.25} fill="rgba(255,255,255,0.08)"/>

        {/* Left eye */}
        <g transform={`translate(${cx - r * 0.28}, ${cy - r * 0.1})`}>
          <ellipse cx="0" cy="0" rx={r * 0.15} ry={blinking ? 1.5 : r * 0.09} fill="white" style={{ transition: 'ry 0.1s' }}/>
          {!blinking && <ellipse cx={pupilX * 0.3} cy={pupilY * 0.3} rx={r * 0.07} ry={r * 0.07} fill={st.eyes} style={{ transition: 'cx 1.5s, cy 1.5s' }}/>}
          {!blinking && <ellipse cx={pupilX * 0.35} cy={pupilY * 0.35} rx={r * 0.035} ry={r * 0.035} fill="#0f0f23"/>}
          {!blinking && <ellipse cx={-r * 0.03} cy={-r * 0.03} rx={r * 0.02} ry={r * 0.02} fill="white"/>}
        </g>

        {/* Right eye */}
        <g transform={`translate(${cx + r * 0.28}, ${cy - r * 0.1})`}>
          <ellipse cx="0" cy="0" rx={r * 0.15} ry={blinking ? 1.5 : r * 0.09} fill="white" style={{ transition: 'ry 0.1s' }}/>
          {!blinking && <ellipse cx={pupilX * 0.3} cy={pupilY * 0.3} rx={r * 0.07} ry={r * 0.07} fill={st.eyes} style={{ transition: 'cx 1.5s, cy 1.5s' }}/>}
          {!blinking && <ellipse cx={pupilX * 0.35} cy={pupilY * 0.35} rx={r * 0.035} ry={r * 0.035} fill="#0f0f23"/>}
          {!blinking && <ellipse cx={-r * 0.03} cy={-r * 0.03} rx={r * 0.02} ry={r * 0.02} fill="white"/>}
        </g>

        {/* Nose */}
        <ellipse cx={cx} cy={cy + r * 0.05} rx={r * 0.04} ry={r * 0.03} fill="rgba(0,0,0,0.08)"/>

        {/* Mouth */}
        <path d={`M ${cx - r * 0.13} ${cy + r * 0.2} Q ${cx} ${cy + r * 0.28} ${cx + r * 0.13} ${cy + r * 0.2}`} fill="none" stroke={st.lips} strokeWidth={r * 0.025} strokeLinecap="round" opacity="0.7"/>

        {/* Eyebrows */}
        <line x1={cx - r * 0.35} y1={cy - r * 0.2} x2={cx - r * 0.15} y2={cy - r * 0.22} stroke={st.hair} strokeWidth={r * 0.025} strokeLinecap="round" opacity="0.6"/>
        <line x1={cx + r * 0.15} y1={cy - r * 0.22} x2={cx + r * 0.35} y2={cy - r * 0.2} stroke={st.hair} strokeWidth={r * 0.025} strokeLinecap="round" opacity="0.6"/>

        {/* Glow circle behind head */}
        <circle cx={cx} cy={cy} r={r * 1.08} fill="none" stroke={speaking ? 'rgba(99,102,241,0.4)' : 'rgba(99,102,241,0.1)'} strokeWidth="2" style={{ transition: 'stroke 0.5s' }}/>
      </svg>

      {/* Waveform bars when speaking */}
      {speaking && (
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-end gap-[3px] h-6 z-20">
          {bars.map((h, i) => (
            <div
              key={i}
              className="w-[3px] rounded-full bg-indigo-400"
              style={{
                height: `${h * 14 + 4}px`,
                animation: `waveform ${0.6 + h * 0.3}s ease-in-out ${i * 0.08}s infinite alternate`,
                opacity: 0.6 + h * 0.4,
              }}
            />
          ))}
        </div>
      )}

      <style>{`
        @keyframes waveform {
          0% { transform: scaleY(0.3); }
          100% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  )
}
