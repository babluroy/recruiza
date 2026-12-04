import React from "react";

interface IconProps {
  className?: string;
}

export function RobotIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="32" y="56" width="192" height="160" rx="24" />
      <line x1="128" y1="56" x2="128" y2="24" />
      <circle cx="128" cy="20" r="8" fill="currentColor" stroke="none" />
      <circle cx="92" cy="116" r="12" fill="currentColor" stroke="none" />
      <circle cx="164" cy="116" r="12" fill="currentColor" stroke="none" />
      <rect x="76" y="152" width="104" height="32" rx="16" />
      <line x1="112" y1="152" x2="112" y2="184" />
      <line x1="144" y1="152" x2="144" y2="184" />
    </svg>
  );
}

export function SparkleIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M128 24L153 103L232 128L153 153L128 232L103 153L24 128L103 103Z" />
      <path d="M196 36V76" />
      <path d="M176 56H216" />
    </svg>
  );
}

export function ArrowRightIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={18}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="40" y1="128" x2="216" y2="128" />
      <polyline points="144 56 216 128 144 200" />
    </svg>
  );
}

export function ArrowDownIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={18}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="128" y1="40" x2="128" y2="216" />
      <polyline points="56 144 128 216 200 144" />
    </svg>
  );
}

export function CheckCircleIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="128" cy="128" r="96" />
      <polyline points="88 136 112 160 168 104" />
    </svg>
  );
}

export function CalendarCheckIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="40" y="40" width="176" height="176" rx="16" />
      <line x1="176" y1="24" x2="176" y2="56" />
      <line x1="80" y1="24" x2="80" y2="56" />
      <line x1="40" y1="88" x2="216" y2="88" />
      <polyline points="92 152 116 176 164 128" />
    </svg>
  );
}

export function KanbanIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M40 56H216V152C216 160.8 208.8 168 200 168H160V120H96V192C96 200.8 88.8 208 80 208H40V56Z" />
      <line x1="96" y1="56" x2="96" y2="120" />
      <line x1="160" y1="56" x2="160" y2="120" />
      <line x1="40" y1="120" x2="216" y2="120" />
    </svg>
  );
}

export function FileTextIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M200 224H56a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8h96l56 56v128a8 8 0 0 1-8 8Z" />
      <polyline points="152 32 152 88 208 88" />
      <line x1="96" y1="136" x2="160" y2="136" />
      <line x1="96" y1="168" x2="160" y2="168" />
    </svg>
  );
}

export function UsersThreeIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="128" cy="140" r="32" />
      <path d="M72 216c8-24 29-44 56-44s48 20 56 44" />
      <circle cx="188" cy="100" r="24" />
      <path d="M188 124c22 0 40 16 44 38" />
      <circle cx="68" cy="100" r="24" />
      <path d="M68 124c-22 0-40 16-44 38" />
    </svg>
  );
}

export function ShieldCheckIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M216 112V56a8 8 0 0 0-8-8H48a8 8 0 0 0-8 8v56c0 96 88 120 88 120s88-24 88-120Z" />
      <polyline points="88 136 112 160 168 104" />
    </svg>
  );
}

export function ShareNetworkIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="64" cy="128" r="32" />
      <circle cx="176" cy="56" r="32" />
      <circle cx="176" cy="200" r="32" />
      <line x1="149" y1="73" x2="91" y2="111" />
      <line x1="91" y1="145" x2="149" y2="183" />
    </svg>
  );
}

export function LinkIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M136 80l28-28a40 40 0 0 1 56 56l-28 28" />
      <path d="M120 176l-28 28a40 40 0 0 1-56-56l28-28" />
      <line x1="96" y1="160" x2="160" y2="96" />
    </svg>
  );
}

export function CopyIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="88" y="88" width="128" height="128" rx="8" />
      <path d="M168 88V40H40v128h48" />
    </svg>
  );
}

export function SlidersIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="148" y1="172" x2="40" y2="172" />
      <line x1="216" y1="172" x2="188" y2="172" />
      <circle cx="168" cy="172" r="20" />
      <line x1="84" y1="84" x2="40" y2="84" />
      <line x1="216" y1="84" x2="124" y2="84" />
      <circle cx="104" cy="84" r="20" />
    </svg>
  );
}

export function ListChecksIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="128" y1="128" x2="216" y2="128" />
      <line x1="128" y1="64" x2="216" y2="64" />
      <line x1="128" y1="192" x2="216" y2="192" />
      <polyline points="40 64 56 80 88 48" />
      <polyline points="40 128 56 144 88 112" />
      <polyline points="40 192 56 208 88 176" />
    </svg>
  );
}

export function BuildingsIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M32 216V40a8 8 0 0 1 8-8h96a8 8 0 0 1 8 8v176" />
      <path d="M144 88h72a8 8 0 0 1 8 8v120" />
      <line x1="16" y1="216" x2="240" y2="216" />
      <line x1="64" y1="72" x2="96" y2="72" />
      <line x1="64" y1="112" x2="96" y2="112" />
      <line x1="64" y1="152" x2="96" y2="152" />
      <line x1="176" y1="128" x2="192" y2="128" />
      <line x1="176" y1="168" x2="192" y2="168" />
    </svg>
  );
}

export function VideoCameraIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="24" y="64" width="160" height="128" rx="16" />
      <polygon points="184 104 232 76 232 180 184 152 184 104" />
    </svg>
  );
}

export function CaretDownIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={18}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="208 96 128 176 48 96" />
    </svg>
  );
}

