import './club-logo.css'

export default function ClubLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`club-logo ${className}`}>
      <img src="/rotaract-logo.png" alt="Dokuz Eylül Rotaract Kulübü" />
    </span>
  )
}
