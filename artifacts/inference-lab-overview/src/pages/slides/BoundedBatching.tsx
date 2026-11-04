export default function BoundedBatching() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-primary text-bg">
      <div className="absolute inset-0 opacity-50 soft-grid" />
      <div className="absolute left-[7vw] top-[7vh]">
        <h2 className="font-display text-[4vw] leading-[1.02] font-semibold tracking-[-.055em]">A bounded path to batched inference</h2>
      </div>
      <div className="absolute left-[7vw] right-[7vw] top-[25vh] flex h-[38vh] items-center">
        <div className="flex h-[19vh] w-[16vw] flex-col items-center justify-center border border-bg/55 bg-[#2447BF]">
          <div className="mb-[1.5vh] flex gap-[.7vw]"><span className="h-[3.2vh] w-[3.2vh] border-[.35vw] border-accent" /><span className="h-[3.2vh] w-[3.2vh] rounded-full bg-bg" /></div>
          <span className="text-center font-display text-[1.65vw] leading-tight">image upload</span>
        </div>
        <div className="h-[.35vw] flex-1 bg-accent" />
        <div className="flex h-[19vh] w-[16vw] flex-col items-center justify-center border border-bg/55 bg-[#2447BF]">
          <div className="mb-[1.5vh] grid grid-cols-2 gap-[.35vw]"><span className="h-[1.7vw] w-[1.7vw] bg-accent" /><span className="h-[1.7vw] w-[1.7vw] bg-bg" /><span className="h-[1.7vw] w-[1.7vw] bg-bg" /><span className="h-[1.7vw] w-[1.7vw] bg-accent" /></div>
          <span className="text-center font-display text-[1.65vw] leading-tight">API validation</span>
        </div>
        <div className="h-[.35vw] flex-1 bg-accent" />
        <div className="flex h-[19vh] w-[16vw] flex-col items-center justify-center border border-bg/55 bg-[#2447BF]">
          <div className="mb-[1.5vh] flex h-[3.2vh] items-end gap-[.35vw]"><span className="h-[1.7vh] w-[1.1vw] bg-bg" /><span className="h-[2.5vh] w-[1.1vw] bg-accent" /><span className="h-[3.2vh] w-[1.1vw] bg-bg" /></div>
          <span className="text-center font-display text-[1.65vw] leading-tight">queue</span>
        </div>
        <div className="h-[.35vw] flex-1 bg-accent" />
        <div className="flex h-[19vh] w-[16vw] flex-col items-center justify-center border border-bg/55 bg-[#2447BF]">
          <div className="mb-[1.5vh] grid grid-cols-3 gap-[.3vw]"><span className="h-[1.1vw] w-[1.1vw] bg-accent" /><span className="h-[1.1vw] w-[1.1vw] bg-bg" /><span className="h-[1.1vw] w-[1.1vw] bg-accent" /><span className="h-[1.1vw] w-[1.1vw] bg-bg" /><span className="h-[1.1vw] w-[1.1vw] bg-accent" /><span className="h-[1.1vw] w-[1.1vw] bg-bg" /></div>
          <span className="text-center font-display text-[1.65vw] leading-tight">ResNet-18</span>
        </div>
        <div className="h-[.35vw] flex-1 bg-accent" />
        <div className="flex h-[19vh] w-[16vw] flex-col items-center justify-center border border-bg/55 bg-accent text-text">
          <div className="mb-[1.5vh] flex items-end gap-[.4vw]"><span className="h-[2.2vh] w-[1.3vw] bg-primary" /><span className="h-[4vh] w-[1.3vw] bg-primary" /><span className="h-[3vh] w-[1.3vw] bg-primary" /></div>
          <span className="text-center font-display text-[1.65vw] leading-tight">predictions</span>
        </div>
      </div>
      <div className="absolute right-[7vw] top-[16vh] flex items-center gap-[1vw]">
        <span className="font-display text-[1.65vw]">Redis</span>
        <span className="h-[.2vw] w-[5vw] bg-accent" />
        <span className="font-display text-[1.65vw]">protected production access</span>
      </div>
      <div className="absolute bottom-[7vh] left-[7vw] right-[7vw] grid grid-cols-4 gap-[2vw]">
        <p className="text-[2vw] leading-[1.15]">FastAPI validates image format, size, and dimensions</p>
        <p className="text-[2vw] leading-[1.15]">An asynchronous queue caps pending work at 128 jobs</p>
        <p className="text-[2vw] leading-[1.15]">One worker batches up to 8 images, waiting up to 12 ms</p>
        <p className="text-[2vw] leading-[1.15]">Queue overflow returns HTTP 429</p>
      </div>
    </div>
  );
}
