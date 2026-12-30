import {
  Add, ArrowDown2, ArrowLeft, ArrowRight, Buildings, Calendar, Call, Clock, CloseCircle, Danger, Edit2, ExportSquare,
  Eye, EyeSlash, Gallery, Global, HamburgerMenu, Home2, Location, LogoutCurve, Notification, People, Profile2User, SearchNormal1,
  Setting2, ShieldTick, Sms, TickCircle, Trash, UserAdd, UserSquare, VolumeHigh,
} from "iconsax-reactjs";

/** Même jeu d'icônes que le site public : Iconsax. */
const ICONS = {
  add: Add, arrow: ArrowRight, back: ArrowLeft, bell: Notification, building: Buildings, calendar: Calendar, chevron: ArrowDown2,
  clock: Clock, close: CloseCircle, danger: Danger, edit: Edit2, external: ExportSquare, globe: Global, hide: EyeSlash, home: Home2, image: Gallery,
  logout: LogoutCurve, mail: Sms, menu: HamburgerMenu, announce: VolumeHigh, pastors: Profile2User, people: People, phone: Call,
  pin: Location, search: SearchNormal1, settings: Setting2, shield: ShieldTick, show: Eye, tick: TickCircle, trash: Trash,
  user: UserSquare, userAdd: UserAdd,
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, variant = "Linear", className = "" }: { name: IconName; size?: number; variant?: "Linear" | "Bold"; className?: string }) {
  const Glyph = ICONS[name];
  return <Glyph size={size} variant={variant} color="currentColor" aria-hidden="true" className={`flex-none ${className}`} />;
}
