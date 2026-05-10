import { HUMAN_POSE_PATHS, POSE_THEME } from '../config/poseFigures'
import './PoseFigure.css'

type Props = {
  headcount: number
  variant: number
  className?: string
}

/** 라인 아트 실루엣 포즈 (SVG) */
export function PoseFigure({ headcount, variant, className }: Props) {
  const theme = POSE_THEME[headcount] ?? POSE_THEME[1]
  const d = HUMAN_POSE_PATHS[variant % HUMAN_POSE_PATHS.length]

  return (
    <svg
      className={['pose-figure', className].filter(Boolean).join(' ')}
      viewBox="0 0 100 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      style={{ filter: `drop-shadow(0 0 14px ${theme.glow})` }}
    >
      <title>포즈 실루엣</title>
      <path
        d={d}
        stroke={theme.stroke}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
