import type { Metadata } from "next";
import { PerbandinganView } from "@/components/spk/PerbandinganView";

export const metadata: Metadata = { title: "Perbandingan SAW vs TOPSIS" };

export default function PerbandinganPage() {
  return <PerbandinganView />;
}
