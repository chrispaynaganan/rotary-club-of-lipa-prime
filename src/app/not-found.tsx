import { PageHero } from "@/components/page-hero";
import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <PageHero title="We couldn’t find that page" intro="The link may be old, or the address may have a typo.">
      <ButtonLink href="/">Go to the homepage</ButtonLink>
      <ButtonLink variant="line" href="/contact">
        Contact the club
      </ButtonLink>
    </PageHero>
  );
}
