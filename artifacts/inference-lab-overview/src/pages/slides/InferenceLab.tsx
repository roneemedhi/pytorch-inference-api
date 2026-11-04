export default function InferenceLab() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-bg text-text">
      <div className="absolute inset-0 opacity-60 diagram-grid" />
      <div className="absolute right-0 top-0 h-full w-[43vw] bg-primary" />
      <div className="absolute right-[8vw] top-[14vh] h-[70vh] w-[27vw] border border-[#F3F5EF]/35" />
      <div className="absolute right-[11vw] top-[18vh] h-[62vh] w-[21vw] bg-accent" />
      <div className="absolute right-[14vw] top-[22vh] h-[54vh] w-[15vw] bg-bg" />
      <div className="absolute right-[17vw] top-[27vh] h-[44vh] w-[9vw] bg-primary" />
      <div className="absolute right-[20vw] top-[32vh] h-[34vh] w-[3vw] bg-accent" />
      <div className="absolute left-[7vw] top-[17vh] w-[56vw]">
        <h1 className="font-display text-[8vw] leading-[.91] font-semibold tracking-[-.075em] text-text"><span className="block">Inference</span><span className="block">Lab</span></h1>
        <p className="mt-[5vh] max-w-[43vw] text-[2.25vw] leading-[1.28] text-muted">A real-time image inference API and interactive public demo.</p>
      </div>
      <div className="absolute bottom-[8vh] left-[7vw] flex items-center gap-[1vw]">
        <span className="h-[1.1vw] w-[1.1vw] rounded-full bg-primary" />
        <span className="h-[1.1vw] w-[1.1vw] rounded-full bg-accent" />
      </div>
      <div className="absolute bottom-[8vh] right-[7vw] h-[.45vw] w-[11vw] bg-bg" />
    </div>
  );
}
