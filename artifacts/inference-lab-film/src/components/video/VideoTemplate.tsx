import {
  VideoCanvas,
  type VideoAspectRatio,
  VideoPausedContext,
  useVideoPlayer,
} from '@/lib/video';
import { AnimatePresence } from 'framer-motion';
import { motion } from 'framer-motion';
import { useEffect, useRef, type ComponentType } from 'react';
import { Scene01 } from './Scene01';
import { Scene02 } from './Scene02';
import { Scene03 } from './Scene03';
import { Scene04 } from './Scene04';
import { Scene05 } from './Scene05';

export const SCENE_DURATIONS = {
  input: 5000,
  request: 5000,
  batch: 5000,
  prediction: 5000,
  resolve: 5000,
};

const VIDEO_ASPECT_RATIO: VideoAspectRatio = '16:9';

const SCENE_COMPONENTS: Record<string, ComponentType> = {
  input: Scene01,
  request: Scene02,
  batch: Scene03,
  prediction: Scene04,
  resolve: Scene05,
};

const SCENE_START_SEC: Record<string, number> = (() => {
  const offsets: Record<string, number> = {};
  let elapsed = 0;
  for (const [key, duration] of Object.entries(SCENE_DURATIONS)) {
    offsets[key] = elapsed / 1000;
    elapsed += duration;
  }
  return offsets;
})();

const CARRIER_POSITIONS = [
  { x: '86vw', y: '82vh' },
  { x: '82vw', y: '78vh' },
  { x: '86vw', y: '80vh' },
  { x: '88vw', y: '83vh' },
  { x: '80vw', y: '60vh' },
];

export default function VideoTemplate({
  durations = SCENE_DURATIONS,
  loop = true,
  paused = false,
  muted = false,
  onSceneChange,
}: {
  durations?: Record<string, number>;
  loop?: boolean;
  paused?: boolean;
  muted?: boolean;
  onSceneChange?: (sceneKey: string) => void;
} = {}) {
  const { currentSceneKey } = useVideoPlayer({ durations, loop, paused });
  const baseSceneKey = currentSceneKey.replace(/_r[12]$/, '');
  const SceneComponent = SCENE_COMPONENTS[baseSceneKey];
  const sceneIndex = Math.max(0, Object.keys(SCENE_DURATIONS).indexOf(baseSceneKey));
  const carrierPosition = CARRIER_POSITIONS[sceneIndex];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastSceneKeyRef = useRef<string | null>(null);

  useEffect(() => {
    onSceneChange?.(currentSceneKey);
  }, [currentSceneKey, onSceneChange]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.45;
    if (paused) {
      audio.pause();
      return;
    }
    if (lastSceneKeyRef.current !== currentSceneKey) {
      lastSceneKeyRef.current = currentSceneKey;
      const targetTime = SCENE_START_SEC[baseSceneKey] ?? 0;
      if (Math.abs(audio.currentTime - targetTime) > 0.18) audio.currentTime = targetTime;
    }
    audio.play().catch(() => {});
  }, [currentSceneKey, baseSceneKey, muted, paused]);

  return (
    <VideoCanvas
      aspectRatio={VIDEO_ASPECT_RATIO}
      className="film-root"
      style={{ backgroundColor: 'var(--color-bg-dark)' }}
    >
      <VideoPausedContext.Provider value={paused}>
        <AnimatePresence mode="sync">
          {SceneComponent && <SceneComponent key={currentSceneKey} />}
        </AnimatePresence>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-40 h-[1.35vmin] w-[1.35vmin] bg-[#c9f36b]"
          initial={{ opacity: 0, scale: 0.35 }}
          animate={{ ...carrierPosition, opacity: 1, scale: 1 }}
          transition={{ x: { duration: 0.34, ease: [0.22, 1, 0.36, 1] }, y: { duration: 0.34, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.2 }, scale: { duration: 0.26 } }}
        />
        <audio
          ref={audioRef}
          src={`${import.meta.env.BASE_URL}audio/bg_music.mp3`}
          preload="auto"
          autoPlay
          muted={muted}
        />
      </VideoPausedContext.Provider>
    </VideoCanvas>
  );
}
