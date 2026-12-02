import { GuideRoute, guideMetadata } from "@/components/guides/GuideRoute";
import { guideBySlug } from "@/lib/guides";

const guide = guideBySlug("qr-code-qui-expire")!;

export const metadata = guideMetadata(guide);

export default function Page() {
  return <GuideRoute slug="qr-code-qui-expire" />;
}