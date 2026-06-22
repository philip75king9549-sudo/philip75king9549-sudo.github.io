import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import RoleSelection from './RoleSelection';

interface DualLaunchIntroProps {
  onFinish: () => void;
}

export default function DualLaunchIntro({ onFinish }: DualLaunchIntroProps) {
  const [phase, setPhase] = useState<'brand' | 'single' | 'split'>('brand');

  useEffect(() => {
    const singleTimer = window.setTimeout(() => setPhase('single'), 1500);
    const splitTimer = window.setTimeout(() => setPhase('split'), 3200);
    const finishTimer = window.setTimeout(onFinish, 5000);
    return () => {
      window.clearTimeout(singleTimer);
      window.clearTimeout(splitTimer);
      window.clearTimeout(finishTimer);
    };
  }, [onFinish]);

  const phone = (key: string) => (
    <motion.div
      key={key}
      layout
      initial={{ opacity: 0, scale: 0.82 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 115, damping: 20 }}
      className="relative w-[305px] h-[620px] bg-[#fff9f5] rounded-[38px] border-[8px] border-[#173044] shadow-[0_28px_70px_rgba(0,68,64,0.16)] overflow-hidden"
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-4 rounded-b-xl bg-[#173044] z-20" />
      <div className="absolute inset-x-0 top-4 bottom-0">
        <RoleSelection embedded onSelectRole={() => undefined} />
      </div>
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-1.5 bg-slate-500/35 rounded-full z-20" />
    </motion.div>
  );

  return (
    <div className="min-h-[100dvh] w-full bg-[#fff8f3] relative overflow-hidden flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.1 }}
        animate={{
          opacity: phase === 'brand' ? 1 : 0,
          scale: phase === 'brand' ? 1 : 1.25,
          filter: phase === 'brand' ? 'blur(0px)' : 'blur(12px)',
        }}
        transition={{ duration: 0.75, ease: 'easeOut' }}
        className="absolute z-20 flex flex-col items-center gap-5"
      >
        <img
          src="/brand/ansheng-app-icon.png"
          alt="安声"
          className="w-44 h-44 rounded-[36px] object-cover shadow-[0_18px_50px_rgba(0,106,101,0.14)]"
        />
        <img
          src="/brand/ansheng-wordmark-cropped.png"
          alt="安声"
          className="w-64 h-28 object-contain"
        />
      </motion.div>

      <motion.div
        className="absolute rounded-full bg-[#8dd4cc]/22"
        initial={{ width: 20, height: 20, opacity: 0 }}
        animate={
          phase === 'brand'
            ? { width: 20, height: 20, opacity: 0 }
            : { width: '150vmax', height: '150vmax', opacity: [0, 0.7, 0] }
        }
        transition={{ duration: 1.25, ease: 'easeOut' }}
      />

      <AnimatePresence mode="popLayout">
        {phase === 'single' && (
          <motion.div
            key="single-phone"
            initial={{ opacity: 0, scale: 0.45 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 90, damping: 18 }}
          >
            {phone('center')}
          </motion.div>
        )}

        {phase === 'split' && (
          <motion.div
            key="split-phones"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full flex items-center justify-center gap-8 lg:gap-20 px-5"
          >
            <motion.div
              initial={{ x: 155, opacity: 0.3 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 90, damping: 20 }}
            >
              {phone('left')}
            </motion.div>
            <motion.div
              initial={{ x: -155, opacity: 0.3 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 90, damping: 20 }}
            >
              {phone('right')}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === 'split' ? 1 : 0 }}
        className="absolute bottom-5 text-sm font-bold text-[#47706c]"
      >
        双端守护已就绪
      </motion.p>
    </div>
  );
}
