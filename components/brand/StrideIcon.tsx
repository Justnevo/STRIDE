type StrideIconProps = {
  size?: number;
  className?: string;
};

export default function StrideIcon({ size = 40, className = "" }: StrideIconProps) {
  return (
    <img
      src="/brand/stride-icon.png"
      alt="STRIDE"
      width={size}
      height={size}
      className={`block object-contain ${className}`}
    />
  );
}
