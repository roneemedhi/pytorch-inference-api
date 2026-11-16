export default function ProductionReadiness() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-primary text-bg">
      <div className="absolute right-0 top-0 h-full w-[27vw] bg-accent" />
      <div className="absolute right-[5vw] top-[12vh] h-[76vh] w-[17vw] border border-text/35" />
      <div className="absolute right-[8vw] top-[18vh] flex h-[64vh] w-[11vw] flex-col justify-between">
        <div className="h-[17vh] border-[.55vw] border-primary" />
        <div className="h-[17vh] bg-primary" />
        <div className="h-[17vh] border-[.55vw] border-primary" />
      </div>
      <h2 className="absolute left-[7vw] top-[8vh] max-w-[62vw] font-display text-[4.3vw] leading-[1.02] font-semibold tracking-[-.06em]">Production readiness requires hardening</h2>
      <div className="absolute left-[7vw] top-[27vh] w-[57vw] space-y-[5vh]">
        <div className="grid grid-cols-[12vw_1fr] gap-[2vw] border-b border-bg/35 pb-[3vh]">
          <p className="font-display text-[2.2vw] font-semibold text-accent">Protect</p>
          <p className="text-[2vw] leading-[1.25]">Disable demo mode. Configure long random API keys and private Redis.</p>
        </div>
        <div className="grid grid-cols-[12vw_1fr] gap-[2vw] border-b border-bg/35 pb-[3vh]">
          <p className="font-display text-[2.2vw] font-semibold text-accent">Fail closed</p>
          <p className="text-[2vw] leading-[1.25]">Without Redis or keys, protected inference stays unavailable; readiness reports not ready.</p>
        </div>
        <div className="grid grid-cols-[12vw_1fr] gap-[2vw] border-b border-bg/35 pb-[3vh]">
          <p className="font-display text-[2.2vw] font-semibold text-accent">Observe</p>
          <p className="text-[2vw] leading-[1.25]">Metrics are process-local; export to centralized monitoring for multi-instance deployments.</p>
        </div>
      </div>
    </div>
  );
}
