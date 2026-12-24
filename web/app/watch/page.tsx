import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { Watch } from "../../components/watch";
import { simulateUsShare, THESIS_CHOICES } from "../../lib/us-share";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: "How much driving could robotaxis take over?",
  description: "Watch what a 2021 master’s thesis said about robotaxis in the US, then try your own guesses.",
};

export default function Page() {
  return <Watch thesis={simulateUsShare(THESIS_CHOICES)} fontClass={archivo.className} />;
}
