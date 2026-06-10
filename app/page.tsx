"use client";

import dynamic from "next/dynamic";

const ParkMap = dynamic(() => import("@/components/ParkMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh w-full items-center justify-center bg-cream">
      <p className="font-display text-2xl text-forest" role="status">
        Unfolding the map…
      </p>
    </div>
  ),
});

export default function Home() {
  return (
    <main className="h-dvh w-full">
      <ParkMap />
    </main>
  );
}
