import type { Metadata } from "next";
import { AlternatifManager } from "@/components/admin/AlternatifManager";

export const metadata: Metadata = { title: "Destinasi Wisata" };

export default function AlternatifPage() {
  return <AlternatifManager />;
}
