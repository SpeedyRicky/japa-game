import type { Metadata } from "next";
import { Demo3D } from "./Demo3D";

export const metadata: Metadata = { title: "Japa 3D demo", robots: { index: false } };

export default function Page() {
  return <Demo3D />;
}
