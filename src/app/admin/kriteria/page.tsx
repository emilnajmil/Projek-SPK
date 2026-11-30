import type { Metadata } from "next";
import { KriteriaManager } from "@/components/admin/KriteriaManager";

export const metadata: Metadata = { title: "Kriteria & Bobot" };

export default function KriteriaPage() {
  return <KriteriaManager />;
}
