import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';

const EASE = [0.22, 1, 0.36, 1] as const;
const BEATS = ['UPLOAD.', 'BATCH.', 'PREDICT.'];
const NODES = [
  { label: 'IMAGE', x: '9%' },
  { label: 'API', x: '29%' },
  { label: 'BATCH', x: '49%' },
  { label: 'MODEL', x: '69%' },
  { label: 'RANK', x: '89%' },
];

export function Scene05() {
  const [beat, setBeat] = useState(0);
  const [resolve, setResolve] = useState(false);
  const [line, setLine] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [finale, setFinale] = useState(false);
  useSceneTimer([
    { time: 480, callback: () => setBeat(1) },
    { time: 860, callback: () => setBeat(2) },
    { time: 1450, callback: () => setLine(true) },
    { time: 1700, callback: () => setResolve(true) },
    { time: 3800, callback: () => setPulse(true) },
    { time: 4500, callback: () => setFinale(true) },
  ]);
  return (
    <motion.section
      className="film-scene grain"
      style={{ background: '#111923', color: '#efefe5' }}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0.5, scale: 1.025 }}
      transition={{ duration: 0.42, ease: EASE }}
    >
      <div className="absolute inset-0 film-grid-dark opacity-65" />
      <div className="absolute left-[8%] top-[8%] film-mono scene-kicker uppercase text-[#c9f36b]">INFERENCE LAB <span className="px-[1vmin] text-[#efefe5]/40">/</span> A REAL-TIME IMAGE API</div>
      <div className="absolute left-1/2 top-[26%] flex h-[32vmin] w-[84%] -translate-x-1/2 items-center justify-between">
        <div className="absolute left-[2%] right-[2%] top-1/2 h-[.26vmin] -translate-y-1/2 bg-[#efefe5]/22" />
        <motion.div className="absolute left-[2%] top-1/2 h-[.36vmin] -translate-y-1/2 bg-[#c9f36b]"
          initial={{ width: 0 }} animate={{ width: line ? '96%' : '0%' }} transition={{ duration: 0.8, ease: EASE }} />
        {NODES.map((node, i) => (
          <motion.div key={node.label} className="absolute top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-[1.5vmin]"
            style={{ left: node.x }} initial={{ scale: 0.55, opacity: 0 }} animate={{ scale: line ? 1 : 0.55, opacity: line ? 1 : 0 }}
            transition={{ delay: i * 0.13, duration: 0.32, ease: EASE }}>
            <div className={`flex h-[5.3vmin] w-[5.3vmin] items-center justify-center border ${i === 4 ? 'border-[#c9f36b] bg-[#c9f36b]' : 'border-[#efefe5]/70 bg-[#111923]'}`}>
              <span className={`film-mono text-[1.3vmin] ${i === 4 ? 'text-[#111923]' : 'text-[#efefe5]'}`}>0{i + 1}</span>
            </div>
            <span className="film-mono text-[1.25vmin] uppercase tracking-[.08em] text-[#efefe5]/70">{node.label}</span>
          </motion.div>
        ))}
        <motion.div className="absolute left-[2%] top-1/2 z-20 h-[1.5vmin] w-[1.5vmin] -translate-y-1/2 bg-[#c9f36b]"
          animate={{ x: finale ? '74vw' : pulse ? ['0vw', '74vw'] : 0, opacity: finale ? 0 : 1 }}
          transition={{ x: { duration: pulse ? 0.58 : 0.2, ease: pulse ? 'linear' : EASE }, opacity: { duration: 0.2 } }} />
      </div>
      <div className="absolute left-1/2 top-[10%] h-[21vmin] w-[76%] -translate-x-1/2">
        <AnimatePresence mode="sync">
          {!resolve && (
            <motion.div key={BEATS[beat]} className="film-display absolute inset-0 flex items-center justify-center text-center text-[29vmin] font-bold leading-[.85] text-[#efefe5]"
              initial={{ opacity: 0, scale: 0.72, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.13, y: -8 }} transition={{ duration: 0.25, ease: EASE }}>
              {BEATS[beat]}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <motion.div className="absolute left-[14%] top-[51%]"
        initial={{ opacity: 0, x: -18 }} animate={{ opacity: resolve ? 1 : 0, x: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <div className="film-display text-[10vmin] font-semibold leading-[.78]">INFERENCE</div>
        <div className="film-display mt-[1.2vmin] text-[10vmin] font-semibold leading-[.78] text-[#c9f36b]">LAB</div>
      </motion.div>
      <motion.p className="absolute left-[14.5%] top-[78%] max-w-[34%] text-[2.15vmin] leading-[1.28] text-[#efefe5]/70"
        initial={{ opacity: 0 }} animate={{ opacity: resolve ? 1 : 0 }} transition={{ delay: 1.15, duration: 0.36 }}>
        A real-time image inference API and public demo.
      </motion.p>
      <motion.div className="film-mono absolute bottom-[7.5%] left-[8%] right-[8%] flex items-center justify-between border-t border-[#efefe5]/25 pt-[1.4vmin] text-[1.35vmin] uppercase tracking-[.09em] text-[#efefe5]/55"
        initial={{ opacity: 0, y: 7 }} animate={{ opacity: resolve ? 1 : 0, y: 0 }} transition={{ delay: 1.55, duration: 0.34 }}>
        <span>DEMO NOW. PROTECTED SERVICE NEXT.</span>
        <span>UPLOAD → PREDICTION</span>
      </motion.div>
      <motion.div className="absolute left-[62%] top-[50%] flex aspect-square w-[29vmin] -translate-y-1/2 items-center justify-center border border-[#c9f36b] bg-[#2447bf] film-shadow"
        initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: finale ? 1 : 0, scale: finale ? 1 : 0.7, x: finale ? 0 : 0 }}
        transition={{ duration: 0.42, ease: EASE }}>
        <span className="absolute left-[15%] top-[15%] h-[70%] w-[70%] border-[.28vmin] border-[#efefe5]/85" />
        <span className="absolute left-[-2.2vmin] top-[-2.2vmin] h-[4.4vmin] w-[4.4vmin] border-l-[.5vmin] border-t-[.5vmin] border-[#c9f36b]" />
        <span className="film-mono absolute bottom-[1.1vmin] right-[1.2vmin] text-[1.3vmin] text-[#efefe5]">INPUT 01</span>
      </motion.div>
      <motion.div className="absolute h-[1.2vmin] w-[1.2vmin] rounded-full bg-[#c9f36b]"
        style={{ left: 'calc(62% - 2.2vmin)', top: 'calc(50% - 16.7vmin)' }}
        animate={{ opacity: finale ? 1 : 0, scale: finale ? 1 : 0 }}
        transition={{ duration: 0.2 }} />
    </motion.section>
  );
}
