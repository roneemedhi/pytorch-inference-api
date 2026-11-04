export default function EfficientTensor() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-bg text-text">
      <div className="absolute left-0 top-0 h-[26vh] w-full bg-accent" />
      <h2 className="absolute left-[7vw] top-[8vh] max-w-[62vw] font-display text-[4.2vw] leading-[1.02] font-semibold tracking-[-.06em]">Efficient tensor inference</h2>
      <div className="absolute left-[7vw] top-[31vh] w-[48vw]">
        <div className="grid grid-cols-2 gap-x-[4vw] gap-y-[7vh]">
          <p className="text-[2vw] leading-[1.25]">Pretrained torchvision transforms prepare each image</p>
          <p className="text-[2vw] leading-[1.25]">torch.stack combines queued images into one batch tensor</p>
          <p className="text-[2vw] leading-[1.25]">torch.inference_mode() runs without autograd tracking</p>
          <p className="text-[2vw] leading-[1.25]">Device selection uses CUDA when available and CPU otherwise</p>
        </div>
      </div>
      <div className="absolute right-[7vw] top-[26vh] h-[62vh] w-[35vw] bg-primary p-[2.2vw]">
        <div className="flex h-full flex-col justify-between border border-bg/45 p-[2vw]">
          <div className="grid grid-cols-5 gap-[.75vw]">
            <span className="h-[5.6vh] bg-accent" /><span className="h-[5.6vh] bg-bg" /><span className="h-[5.6vh] bg-[#7790E5]" /><span className="h-[5.6vh] bg-accent" /><span className="h-[5.6vh] bg-bg" />
            <span className="h-[5.6vh] bg-bg" /><span className="h-[5.6vh] bg-accent" /><span className="h-[5.6vh] bg-bg" /><span className="h-[5.6vh] bg-[#7790E5]" /><span className="h-[5.6vh] bg-accent" />
            <span className="h-[5.6vh] bg-[#7790E5]" /><span className="h-[5.6vh] bg-bg" /><span className="h-[5.6vh] bg-accent" /><span className="h-[5.6vh] bg-bg" /><span className="h-[5.6vh] bg-bg" />
          </div>
          <div className="flex items-center justify-between">
            <span className="h-[.45vw] w-[7vw] bg-accent" />
            <span className="h-[.45vw] w-[4vw] bg-bg" />
            <span className="h-[.45vw] w-[7vw] bg-accent" />
          </div>
          <div className="flex h-[12vh] items-end gap-[.8vw]">
            <span className="h-[5vh] w-[4vw] bg-bg" /><span className="h-[8vh] w-[4vw] bg-accent" /><span className="h-[11vh] w-[4vw] bg-bg" /><span className="h-[7vh] w-[4vw] bg-accent" /><span className="h-[9vh] w-[4vw] bg-bg" />
          </div>
        </div>
      </div>
    </div>
  );
}
