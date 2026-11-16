export default function ImageSafeguards() {
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-bg text-text">
      <div className="absolute right-0 top-0 h-full w-[34vw] bg-accent" />
      <div className="absolute right-[7vw] top-[12vh] h-[76vh] w-[22vw] border border-text/35" />
      <div className="absolute right-[10vw] top-[18vh] flex h-[64vh] w-[16vw] flex-col justify-between">
        <div className="flex h-[18vh] items-center justify-center bg-primary">
          <div className="h-[9vh] w-[9vh] border-[.7vw] border-accent" />
        </div>
        <div className="flex h-[18vh] items-center justify-center bg-bg">
          <div className="h-[9vh] w-[9vh] rounded-full border-[.7vw] border-primary" />
        </div>
        <div className="flex h-[18vh] items-center justify-center bg-primary">
          <div className="h-[9vh] w-[9vh] bg-accent" />
        </div>
      </div>
      <main className="absolute left-[7vw] top-[8vh] w-[54vw]">
        <h2 className="font-display max-w-[50vw] text-[4.2vw] leading-[1.02] font-semibold tracking-[-.06em]">Image input safeguards</h2>
        <p className="mt-[4vh] max-w-[48vw] text-[2.2vw] leading-[1.2] text-muted">Validate before an image reaches the model.</p>
        <div className="mt-[8vh] grid grid-cols-2 gap-x-[3vw] gap-y-[5vh]">
          <div>
            <p className="font-display text-[2.2vw] font-semibold">01 / Payload</p>
            <p className="mt-[1.5vh] text-[2vw] leading-[1.25]">Base64 JSON only; unexpected fields are rejected.</p>
          </div>
          <div>
            <p className="font-display text-[2.2vw] font-semibold">02 / Format</p>
            <p className="mt-[1.5vh] text-[2vw] leading-[1.25]">JPEG, PNG, and WebP, verified as decodable images.</p>
          </div>
          <div>
            <p className="font-display text-[2.2vw] font-semibold">03 / Size</p>
            <p className="mt-[1.5vh] text-[2vw] leading-[1.25]">5 MiB maximum by default; configurable.</p>
          </div>
          <div>
            <p className="font-display text-[2.2vw] font-semibold">04 / Dimensions</p>
            <p className="mt-[1.5vh] text-[2vw] leading-[1.25]">20 million pixels maximum by default.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
