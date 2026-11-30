import type { Metadata } from "next";
import { MatriksEditor } from "@/components/admin/MatriksEditor";

export const metadata: Metadata = { title: "Matriks Penilaian" };

export default function MatriksPage() {
  return <MatriksEditor />;
}
