export default function RunOnReplit() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-bg text-text">
      <div className="absolute left-0 top-0 h-full w-[24vw] bg-primary" />
      <div className="absolute left-[7vw] top-[12vh] h-[76vh] w-[10vw] border border-bg/45" />
      <div className="absolute left-[10vw] top-[17vh] flex h-[66vh] w-[4vw] flex-col justify-between">
        <div className="h-[14vh] bg-accent" />
        <div className="h-[14vh] bg-bg" />
        <div className="h-[14vh] bg-accent" />
      </div>
      <h2 className="absolute left-[30vw] top-[8vh] max-w-[62vw] font-display text-[4.3vw] leading-[1.02] font-semibold tracking-[-.06em]">Run it in the Replit Python environment</h2>
      <div className="absolute left-[30vw] top-[26vh] w-[60vw]">
        <p className="font-display text-[1.7vw] font-semibold uppercase tracking-[.1em] text-muted">Sync the locked dependencies</p>
        <div className="mt-[2vh] bg-primary px-[2vw] py-[2.2vh] font-mono text-[2vw] leading-[1.2] text-bg">UV_PROJECT_ENVIRONMENT=.pythonlibs uv sync --locked --inexact</div>
        <p className="mt-[5vh] font-display text-[1.7vw] font-semibold uppercase tracking-[.1em] text-muted">Start the API</p>
        <div className="mt-[2vh] bg-primary px-[2vw] py-[2.2vh] font-mono text-[1.8vw] leading-[1.25] text-bg">uvicorn inference_api.main:app --app-dir artifacts/api-server --host 0.0.0.0 --port 8000</div>
        <div className="mt-[6vh] grid grid-cols-2 gap-[3vw]">
          <p className="text-[2vw] leading-[1.25]">Replit workflow binds to managed PORT.</p>
          <p className="text-[2vw] leading-[1.25]">First start fetches ResNet-18 weights; allow outbound access, disk, and memory.</p>
        </div>
      </div>
    </div>
  );
}
