import Image from "next/image";

// Example portraits for the synthetic demo staff accounts (AI-generated, not real people).
const PHOTOS: Record<string, string> = {
  "Bu Rina Wulandari": "/people/bu-rina.png",
  "Bu Dewi Lestari": "/people/bu-dewi.png",
  "Tim PKPR Puskesmas": "/people/pkpr.png",
};

export function StaffAvatar({ name, className = "h-14 w-14" }: { name: string; className?: string }) {
  const src = PHOTOS[name];
  const initials = name.split(" ").filter((w) => !["Bu", "Pak", "Tim"].includes(w)).map((w) => w[0]).slice(0, 2).join("");
  return (
    <span className={`relative flex shrink-0 items-end justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#d9cffb] via-[#e9e4ff] to-[#cfeaf5] ring-2 ring-white shadow-card ${className}`}>
      {src ? (
        <Image src={src} alt={name} width={200} height={200} className="h-full w-full object-cover object-top" />
      ) : (
        <span className="m-auto font-semibold text-[#5143a8]">{initials}</span>
      )}
    </span>
  );
}
