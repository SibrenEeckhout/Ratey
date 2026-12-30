import { ImageIcon } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface ThumbProps {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  color?: string | null;
  priority?: boolean;
}

/** Image with a neutral placeholder; parent controls the box via className. */
export function Thumb({ src, alt, className, sizes = "96px", color, priority }: ThumbProps) {
  return (
    <div
      className={cn("relative overflow-hidden bg-muted", className)}
      style={!src && color ? { backgroundColor: `color-mix(in oklch, ${color} 25%, var(--muted))` } : undefined}
    >
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" priority={priority} />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground/60">
          <ImageIcon className="size-[35%]" />
        </div>
      )}
    </div>
  );
}
