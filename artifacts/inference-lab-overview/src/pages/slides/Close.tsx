export default function Close() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-primary text-bg">
      <div className="absolute inset-0 opacity-45 soft-grid" />
      <div className="absolute right-0 top-0 h-full w-[34vw] bg-accent" />
      <div className="absolute right-[5vw] top-[11vh] h-[78vh] w-[24vw] border border-text/35" />
      <div className="absolute right-[9vw] top-[17vh] flex h-[66vh] w-[16vw] flex-col justify-between">
        <div className="h-[19vh] border-[.55vw] border-primary" />
        <div className="flex h-[19vh] items-end gap-[.8vw]"><span className="h-[8vh] w-[4vw] bg-primary" /><span className="h-[17vh] w-[4vw] bg-bg" /><span className="h-[12vh] w-[4vw] bg-primary" /></div>
        <div className="h-[19vh] bg-primary" />
      </div>
      <h2 className="absolute left-[7vw] top-[8vh] max-w-[58vw] font-display text-[5.4vw] leading-[.99] font-semibold tracking-[-.065em]"><span className="block">Demo now.</span><span className="block">Protected service next.</span></h2>
      <div className="absolute left-[7vw] top-[43vh] w-[56vw] space-y-[3.2vh]">
        <p className="text-[2vw] leading-[1.2]">The current release runs in public demo mode without production credentials</p>
        <p className="text-[2vw] leading-[1.2]">Real image requests use the demo key; scenario fixtures never run inference</p>
        <p className="text-[2vw] leading-[1.2]">Protected production requires Redis and configured API keys</p>
        <p className="text-[2vw] leading-[1.2]">Next hardening step: share request limits and metrics across autoscaled instances</p>
      </div>
    </div>
  );
}
