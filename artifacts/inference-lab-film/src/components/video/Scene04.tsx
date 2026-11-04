import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';

const EASE = [0.22, 1, 0.36, 1] as const;
const RESULTS = [
  { label: 'tabby cat', score: '0.81', width: '81%' },
  { label: 'tiger cat', score: '0.12', width: '42%' },
  { label: 'Egyptian cat', score: '0.03', width: '26%' },
  { label: 'Persian cat', score: '0.02', width: '22%' },
  { label: 'other', score: '0.02', width: '18%' },
];

export function Scene04() {
  const [rows, setRows] = useState(0);
  const [impact, setImpact] = useState(false);
  useSceneTimer([
    { time: 1550, callback: () => setRows(1) },
    { time: 1950, callback: () => setRows(2) },
    { time: 2350, callback: () => setRows(3) },
    { time: 2750, callback: () => setRows(4) },
    { time: 3150, callback: () => setRows(5) },
    { time: 3450, callback: () => setImpact(true) },
  ]);
  return (
    <motion.section
      className="film-scene"
      style={{ background: '#efefe5', color: '#17263f' }}
      initial={{ opacity: 0, scale: 1.04, rotate: 1 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.95, x: '2%' }}
      transition={{ duration: 0.42, ease: EASE }}
    >
      <div className="absolute left-[7%] top-[8%] film-mono scene-kicker uppercase text-[#52627b]">04 / MODEL OUTPUT</div>
      <div className="absolute left-[11%] top-[29%] flex h-[42vmin] w-[42vmin] items-center justify-center rounded-full border-[.2vmin] border-[#17263f]/25">
        <div className="absolute inset-[11%] rounded-full border border-[#2447bf]/35" />
        <div className="absolute inset-[24%] rounded-full border-[.4vmin] border-[#2447bf]" />
        {Array.from({ length: 24 }, (_, i) => (
          <motion.i
            key={i}
            className="absolute left-1/2 top-0 h-[2.2vmin] w-[.32vmin] origin-bottom bg-[#2447bf]"
            style={{ transform: `translateX(-50%) rotate(${i * 15}deg)`, transformOrigin: '50% 21vmin' }}
            initial={{ opacity: 0, scaleY: 0 }} animate={{ opacity: 1, scaleY: 1 }}
            transition={{ delay: 0.08 + i * 0.018, duration: 0.25 }}
          />
        ))}
        <motion.div className="flex h-[12vmin] w-[12vmin] items-center justify-center border-[.35vmin] border-[#c9f36b] bg-[#2447bf]"
          initial={{ scale: 1.4, rotate: 45, opacity: 0 }}
          animate={{ scale: impact ? 9 : 1, rotate: impact ? 0 : 45, opacity: impact ? 0.12 : 1 }}
          transition={{ scale: impact ? { duration: 0.55, ease: [0.5, 0, 0.8, 0.45] } : { delay: 0.22, duration: 0.55, ease: EASE }, rotate: { duration: 0.55, ease: EASE }, opacity: { duration: 0.5 } }}>
          <div className="grid grid-cols-2 gap-[.65vmin]">
            <i className="h-[2.2vmin] w-[2.2vmin] bg-[#c9f36b]" /><i className="h-[2.2vmin] w-[2.2vmin] bg-[#efefe5]" />
            <i className="h-[2.2vmin] w-[2.2vmin] bg-[#efefe5]" /><i className="h-[2.2vmin] w-[2.2vmin] bg-[#c9f36b]" />
          </div>
        </motion.div>
        <motion.div className="absolute left-[-1.5vmin] top-[50%] h-[.3vmin] origin-left bg-[#c9f36b]"
          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.55, duration: 0.42 }} style={{ width: '14vmin' }} />
      </div>
      <motion.div className="absolute left-[17%] top-[20%] film-mono text-[1.85vmin] uppercase tracking-[.1em] text-[#2447bf]"
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28, duration: 0.35 }}>RESNET-18</motion.div>
      <div className="absolute left-[14%] bottom-[14%]">
        <motion.div className="film-mono text-[1.65vmin] text-[#52627b]"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85, duration: 0.35 }}>torch.inference_mode()</motion.div>
        <motion.div className="mt-[.8vmin] h-[.22vmin] bg-[#c9f36b]"
          initial={{ width: 0 }} animate={{ width: '26vmin' }} transition={{ delay: 1.02, duration: 0.48, ease: EASE }} />
      </div>
      <div className="absolute right-[9%] top-[18%] w-[37%]">
        <div className="mb-[3vmin] flex items-end justify-between border-b border-[#17263f]/35 pb-[1.1vmin]">
          <div className="film-display text-[4.6vmin] font-medium leading-none">PREDICTIONS</div>
          <span className="film-mono micro-label text-[#52627b]">ILLUSTRATIVE · TOP FIVE</span>
        </div>
        <div className="space-y-[2vmin]">
          {RESULTS.map((result, i) => (
            <motion.div key={result.label} className="relative"
              initial={{ opacity: 0, x: 24 }} animate={{ opacity: rows > i && !(impact && i > 0) ? 1 : 0, x: rows > i ? 0 : 24, y: impact && i > 0 ? (i % 2 === 0 ? -18 : 18) : 0 }}
              transition={{ duration: 0.35, ease: EASE }}>
              <div className="mb-[.6vmin] flex items-baseline justify-between">
                <span className="film-display text-[2.7vmin]">{result.label}</span>
                <span className="film-mono text-[1.8vmin]">{result.score}</span>
              </div>
              <div className="h-[.8vmin] w-full bg-[#17263f]/10">
                <motion.div className={`h-full ${i === 0 ? (impact ? 'bg-[#c9f36b]' : 'bg-[#2447bf]') : 'bg-[#9eacb8]'}`}
                  initial={{ width: 0 }} animate={{ width: rows > i ? result.width : 0, scaleX: impact && i === 0 ? 3.2 : 1, transformOrigin: 'left' }} transition={{ delay: 0.1, duration: 0.5, ease: EASE }} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
      <motion.div className="film-mono absolute bottom-[8%] right-[9%] text-right text-[1.45vmin] uppercase tracking-[.055em] text-[#52627b]"
        initial={{ opacity: 0 }} animate={{ opacity: rows >= 4 ? 1 : 0 }} transition={{ duration: 0.35 }}>
        CUDA WHEN AVAILABLE <span className="px-[.6vmin] text-[#c9a35b]">·</span> CPU OTHERWISE
      </motion.div>
    </motion.section>
  );
}
