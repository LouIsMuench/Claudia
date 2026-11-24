import { useImageUrl } from './useImageUrl'

/** A cutout on a calm tinted ground with a soft shadow (SPEC 10). */
export function Cutout({ imageId, alt, className = '' }: { imageId: string | undefined; alt: string; className?: string }) {
  const url = useImageUrl(imageId)
  return (
    <div className={`overflow-hidden rounded-card bg-surface-2 p-[6%] ${className}`}>
      {url && (
        <img
          src={url}
          alt={alt}
          draggable={false}
          className="size-full object-contain drop-shadow-[0_8px_14px_rgb(43_35_32/0.18)]"
        />
      )}
    </div>
  )
}
