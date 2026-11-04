export default function PayloadToPrediction() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-bg text-text">
      <div className="absolute inset-y-0 right-0 w-[42vw] bg-primary" />
      <div className="absolute right-[5vw] top-[12vh] h-[76vh] w-[34vw] border border-[#F3F5EF]/35" />
      <div className="absolute right-[9vw] top-[18vh] flex h-[64vh] w-[26vw] flex-col justify-between">
        <div className="flex h-[13vh] items-center justify-center gap-[1vw] bg-bg">
          <span className="h-[5vh] w-[5vh] border-[.55vw] border-primary" />
          <span className="h-[5vh] w-[5vh] rounded-full bg-accent" />
          <span className="h-[5vh] w-[5vh] bg-primary" />
        </div>
        <div className="relative h-[13vh] overflow-hidden bg-[#2447BF]">
          <div className="absolute left-[2vw] top-[2vh] h-[9vh] w-[9vh] rotate-45 border-[.45vw] border-accent" />
          <div className="absolute left-[10vw] top-[3vh] h-[7vh] w-[7vh] rotate-45 bg-bg" />
          <div className="absolute right-[2vw] top-[2vh] h-[9vh] w-[9vh] rotate-45 border-[.45vw] border-accent" />
        </div>
        <div className="flex h-[13vh] items-center justify-center gap-[1vw] bg-accent">
          <span className="h-[6vh] w-[6vh] rounded-full border-[.5vw] border-text" />
          <span className="h-[6vh] w-[6vh] bg-primary" />
          <span className="h-[6vh] w-[6vh] rounded-full bg-text" />
        </div>
      </div>
      <main className="absolute left-[7vw] top-[10vh] w-[53vw]">
        <h2 className="font-display max-w-[50vw] text-[4.1vw] leading-[1.02] font-semibold tracking-[-.055em]">From image payload to prediction</h2>
        <div className="mt-[8vh] space-y-[4.2vh]">
          <p className="max-w-[49vw] text-[2vw] leading-[1.3]">POST /v1/classify accepts base64 JPEG, PNG, or WebP images</p>
          <p className="max-w-[49vw] text-[2vw] leading-[1.3]">X-API-Key protects live inference requests</p>
          <p className="max-w-[49vw] text-[2vw] leading-[1.3]">Default response: top-five ImageNet labels and scores</p>
          <p className="max-w-[49vw] text-[2vw] leading-[1.3]">ResNet-18 selects CUDA when available, otherwise CPU</p>
        </div>
      </main>
      <div className="absolute bottom-[8vh] left-[7vw] h-[.55vw] w-[8vw] bg-accent" />
    </div>
  );
}
