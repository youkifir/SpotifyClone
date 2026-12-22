import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

const Solid = ({ size = 16, children, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...rest}>{children}</svg>
)
const Line = ({ size = 16, children, ...rest }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{children}</svg>
)

export const PlayIcon = (p: IconProps) => <Solid {...p}><path d="M7 4.2a1 1 0 0 1 1.5-.87l12.2 7.8a1 1 0 0 1 0 1.74L8.5 20.67A1 1 0 0 1 7 19.8z" /></Solid>
export const PauseIcon = (p: IconProps) => <Solid {...p}><rect x="5" y="3.5" width="5" height="17" rx="1.2" /><rect x="14" y="3.5" width="5" height="17" rx="1.2" /></Solid>
export const NextIcon = (p: IconProps) => <Solid {...p}><path d="M4 4.7a1 1 0 0 1 1.5-.86L17 10.9V4.5a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-6.4L5.5 20.16A1 1 0 0 1 4 19.3z" /></Solid>
export const PrevIcon = (p: IconProps) => <Solid {...p}><path d="M20 4.7a1 1 0 0 0-1.5-.86L7 10.9V4.5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-6.4l11.5 7.06A1 1 0 0 0 20 19.3z" /></Solid>
export const HomeIcon = (p: IconProps) => <Solid {...p}><path d="M12.9 2.6a1.5 1.5 0 0 0-1.8 0l-7.5 5.7A1.5 1.5 0 0 0 3 9.5V20a1.5 1.5 0 0 0 1.5 1.5H9a1 1 0 0 0 1-1V15h4v5.5a1 1 0 0 0 1 1h4.5A1.5 1.5 0 0 0 21 20V9.5a1.5 1.5 0 0 0-.6-1.2z" /></Solid>
export const HeartIcon = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
  <Line {...p} fill={filled ? 'currentColor' : 'none'}><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" /></Line>
)
export const ShuffleIcon = (p: IconProps) => <Line {...p}><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></Line>
export const RepeatIcon = (p: IconProps) => <Line {...p}><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" /></Line>
export const PlusCircleIcon = (p: IconProps) => <Line {...p}><circle cx="12" cy="12" r="10" /><path d="M12 7.5v9M7.5 12h9" /></Line>
export const PlusIcon = (p: IconProps) => <Line {...p}><path d="M12 5v14M5 12h14" /></Line>
export const MicIcon = (p: IconProps) => <Line {...p}><rect x="9" y="2.5" width="6" height="11.5" rx="3" /><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3" /></Line>
export const QueueIcon = (p: IconProps) => <Line {...p}><rect x="3" y="4" width="18" height="6" rx="1.5" /><path d="M3 15h18M3 20h18" /></Line>
export const NowPlayingIcon = (p: IconProps) => <Line {...p}><rect x="3" y="3" width="18" height="18" rx="2.5" /><path d="M10 8.5v7l6-3.5z" fill="currentColor" stroke="none" /></Line>
export const DeviceIcon = (p: IconProps) => <Line {...p}><rect x="2" y="4" width="13" height="10" rx="1.5" /><path d="M5 19h8" /><rect x="17" y="6" width="5" height="13" rx="1.2" /></Line>
export const FullscreenIcon = (p: IconProps) => <Line {...p}><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></Line>
export const MiniPlayerIcon = (p: IconProps) => <Line {...p}><path d="M21 10V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4" /><rect x="12" y="13" width="10" height="7" rx="1.2" fill="currentColor" /></Line>
export const LibraryIcon = (p: IconProps) => <Line {...p} strokeWidth={2.2}><path d="M4 3.5v17M9.5 3.5v17M15 3.8 20.5 7v13.5H15z" /></Line>
export const SearchIcon = (p: IconProps) => <Line {...p}><circle cx="10.8" cy="10.8" r="7.3" /><path d="m21 21-5-5" /></Line>
export const ClockIcon = (p: IconProps) => <Line {...p}><circle cx="12" cy="12" r="9.5" /><path d="M12 6.5V12l3.5 2" /></Line>
export const CloseIcon = (p: IconProps) => <Line {...p}><path d="M5 5l14 14M19 5 5 19" /></Line>
export const ChevronLeftIcon = (p: IconProps) => <Line {...p}><path d="m15 5-7 7 7 7" /></Line>
export const ChevronRightIcon = (p: IconProps) => <Line {...p}><path d="m9 5 7 7-7 7" /></Line>
export const VolumeIcon = ({ level, ...p }: IconProps & { level: number }) => (
  <Line {...p}>
    <path d="M11 5 6 9H2.5v6H6l5 4z" />
    {level === 0 ? <path d="m16 9.5 5 5M21 9.5l-5 5" /> : <path d="M15.5 8.8a4.5 4.5 0 0 1 0 6.4" />}
    {level >= 0.5 && <path d="M18.5 5.8a8.8 8.8 0 0 1 0 12.4" />}
  </Line>
)
