export default function Operations() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-bg text-text">
      <h2 className="absolute left-[7vw] top-[7vh] max-w-[70vw] font-display text-[4.2vw] leading-[1.02] font-semibold tracking-[-.06em]">Operations beyond model accuracy</h2>
      <div className="absolute left-[7vw] top-[26vh] w-[42vw] space-y-[4.2vh]">
        <p className="text-[2vw] leading-[1.2]">/health/live and /health/ready distinguish liveness from readiness</p>
        <p className="text-[2vw] leading-[1.2]">/metrics provides a dashboard; /metrics/data serves JSON</p>
        <p className="text-[2vw] leading-[1.2]">Track uptime, latency percentiles, errors, queue, batches, and memory</p>
        <p className="text-[2vw] leading-[1.2]">Current metrics are process-local, not aggregated across instances</p>
      </div>
      <div className="absolute right-[7vw] top-[23vh] h-[68vh] w-[39vw] bg-primary p-[1.6vw]">
        <div className="grid h-full grid-cols-2 grid-rows-[.8fr_1.2fr] gap-[1vw]">
          <div className="border border-bg/40 bg-[#2447BF] p-[1.5vw]">
            <div className="h-[.55vw] w-[52%] bg-accent" />
            <div className="mt-[3vh] flex items-end gap-[.6vw]"><span className="h-[4vh] w-[2vw] bg-bg" /><span className="h-[7vh] w-[2vw] bg-accent" /><span className="h-[5vh] w-[2vw] bg-bg" /><span className="h-[9vh] w-[2vw] bg-accent" /><span className="h-[6vh] w-[2vw] bg-bg" /></div>
          </div>
          <div className="border border-bg/40 bg-[#2447BF] p-[1.5vw]">
            <div className="h-[.55vw] w-[68%] bg-bg" />
            <svg className="mt-[2vh] h-[14vh] w-full" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 76 C35 68 42 35 78 48 S126 73 154 40 S205 22 226 45 S267 62 300 12" fill="none" stroke="#C6D64A" strokeWidth="5" />
              <path d="M0 90 C39 90 51 74 86 80 S135 55 165 66 S208 79 242 56 S275 56 300 42" fill="none" stroke="#F3F5EF" strokeWidth="3" opacity=".8" />
            </svg>
          </div>
          <div className="col-span-2 border border-bg/40 bg-[#2447BF] p-[1.5vw]">
            <div className="flex h-full items-end gap-[1.1vw]">
              <span className="h-[30%] w-[3vw] bg-bg" /><span className="h-[52%] w-[3vw] bg-accent" /><span className="h-[41%] w-[3vw] bg-bg" /><span className="h-[76%] w-[3vw] bg-accent" /><span className="h-[62%] w-[3vw] bg-bg" /><span className="h-[90%] w-[3vw] bg-accent" /><span className="h-[54%] w-[3vw] bg-bg" /><span className="h-[71%] w-[3vw] bg-accent" /><span className="h-[44%] w-[3vw] bg-bg" /><span className="h-[63%] w-[3vw] bg-accent" />
            </div>
          </div>
        </div>
      </div>
      <div className="absolute bottom-[7vh] left-[7vw] h-[.5vw] w-[13vw] bg-accent" />
    </div>
  );
}
