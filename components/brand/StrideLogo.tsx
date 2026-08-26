import Image from "next/image";
import Link from "next/link";

type StrideLogoProps = {
  variant?: "horizontal" | "full";
  width?: number;
  href?: string;
  className?: string;
};

const dimensions = {
  horizontal: { width: 1709, height: 479 },
  full: { width: 970, height: 839 },
} as const;

export default function StrideLogo({
  variant = "horizontal",
  width = 150,
  href,
  className = "",
}: StrideLogoProps) {
  const src =
    variant === "full"
      ? "/brand/stride-full.png"
      : "/brand/stride-horizontal.png";
  const source = dimensions[variant];
  const height = Math.round(width * (source.height / source.width));

  const image = (
    <Image
      src={src}
      alt="STRIDE"
      width={width}
      height={height}
      priority
      className={`block h-auto object-contain ${className}`}
    />
  );

  return href ? (
    <Link href={href} aria-label="STRIDE home">
      {image}
    </Link>
  ) : (
    image
  );
}
