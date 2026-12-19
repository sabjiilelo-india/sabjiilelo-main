/** The Sabjii coin artwork. Drop-in replacement for an icon: <CoinIcon size={20} />. */
export function CoinIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return <img src="/icons/coin.webp" width={size} height={size} alt="" aria-hidden="true" draggable={false} className={`inline-block shrink-0 object-contain ${className}`} />;
}
