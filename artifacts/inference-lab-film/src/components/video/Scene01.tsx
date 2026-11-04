import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';

const EASE = [0.22, 1, 0.36, 1] as const;

export function Scene01() {
  const [phase, setPhase] = useState(0);
  const [pop, setPop] = useState(0);
  useSceneTimer([
    { time: 80, callback: () => setPop(1) },
    { time: 520, callback: () => setPop(2) },
    { time: 960, callback: () => setPop(3) },
    { time: 2350, callback: () => setPhase(1) },
    { time: 3050, callback: () => setPhase(2) },
    { time: 4250, callback: () => setPhase(3) },
  ]);

  return (
    <motion.section
      className="film-scene grain"
      style={{ background: '#efefe5', color: '#17263f' }}
      initial={{ opacity: 0, scale: 1.03 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.08, x: '-2%' }}
      transition={{ duration: 0.46, ease: EASE }}
    >
      <div className="absolute inset-0 film-grid opacity-70" />
      <div className="absolute left-[7.5%] top-[9%] flex items-center gap-[1.1vmin]">
        <span className="h-[1.1vmin] w-[1.1vmin] bg-[#17263f]" />
        <span className="film-mono scene-kicker uppercase">INFERENCE LAB / FIELD NOTE 01</span>
      </div>
      <div className="absolute left-[8%] top-[25%] z-10">
        <motion.div
          className="film-display text-[18vmin] font-semibold leading-[.8]"
          initial={{ x: -24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.24, duration: 0.44, ease: EASE }}
        >ONE</motion.div>
        <motion.div
          className="film-display mt-[1.1vmin] text-[18vmin] font-semibold leading-[.8]"
          initial={{ x: -24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.59, duration: 0.44, ease: EASE }}
        >IMAGE.</motion.div>
        <div className="mt-[4.6vmin] h-px w-[25vmin] bg-[#17263f]/35" />
        <p className="film-mono mt-[1.7vmin] text-[3vmin] uppercase tracking-[.1em]">A signal enters.</p>
      </div>
      <motion.div
        className="absolute left-[62%] top-[50%] flex aspect-square w-[29vmin] -translate-y-1/2 items-center justify-center bg-[#2447bf] film-shadow"
        initial={{ scale: 0.72, rotate: -4, opacity: 0 }}
        animate={{
          scale: phase === 3 ? 2.75 : pop === 1 ? 1.06 : pop === 2 ? 0.985 : pop === 3 ? 1 : 0.72,
          rotate: phase === 3 ? 4 : 0,
          x: phase === 3 ? '-8vw' : 0,
          opacity: phase === 3 ? 0.2 : pop > 0 ? 1 : 0,
        }}
        transition={{
          scale: phase === 3 ? { duration: 0.72, ease: [0.5, 0, 0.8, 0.45] } : { type: 'spring', stiffness: 265, damping: 14 },
          x: { duration: 0.72, ease: [0.5, 0, 0.8, 0.45] },
          rotate: { duration: 0.72, ease: EASE },
          opacity: { duration: 0.68, ease: EASE },
        }}
      >
        <motion.div
          className="relative flex h-[70%] w-[70%] items-center justify-center border-[.28vmin] border-[#eff0e7]/85"
          animate={{ scale: phase === 1 ? 0.78 : 1, rotate: phase === 2 ? 45 : 0 }}
          transition={{ duration: 0.42, ease: EASE }}
        >
          <div className="absolute left-[15%] top-[18%] h-[30%] w-[30%] bg-[#c9f36b]" />
          <div className="absolute right-[14%] top-[24%] h-[21%] w-[21%] rounded-full bg-[#eff0e7]" />
          <div className="absolute bottom-[16%] left-[15%] h-[.7vmin] w-[68%] bg-[#eff0e7]/70" />
          <div className="absolute bottom-[26%] left-[15%] h-[.7vmin] w-[42%] bg-[#eff0e7]/50" />
          <motion.div className="absolute bottom-[34%] left-[15%] flex gap-[.55vmin]"
            initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: phase >= 2 ? 1 : 0, scale: phase >= 2 ? 1 : 0.7 }}
            transition={{ duration: 0.28 }}>
            {Array.from({ length: 5 }, (_, index) => <i key={index} className={`h-[1.1vmin] w-[1.1vmin] ${index === 2 ? 'bg-[#c9f36b]' : 'bg-[#eff0e7]/75'}`} />)}
          </motion.div>
        </motion.div>
        <span className="absolute left-[-2.2vmin] top-[-2.2vmin] h-[4.4vmin] w-[4.4vmin] border-l-[.5vmin] border-t-[.5vmin] border-[#c9f36b]" />
        <span className="absolute bottom-[-2.2vmin] right-[-2.2vmin] h-[4.4vmin] w-[4.4vmin] border-b-[.5vmin] border-r-[.5vmin] border-[#c9f36b]" />
      </motion.div>
      <motion.div
        className="film-mono absolute bottom-[13%] right-[9%] text-[1.7vmin] uppercase tracking-[.12em] text-[#52627b]"
        key={phase < 1 ? 'input' : phase < 2 ? 'formats' : 'payload'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: phase === 3 ? 0 : 1, y: 0 }}
        transition={{ duration: 0.28 }}
      >
        {phase < 1 ? 'INPUT / 01' : phase < 2 ? 'JPEG · PNG · WEBP' : 'PAYLOAD / READY'}
      </motion.div>
      <div className="absolute bottom-[7.5%] left-[7.5%] film-mono micro-label uppercase text-[#52627b]">01 — 05 <span className="px-[1vmin]">/</span> THE INPUT</div>
    </motion.section>
  );
}
