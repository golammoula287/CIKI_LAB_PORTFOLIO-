import Image from "next/image";
export function MediaImage({
  id,
  alt,
  className = "content-image",
  optimized = false,
  sizes,
}: {
  id: string;
  alt: string;
  className?: string;
  optimized?: boolean;
  sizes?: string;
}) {
  return (
    <Image
      src={`/api/media/${id}`}
      alt={alt}
      width={1200}
      height={800}
      unoptimized={!optimized}
      sizes={optimized ? sizes || "100vw" : undefined}
      className={className}
    />
  );
}
