import type { Metadata } from "next";
import { PerhitunganView } from "@/components/spk/PerhitunganView";

export const metadata: Metadata = { title: "Langkah Perhitungan" };

export default function PerhitunganPage() {
  return <PerhitunganView />;
}
