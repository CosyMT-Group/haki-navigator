/**
 * OrganisationTrustProfilePage — Route: /trust/organisations/:slug
 *
 * 2026-08-27: Trust Profile was folded into the organisation profile itself
 * as a tab (client/src/components/OrganisationProfile.tsx's "Trust" tab),
 * per the platform directive that trust belongs to the organization profile
 * rather than competing with it as a separate destination. This route is
 * kept only so existing bookmarks/links keep working — it now redirects
 * straight into the profile with the Trust tab pre-selected instead of
 * rendering a second copy of the same content.
 */
import { useParams, Redirect } from "wouter";

export default function OrganisationTrustProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  return <Redirect to={`/knowledge/organisations/${slug}?tab=trust`} replace />;
}