export function SunIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="128" cy="128" r="56" />
      <line x1="128" y1="36" x2="128" y2="16" />
      <line x1="128" y1="240" x2="128" y2="220" />
      <line x1="36" y1="128" x2="16" y2="128" />
      <line x1="240" y1="128" x2="220" y2="128" />
      <line x1="63" y1="63" x2="49" y2="49" />
      <line x1="207" y1="207" x2="193" y2="193" />
      <line x1="63" y1="193" x2="49" y2="207" />
      <line x1="207" y1="49" x2="193" y2="63" />
    </svg>
  );
}

export function MoonIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M210.7 152.7A96 96 0 0 1 103.3 45.3 96 96 0 1 0 210.7 152.7Z" />
    </svg>
  );
}

export function ClockIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="128" cy="128" r="96" />
      <polyline points="128 72 128 128 176 128" />
    </svg>
  );
}

export function LockKeyIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="40" y="88" width="176" height="128" rx="8" />
      <path d="M88 88V56a40 40 0 0 1 80 0v32" />
      <circle cx="128" cy="144" r="16" />
      <line x1="128" y1="160" x2="128" y2="180" />
    </svg>
  );
}

export function PlayIcon({ className = "w-3.5 h-3.5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={18}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="72 48 208 128 72 208 72 48" />
    </svg>
  );
}

export function PauseIcon({ className = "w-3.5 h-3.5" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={18}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="64" y="48" width="44" height="160" rx="8" />
      <rect x="148" y="48" width="44" height="160" rx="8" />
    </svg>
  );
}

export function BookOpenIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M128 88a32 32 0 0 1 32-32h64a8 8 0 0 1 8 8v128a8 8 0 0 1-8 8h-64a32 32 0 0 0-32 32" />
      <path d="M128 88a32 32 0 0 0-32-32H32a8 8 0 0 0-8 8v128a8 8 0 0 0 8 8h64a32 32 0 0 1 32 32" />
      <line x1="128" y1="88" x2="128" y2="232" />
    </svg>
  );
}

export function TerminalWindowIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="32" y="48" width="192" height="160" rx="12" />
      <polyline points="76 96 112 128 76 160" />
      <line x1="132" y1="160" x2="176" y2="160" />
    </svg>
  );
}

export function GitBranchIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="80" cy="64" r="24" />
      <circle cx="80" cy="192" r="24" />
      <circle cx="176" cy="88" r="24" />
      <line x1="80" y1="88" x2="80" y2="168" />
      <path d="M176 112v8a40 40 0 0 1-40 40H80" />
    </svg>
  );
}

export function CodeIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="64 88 16 128 64 168" />
      <polyline points="192 88 240 128 192 168" />
      <line x1="160" y1="40" x2="96" y2="216" />
    </svg>
  );
}

export function CheckIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={18}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="40 144 96 200 224 72" />
    </svg>
  );
}

export function MagnifyingGlassIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="112" cy="112" r="72" />
      <line x1="163" y1="163" x2="220" y2="220" />
    </svg>
  );
}

export function SidebarSimpleIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="32" y="48" width="192" height="160" rx="12" />
      <line x1="92" y1="48" x2="92" y2="208" />
    </svg>
  );
}

export function XIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={18}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="60" y1="60" x2="196" y2="196" />
      <line x1="196" y1="60" x2="60" y2="196" />
    </svg>
  );
}

export function CpuIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="96" y="96" width="64" height="64" rx="4" />
      <rect x="48" y="48" width="160" height="160" rx="12" />
      <line x1="104" y1="48" x2="104" y2="24" />
      <line x1="152" y1="48" x2="152" y2="24" />
      <line x1="104" y1="232" x2="104" y2="208" />
      <line x1="152" y1="232" x2="152" y2="208" />
      <line x1="48" y1="104" x2="24" y2="104" />
      <line x1="48" y1="152" x2="24" y2="152" />
      <line x1="232" y1="104" x2="208" y2="104" />
      <line x1="232" y1="152" x2="208" y2="152" />
    </svg>
  );
}

export function KeyIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="160" cy="96" r="56" />
      <line x1="120" y1="136" x2="40" y2="216" />
      <line x1="68" y1="188" x2="96" y2="216" />
    </svg>
  );
}

export function GithubLogoIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M119.83 56A52 52 0 0 0 76 32a51.92 51.92 0 0 0-3.49 44.7A49.28 49.28 0 0 0 64 104v8a48 48 0 0 0 48 48h48a48 48 0 0 0 48-48v-8a49.28 49.28 0 0 0-8.51-27.3A51.92 51.92 0 0 0 196 32a52 52 0 0 0-43.83 24Z" />
      <path d="M104 232v-40a32 32 0 0 1 32-32h0a32 32 0 0 1 32 32v40" />
      <path d="M104 208H72a32 32 0 0 1-32-32 32 32 0 0 0-32-32" />
    </svg>
  );
}

export function GlobeIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="128" cy="128" r="96" />
      <ellipse cx="128" cy="128" rx="40" ry="96" />
      <line x1="36" y1="96" x2="220" y2="96" />
      <line x1="36" y1="160" x2="220" y2="160" />
    </svg>
  );
}

export function DatabaseIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="128" cy="72" rx="88" ry="32" />
      <path d="M40 72v56c0 17.67 39.4 32 88 32s88-14.33 88-32V72" />
      <path d="M40 128v56c0 17.67 39.4 32 88 32s88-14.33 88-32v-56" />
    </svg>
  );
}

export function StackIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="128 32 24 88 128 144 232 88 128 32" />
      <polyline points="24 128 128 184 232 128" />
      <polyline points="24 168 128 224 232 168" />
    </svg>
  );
}

export function CloudIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M80 192h96a56 56 0 0 0 10.6-111A72 72 0 0 0 48 104a44 44 0 0 0 32 88Z" />
    </svg>
  );
}
