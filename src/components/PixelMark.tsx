import './pixel-mark.css'

export default function PixelMark({ className = '' }: { className?: string }) {
  return (
    <svg className={`pixel-mark ${className}`} viewBox="0 0 64 64" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#102929" d="M12 2h40v4h8v8h2v28h-4v6h-6v6h-8v4h-8v4h-8v-4h-8v-4h-8v-6H6v-6H2V14h2V6h8z" />
      <path fill="#b9824c" d="M12 4h40v4h6v8h2v24h-4v6h-6v6h-8v4h-8v4h-4v-4h-8v-4h-8v-6H8v-6H4V16h2V8h6z" />
      <path fill="#f2d28a" d="M12 4h40v4H14v4H8v24H4V16h2V8h6z" />
      <path fill="#28625b" d="M14 10h36v4h6v24h-4v6h-6v4h-8v4h-8v-4h-8v-4h-6v-6h-4V16h2z" />
      <path fill="#39786a" d="M16 12h32v4H18v18h-4V16h2z" />
      <path fill="#f2d28a" d="M16 19h6v8h5v-8h6v22h-6V31h-5v10h-6zM36 19h12v3h3v10h-3v3h-6v6h-6z" />
      <path fill="#28625b" d="M42 24h4v6h-4z" />
      <g className="crest-glint" fill="#fff1b5">
        <path d="M8 10h2v4h4v2h-4v4H8v-4H4v-2h4z" />
        <path className="crest-spark" d="M53 27h2v3h3v2h-3v3h-2v-3h-3v-2h3z" />
      </g>
    </svg>
  )
}
