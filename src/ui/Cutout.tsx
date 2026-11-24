import { useImageUrl } from './useImageUrl'

/** A cutout on a calm tinted ground with a soft shadow (SPEC 10). */
export function Cutout({ imageId, alt, className = '' }: { imageId: string | undefined; alt: string; className?: string }) {
  const url = useImageUrl(imageId)
  return (
    <div className={`grid place-items-center overflow-hidden rounded-card bg-surface-2 ${className}`}>
      {url && (
        <img
          src={url}
          alt={alt}
          draggable={false}
          className="max-h-full max-w-full object-contain p-[6%] drop-shadow-[0_8px_14px_rgb(43_35_32/0.18)]"
        />
      )}
    </div>
  )
}
