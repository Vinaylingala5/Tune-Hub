export default function Cover({ src, size = 44 }: { src?: string | null; size?: number }) {
  return src
    ? <img className="cover-img" src={src} alt="" width={size} height={size} loading="lazy" />
    : <div className="cover-img ph" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden>♪</div>
}
