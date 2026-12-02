import { GuideRoute, guideMetadata } from "@/components/guides/GuideRoute";
import { guideBySlug } from "@/lib/guides";

const guide = guideBySlug("comment-faire-un-qr-code")!;

export const metadata = guideMetadata(guide);

export default function Page() {
  return <GuideRoute slug="comment-faire-un-qr-code" />;
}