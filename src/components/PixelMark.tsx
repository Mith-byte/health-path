export default function PixelMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#173c3b" d="M0 0h32v32H0z" />
      <path fill="#28625b" d="M3 3h26v26H3z" />
      <path fill="#527e72" d="M3 3h26v2H5v24H3z" />
      <path fill="#f2d28a" d="M5 8h4v6h3V8h4v16h-4v-6H9v6H5zM19 8h8v2h2v8h-2v2h-4v4h-4z" />
      <path fill="#28625b" d="M23 12h3v4h-3z" />
    </svg>
  )
}
