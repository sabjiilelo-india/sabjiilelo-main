/** The Sabjii notification bell artwork. Drop-in replacement for an icon: <BellIcon size={20} />. */
export function BellIcon({ size = 20, className = '' }: { size?: number; className?: string }) {
  return <img src="/icons/bell.webp" width={size} height={size} alt="" aria-hidden="true" draggable={false} className={`inline-block shrink-0 object-contain ${className}`} />;
}
