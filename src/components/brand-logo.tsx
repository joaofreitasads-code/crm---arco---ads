import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({
  size = 44,
  showText = true,
  className,
}: {
  size?: number;
  showText?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Image
        src="/logo-arco.png"
        alt="ARCO ADS"
        width={size}
        height={size}
        className="shrink-0 rounded-full"
        priority
      />
      {showText ? (
        <div>
          <p className="text-sm font-semibold leading-tight text-white">
            ARCO ADS
          </p>
          <p className="text-xs leading-tight text-arco-light/90">
            CRM de tráfego
          </p>
        </div>
      ) : null}
    </div>
  );
}
