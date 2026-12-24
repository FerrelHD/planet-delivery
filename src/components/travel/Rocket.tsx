export function Rocket({ className, width = 56 }: { className?: string; width?: number }) {
  return (
    <svg className={className} width={width} height={(width * 32) / 56} viewBox="0 0 56 32" aria-hidden="true">
      <path d="M14 7 H36 Q48 9 54 16 Q48 23 36 25 H14 Z" fill="var(--cream)" stroke="#120d08" strokeWidth="2" />
      <path d="M14 7 L6 1 V12 Z M14 25 L6 31 V20 Z" fill="var(--orange)" />
      <circle cx="37" cy="16" r="4.5" fill="var(--orange)" stroke="#120d08" strokeWidth="2" />
      <path d="M12 11 L0 16 L12 21 Z" fill="var(--orange-light)" />
    </svg>
  );
}
