import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';

const EASE = [0.22, 1, 0.36, 1] as const;

export function Scene02() {
  const [stage, setStage] = useState(0);
  useSceneTimer([
    { time: 650, callback: () => setStage(1) },
    { time: 2150, callback: () => setStage(2) },
    { time: 3250, callback: () => setStage(3) },
    { time: 4150, callback: () => setStage(4) },
    { time: 4550, callback: () => setStage(5) },
  ]);
  return (
    <motion.section
      className="film-scene grain"
      style={{ background: '#111923', color: '#efefe5' }}
      initial={{ opacity: 0, scale: 1.08 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, y: '-2%' }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      <div className="absolute inset-0 film-grid-dark opacity-80" />
      <div className="absolute left-[7%] right-[7%] top-[8%] flex items-center justify-between">
        <span className="film-mono scene-kicker uppercase text-[#c9f36b]">02 / REQUEST CONTROL</span>
        <span className="film-mono micro-label uppercase text-[#efefe5]/45">ASYNC PATH · FASTAPI</span>
      </div>
      <motion.div
        className="absolute left-[7%] top-[22%] flex items-center gap-[1.5vmin]"
        initial={{ x: -26, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.14, duration: 0.4, ease: EASE }}
      >
        <span className="film-mono text-[3.1vmin] text-[#c9f36b]">POST</span>
        <span className="film-mono text-[3.1vmin]">/v1/classify</span>
      </motion.div>
      <motion.div
        className="absolute left-[7%] top-[30%] film-mono text-[1.8vmin] tracking-[.05em] text-[#efefe5]/58"
        initial={{ opacity: 0 }} animate={{ opacity: stage >= 1 ? 1 : 0 }} transition={{ duration: 0.3 }}
      >X-API-Key <span className="text-[#c9f36b]">••••••••••</span></motion.div>
      <div className="absolute left-[7%] top-[44%] flex h-[20%] w-[12%] flex-col items-center justify-center border border-[#efefe5]/30 bg-[#2447bf]">
        <motion.div className="mb-[1.5vmin] grid grid-cols-3 gap-[.5vmin]"
          initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: stage >= 2 ? 1 : 0.7, opacity: stage >= 2 ? 1 : 0 }} transition={{ duration: 0.35, ease: EASE }}>
          <i className="h-[1.2vmin] w-[1.2vmin] bg-[#c9f36b]" /><i className="h-[1.2vmin] w-[1.2vmin] bg-[#efefe5]" /><i className="h-[1.2vmin] w-[1.2vmin] bg-[#c9f36b]" />
          <i className="h-[1.2vmin] w-[1.2vmin] bg-[#efefe5]" /><i className="h-[1.2vmin] w-[1.2vmin] bg-[#c9f36b]" /><i className="h-[1.2vmin] w-[1.2vmin] bg-[#efefe5]" />
        </motion.div>
        <span className="film-mono micro-label uppercase">VALIDATE</span>
      </div>
      <div className="absolute left-[19%] top-[54%] h-[.28vmin] w-[12%] bg-[#c9f36b]/75" />
      <div className="absolute left-[31%] top-[37%] h-[40%] w-[.25vmin] bg-[#efefe5]/40" />
      <div className="absolute left-[31%] top-[37%] h-[.25vmin] w-[21%] bg-[#efefe5]/40" />
      <div className="absolute left-[31%] top-[77%] h-[.25vmin] w-[21%] bg-[#efefe5]/40" />
      <div className="absolute left-[31%] top-[37%] h-[40%] w-[.25vmin] bg-[#efefe5]/40" />
      <div className="absolute left-[50%] top-[37%] flex h-[40%] w-[36%] items-center justify-between">
        {Array.from({ length: 7 }, (_, i) => (
          <motion.div
            key={i}
            className={`relative flex h-[92%] w-[12%] items-center justify-center border ${i < 5 ? 'border-[#c9f36b]/60 bg-[#1a2b40]' : 'border-[#efefe5]/22 bg-transparent'}`}
            initial={{ y: 18, opacity: 0, scale: 0.85 }}
            animate={{ y: stage >= 3 && i < 5 ? 0 : 18, opacity: stage >= 3 && i < 5 ? 1 : 0, scale: stage >= 3 && i < 5 ? 1 : 0.85 }}
            transition={{ delay: i * 0.105, duration: 0.34, ease: EASE }}
          >
            <span className="film-mono text-[1.7vmin] text-[#c9f36b]">{String(i + 1).padStart(2, '0')}</span>
            {i === 4 && <span className="absolute -right-[.9vmin] top-[-1vmin] h-[102%] w-[.3vmin] bg-[#c9f36b]" />}
          </motion.div>
        ))}
      </div>
      <motion.div
        className="absolute right-[7%] top-[22%] text-right"
        initial={{ x: 22, opacity: 0 }} animate={{ x: 0, opacity: stage >= 1 ? 1 : 0 }} transition={{ duration: 0.4, ease: EASE }}
      >
        <div className="film-display text-[5vmin] font-medium leading-none">128</div>
        <div className="film-mono mt-[1vmin] text-[1.65vmin] uppercase tracking-[.1em] text-[#c9f36b]">QUEUE LIMIT</div>
      </motion.div>
      <motion.div
        className="absolute right-[7%] top-[62%] film-mono text-[1.9vmin] text-[#ee786e]"
        initial={{ opacity: 0, x: 12 }} animate={{ opacity: stage >= 4 ? 1 : 0, x: 0 }} transition={{ duration: 0.3 }}
      >OVERFLOW → 429</motion.div>
      <motion.div
        className="absolute left-[7%] bottom-[13%] text-[2.1vmin] text-[#efefe5]/80"
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: stage >= 2 && stage < 5 ? 1 : 0, y: 0 }} transition={{ duration: 0.3 }}
      >Format. Size. Dimensions.</motion.div>
      <motion.div className="absolute bottom-[12%] right-[8%] h-[3.4vmin] w-[3.4vmin] bg-[#c9f36b]"
        animate={{ scale: stage === 5 ? 13 : 1, x: stage === 5 ? '-17vw' : 0, opacity: stage === 5 ? 0.2 : 1, rotate: stage === 5 ? 35 : 0 }}
        transition={{ duration: 0.43, ease: [0.5, 0, 0.8, 0.45] }} />
    </motion.section>
  );
}
