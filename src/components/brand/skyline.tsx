import { cn } from "cn";

/** The city from the church logo, as a faint silhouette along the foot of a dark blue panel. Decorative only. */
export function Skyline({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 150"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden
      className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full mask-b-from-20% mask-b-to-95% text-white", className)}
    >
      <path
        fill="currentColor"
        opacity="0.05"
        d="M0 150V96h38V70h46v34h30V52h34v44h28V34h40v62h34V60h52v28h26V18h12V6h6v12h12v70h32V48h48v48h26V72h40V30h36v58h34V64h42v32h24V82h30v68z"
      />
      <path
        fill="currentColor"
        opacity="0.05"
        d="M0 150v-26h52V98h36v26h44V84h42v40h30v-18h48V72h30v52h40V92h54v32h28V78h34v46h46v-22h40V88h38v36h38v-14h40v40z"
      />
    </svg>
  );
}
