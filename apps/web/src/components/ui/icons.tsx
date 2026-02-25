import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Activity01Icon,
  Add01Icon,
  Alert01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUpDownIcon,
  Award01Icon,
  Calendar01Icon,
  Cancel01Icon,
  ChartDecreaseIcon,
  ChartLineData01Icon,
  CheckmarkCircle02Icon,
  CreditCardIcon,
  Dumbbell01Icon,
  HeartCheckIcon,
  InformationCircleIcon,
  Loading02Icon,
  Logout02Icon,
  Moon02Icon,
  MoreHorizontalIcon as MoreHorizontalHugeIcon,
  Notification01Icon,
  PanelLeftIcon as PanelLeftHugeIcon,
  PoliceBadgeIcon,
  Search01Icon,
  SparklesIcon,
  Sun03Icon,
  Tick02Icon,
  Ticket01Icon,
  UserCircleIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"

type IconProps = React.ComponentProps<"svg"> & {
  size?: number | string
  strokeWidth?: number
}

function withHugeIcon(icon: unknown) {
  return React.forwardRef<SVGSVGElement, IconProps>(function HugeIcon(
    { size = 16, strokeWidth = 1.8, ...props },
    ref
  ) {
    return (
      <HugeiconsIcon
        ref={ref}
        icon={icon as never}
        size={size}
        strokeWidth={strokeWidth}
        {...props}
      />
    )
  })
}

export const Moon = withHugeIcon(Moon02Icon)
export const Sun = withHugeIcon(Sun03Icon)
export const CalendarDays = withHugeIcon(Calendar01Icon)
export const Dumbbell = withHugeIcon(Dumbbell01Icon)
export const ChartSpline = withHugeIcon(ChartLineData01Icon)
export const ChartSplineIcon = withHugeIcon(ChartLineData01Icon)
export const HandHeart = withHugeIcon(HeartCheckIcon)
export const Tickets = withHugeIcon(Ticket01Icon)
export const Trophy = withHugeIcon(Award01Icon)
export const Users = withHugeIcon(UserGroupIcon)
export const UsersIcon = withHugeIcon(UserGroupIcon)
export const PlusIcon = withHugeIcon(Add01Icon)
export const SquareActivityIcon = withHugeIcon(Activity01Icon)
export const TrendingUp = withHugeIcon(ChartLineData01Icon)
export const TrendingDown = withHugeIcon(ChartDecreaseIcon)
export const BadgeCheck = withHugeIcon(PoliceBadgeIcon)
export const Bell = withHugeIcon(Notification01Icon)
export const ChevronsUpDown = withHugeIcon(ArrowUpDownIcon)
export const CreditCard = withHugeIcon(CreditCardIcon)
export const LogOut = withHugeIcon(Logout02Icon)
export const UserRound = withHugeIcon(UserCircleIcon)
export const Sparkles = withHugeIcon(SparklesIcon)
export const Loader2 = withHugeIcon(Loading02Icon)
export const Loader2Icon = withHugeIcon(Loading02Icon)
export const SearchIcon = withHugeIcon(Search01Icon)
export const ChevronLeftIcon = withHugeIcon(ArrowLeft01Icon)
export const ChevronRightIcon = withHugeIcon(ArrowRight01Icon)
export const MoreHorizontalIcon = withHugeIcon(MoreHorizontalHugeIcon)
export const XIcon = withHugeIcon(Cancel01Icon)
export const CheckIcon = withHugeIcon(Tick02Icon)
export const CircleCheckIcon = withHugeIcon(CheckmarkCircle02Icon)
export const InfoIcon = withHugeIcon(InformationCircleIcon)
export const OctagonXIcon = withHugeIcon(Cancel01Icon)
export const TriangleAlertIcon = withHugeIcon(Alert01Icon)
export const PanelLeftIcon = withHugeIcon(PanelLeftHugeIcon)
