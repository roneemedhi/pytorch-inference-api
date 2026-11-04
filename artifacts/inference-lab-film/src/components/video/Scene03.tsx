import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';

const EASE = [0.22, 1, 0.36, 1] as const;

export function Scene03() {
  const [phase, setPhase] = useState(0);
  useSceneTimer([
    { time: 1100, callback: () => setPhase(1) },
    { time: 2200, callback: () => setPhase(2) },
    { time: 3300, callback: () => setPhase(3) },
    { time: 4250, callback: () => setPhase(4) },
  ]);
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#2447bf', color: '#efefe5' }}
      initial={{ opacity: 0, rotate: -1, scale: 0.95 }}
      animate={{ opacity: 1, rotate: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 1.09, rotate: 2 }}
      transition={{ duration: 0.42, ease: EASE }}
    >
      <div className="absolute inset-0 opacity-25" style={{ backgroundImage: 'linear-gradient(rgba(239,239,229,.24) 1px, transparent 1px),linear-gradient(90deg,rgba(239,239,229,.24) 1px,transparent 1px)', backgroundSize: '9vmin 9vmin' }} />
      <div className="absolute left-[7%] top-[8%]">
        <div className="film-mono scene-kicker uppercase text-[#c9f36b]">03 / BATCHING</div>
        <h2 className="film-display mt-[1.3vmin] text-[7.5vmin] font-semibold leading-[.9]">BATCH, NOT<br />A BOTTLENECK.</h2>
      </div>
      <div className="absolute right-[8%] top-[10%] flex items-center gap-[1.2vmin]">
        <div className="film-mono text-[2.6vmin]">BATCH</div>
        <motion.div className="flex h-[5.2vmin] w-[5.2vmin] items-center justify-center rounded-full border-[.28vmin] border-[#c9f36b] text-[2.3vmin]"
          animate={{ rotate: phase >= 1 ? 360 : 0 }} transition={{ duration: 0.85, ease: 'linear' }}>≤8</motion.div>
      </div>
      <div className="absolute left-[17%] top-[42%] flex h-[37vmin] w-[37vmin] items-center justify-center [perspective:900px]">
        <motion.div
          className="relative grid h-full w-full grid-cols-2 grid-rows-2 gap-[.8vmin]"
          animate={{ rotateX: phase >= 2 ? 11 : 0, rotateY: phase >= 2 ? -8 : 0, rotateZ: phase >= 3 ? 12 : 0, scale: phase === 4 ? 2.3 : 1 }}
          transition={{ duration: phase === 4 ? 0.62 : 0.6, ease: EASE }}
        >
          {[
            ['#17263f', '#c9f36b', '#d9e0d8'],
            ['#efefe5', '#17263f', '#c9f36b'],
            ['#c9f36b', '#efefe5', '#17263f'],
            ['#17263f', '#d9e0d8', '#efefe5'],
          ].map((tones, i) => (
            <motion.div
              key={i}
              className="relative flex items-center justify-center border border-[#efefe5]/35"
              style={{ background: tones[0] }}
              initial={{ scale: 0.7, rotate: i % 2 ? 4 : -4, opacity: 0 }}
              animate={{ scale: phase >= 0 ? 1 : 0.7, rotate: 0, opacity: 1, y: phase >= 3 ? (i < 2 ? '15%' : '-15%') : 0 }}
              transition={{ type: 'spring', stiffness: 255, damping: 19, delay: 0.1 + i * 0.3 }}
            >
              <div className="grid grid-cols-2 gap-[.7vmin]">
                <i className="h-[2.6vmin] w-[2.6vmin]" style={{ background: tones[1] }} />
                <i className="h-[2.6vmin] w-[2.6vmin] rounded-full" style={{ background: tones[2] }} />
                <i className="h-[2.6vmin] w-[2.6vmin] rounded-full" style={{ background: tones[2] }} />
                <i className="h-[2.6vmin] w-[2.6vmin]" style={{ background: tones[1] }} />
              </div>
              <span className="film-mono absolute bottom-[1.3vmin] right-[1.4vmin] text-[1.35vmin] text-[#efefe5]/65">IMG 0{i + 1}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
      <div className="absolute right-[11%] top-[38%] w-[33%]">
        <motion.div className="film-mono text-[2.8vmin] text-[#c9f36b]"
          initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.45, duration: 0.35 }}>WAIT ≤ 12 ms</motion.div>
        <motion.div className="my-[2.2vmin] h-px w-full bg-[#efefe5]/35" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.72, duration: 0.45, ease: EASE }} />
        <motion.div className="film-mono text-[2.8vmin]"
          initial={{ opacity: 0, x: 14 }} animate={{ opacity: phase >= 1 ? 1 : 0, x: 0 }} transition={{ duration: 0.35 }}>ONE WORKER</motion.div>
        <motion.div className="mt-[4vmin] film-display text-[4.4vmin] leading-[.95]"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: phase >= 3 ? 1 : 0, y: 0 }} transition={{ duration: 0.42, ease: EASE }}>
          4 images<br /><span className="text-[#c9f36b]">→</span> 1 tensor
        </motion.div>
      </div>
      <div className="absolute bottom-[9%] left-[8%] right-[8%] flex items-center gap-[1vmin]">
        <span className="film-mono micro-label uppercase text-[#efefe5]/70">QUEUE</span>
        {Array.from({ length: 8 }, (_, i) => (
          <motion.i key={i} className={`h-[.55vmin] flex-1 ${i < 4 ? 'bg-[#c9f36b]' : 'bg-[#efefe5]/25'}`}
            initial={{ scaleX: 0, transformOrigin: 'left' }} animate={{ scaleX: phase >= 1 ? 1 : 0 }} transition={{ delay: 0.12 * i, duration: 0.3 }} />
        ))}
        <span className="film-mono micro-label uppercase text-[#efefe5]/70">CAP 128</span>
      </div>
      <motion.div className="absolute left-[49%] top-[49%] h-[3vmin] w-[3vmin] bg-[#c9f36b]"
        animate={{ scale: phase === 4 ? 12 : 0, rotate: phase === 4 ? 45 : 0, opacity: phase === 4 ? 0.22 : 0 }}
        transition={{ duration: 0.42, ease: [0.5, 0, 0.8, 0.45] }} />
    </motion.section>
  );
}
