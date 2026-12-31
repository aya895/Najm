import Image from "next/image";
import { cn } from "@/lib/class-names";

/**
 * Catalog artwork served from /public/images/catalog. Wraps next/image with shared sizing and
 * styling; the parent element must be positioned (relative) because the image fills it.
 */
export function ObjectArt({
  src,
  alt,
  className,
  priority = false,
  sizes = "(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw",
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      draggable={false}
      className={cn("object-cover", className)}
    />
  );
}
