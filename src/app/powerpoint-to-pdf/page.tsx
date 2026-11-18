import CanonicalToolPage, { canonicalMetadata } from "../../components/landing/CanonicalToolPage";
import ComingSoon from "../../components/ComingSoon";
import { officePdfAvailable } from "../../tools/office-availability";
import { buildMetadata } from "../../seo/nextMetadata";

export const metadata = officePdfAvailable
  ? canonicalMetadata("powerpoint-to-pdf")
  : buildMetadata("/powerpoint-to-pdf");

export default function Page() {
  if (!officePdfAvailable) {
    return <ComingSoon title="PowerPoint to PDF" description="Presentation conversion is unavailable on this deployment." />;
  }
  return <CanonicalToolPage slug="powerpoint-to-pdf" />;
}
