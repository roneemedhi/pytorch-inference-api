export default function AccessTiers() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-bg text-text">
      <div className="absolute right-0 top-0 h-full w-[8vw] bg-primary" />
      <h2 className="absolute left-[7vw] top-[7vh] max-w-[78vw] font-display text-[4vw] leading-[1.02] font-semibold tracking-[-.055em]">Access tiers, with a clear demo boundary</h2>
      <div className="absolute left-[7vw] right-[12vw] top-[27vh] grid grid-cols-[1fr_1.25fr] gap-[5vw]">
        <div className="relative border-t-[.55vw] border-primary pt-[3vh]">
          <p className="font-display text-[2vw] font-semibold">Starter</p>
          <p className="mt-[2vh] font-display text-[5.3vw] leading-none font-semibold tracking-[-.07em] text-primary">60</p>
          <p className="mt-[1.8vh] text-[2vw] leading-tight">Starter: 60 requests per minute by default</p>
        </div>
        <div className="relative border-t-[.55vw] border-accent pt-[3vh]">
          <p className="font-display text-[2vw] font-semibold">Pro / Enterprise</p>
          <p className="mt-[2vh] font-display text-[5.3vw] leading-none font-semibold tracking-[-.07em]">600 <span className="text-primary">/</span> 6,000</p>
          <p className="mt-[1.8vh] text-[2vw] leading-tight">Pro: 600 per minute; Enterprise: 6,000 per minute</p>
        </div>
      </div>
      <div className="absolute bottom-[8vh] left-[7vw] right-[12vw] grid grid-cols-2 gap-[5vw]">
        <p className="border-t border-text/25 pt-[2.5vh] text-[2vw] leading-[1.2]">Protected production uses Redis-backed sliding-window limits</p>
        <p className="border-t border-text/25 pt-[2.5vh] text-[2vw] leading-[1.2]">Current public demo uses demo-starter-key and a process-local limit</p>
      </div>
    </div>
  );
}
