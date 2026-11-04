export default function Playground() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-bg text-text">
      <div className="absolute left-0 top-0 h-full w-[41vw] bg-accent" />
      <h2 className="absolute left-[7vw] top-[9vh] w-[53vw] font-display text-[4.05vw] leading-[1.02] font-semibold tracking-[-.055em]">A playground with live and simulated paths</h2>
      <div className="absolute left-[7vw] top-[31vh] w-[48vw] space-y-[4.1vh]">
        <p className="text-[2vw] leading-[1.2]">Upload or generate an image and see real model predictions</p>
        <p className="text-[2vw] leading-[1.2]">Send 2–8 concurrent requests and compare live counters</p>
        <p className="text-[2vw] leading-[1.2]">Explore 7 scripted API scenarios without calling the model</p>
        <p className="text-[2vw] leading-[1.2]">Seeded metric history is labeled separately from live telemetry</p>
      </div>
      <div className="absolute right-[7vw] top-[25vh] h-[64vh] w-[36vw] border-[.65vw] border-text bg-primary p-[1.6vw]">
        <div className="grid h-full grid-cols-[1fr_.7fr] gap-[1.2vw]">
          <div className="relative bg-bg">
            <div className="absolute left-[12%] top-[11%] h-[42%] w-[76%] border-[.4vw] border-primary" />
            <div className="absolute left-[22%] top-[22%] h-[20%] w-[22%] bg-accent" />
            <div className="absolute right-[17%] top-[28%] h-[16%] w-[18%] rounded-full bg-primary" />
            <div className="absolute bottom-[14%] left-[15%] h-[.5vw] w-[67%] bg-accent" />
            <div className="absolute bottom-[7%] left-[15%] h-[.5vw] w-[42%] bg-text/20" />
          </div>
          <div className="flex flex-col justify-between">
            <div className="h-[24%] border border-bg/50 bg-[#2447BF] p-[1vw]">
              <div className="h-[.45vw] w-[70%] bg-accent" />
              <div className="mt-[1.2vh] h-[.45vw] w-[88%] bg-bg/75" />
              <div className="mt-[1.2vh] h-[.45vw] w-[58%] bg-bg/75" />
            </div>
            <div className="h-[24%] border border-bg/50 bg-[#2447BF] p-[1vw]">
              <div className="flex h-full items-end gap-[.45vw]"><span className="h-[45%] w-[18%] bg-bg" /><span className="h-[72%] w-[18%] bg-accent" /><span className="h-[56%] w-[18%] bg-bg" /><span className="h-[90%] w-[18%] bg-accent" /></div>
            </div>
            <div className="h-[24%] border border-bg/50 bg-[#2447BF] p-[1vw]">
              <div className="mt-[.8vh] h-[.45vw] w-[90%] bg-bg/75" />
              <div className="mt-[1.2vh] h-[.45vw] w-[72%] bg-accent" />
              <div className="mt-[1.2vh] h-[.45vw] w-[81%] bg-bg/75" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
