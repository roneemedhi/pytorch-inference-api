export default function ResponseErrors() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-primary text-bg">
      <div className="absolute inset-0 opacity-45 soft-grid" />
      <h2 className="absolute left-[7vw] top-[8vh] max-w-[68vw] font-display text-[4.2vw] leading-[1.02] font-semibold tracking-[-.06em]">Response and error behavior</h2>
      <div className="absolute left-[7vw] top-[25vh] w-[39vw]">
        <p className="font-display text-[2.5vw] font-semibold text-accent">200 · Prediction</p>
        <div className="mt-[4vh] border-t border-bg/40 pt-[3vh]">
          <p className="text-[2vw] leading-[1.25]">Model and device</p>
          <p className="mt-[2vh] text-[2vw] leading-[1.25]">Top-five labels, scores, and processing time</p>
        </div>
        <div className="mt-[6vh] border-t border-bg/40 pt-[3vh]">
          <p className="font-display text-[2.3vw] font-semibold">Every request</p>
          <p className="mt-[2vh] text-[2vw] leading-[1.25]">Receives an X-Request-ID; rate-limit headers accompany authenticated responses.</p>
        </div>
      </div>
      <div className="absolute right-[7vw] top-[25vh] h-[63vh] w-[39vw] bg-accent p-[2.4vw] text-text">
        <p className="font-display text-[2.5vw] font-semibold">Failures stay explicit</p>
        <div className="mt-[4vh] space-y-[3.4vh]">
          <p className="text-[2vw] leading-[1.18]"><span className="font-display font-semibold">400 / 415</span> — malformed data or unsupported image</p>
          <p className="text-[2vw] leading-[1.18]"><span className="font-display font-semibold">401 / 429</span> — key or rate / queue limit</p>
          <p className="text-[2vw] leading-[1.18]"><span className="font-display font-semibold">503 / 504</span> — unavailable service or timeout</p>
          <p className="text-[2vw] leading-[1.18]"><span className="font-display font-semibold">413 / 500</span> — input limit or inference failure</p>
        </div>
      </div>
    </div>
  );
}
