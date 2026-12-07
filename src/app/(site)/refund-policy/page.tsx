import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Prose } from "@/components/layout/prose";
import { Container } from "@/components/ui/container";

// NOTE FOR THE OWNER: confirm these refund rules match how your payment
// providers handle reversals, and have the policy reviewed before launch.

export const metadata: Metadata = { title: "Refund Policy" };

export default function RefundPolicyPage() {
  return (
    <>
      <PageHeader title="Refund Policy" description="Last updated: 7 December 2026" breadcrumb={[{ label: "Refund policy" }]} />
      <Container className="py-12 sm:py-16">
        <Prose>
          <p>
            This policy covers payments made on AutoNest for buyer contact packages and seller plans. AutoNest does
            not handle the money for the car itself; that is paid directly between buyer and seller.
          </p>

          <h2>1. When you can get a refund</h2>
          <ul>
            <li><strong>Charged but no package:</strong> money was taken from your account, but your package did not become active.</li>
            <li><strong>Charged twice:</strong> you were charged more than once for the same order.</li>
            <li><strong>Unused package:</strong> you have not unlocked any seller contact details or sent any messages, and you ask within 3 days of buying.</li>
            <li><strong>Removed advertisement:</strong> you unlocked a seller and we later removed that advertisement as fraudulent. In this case we return the unlock to your package, or refund it if your package has expired.</li>
          </ul>

          <h2>2. When refunds are not given</h2>
          <ul>
            <li>After you have used a package to unlock contact details or message a seller, except as described above.</li>
            <li>When a package expires with unlocks unused.</li>
            <li>When a seller does not answer, or you decide not to buy the car.</li>
            <li>When an account is closed for breaking our <Link href="/terms">terms</Link>.</li>
          </ul>

          <h2>3. How to ask for a refund</h2>
          <ol>
            <li>Go to the <Link href="/contact?topic=payment">contact page</Link> and choose &ldquo;Payment or package&rdquo;.</li>
            <li>Include your receipt number (it starts with ANR-) and the email address of your account.</li>
            <li>We reply within 3 working days.</li>
          </ol>

          <h2>4. How refunds are paid</h2>
          <p>
            Approved refunds are returned to the same JazzCash or Easypaisa account, or the same card, used for the
            payment. Once we send a refund, it usually reaches you within 7–14 working days, depending on your
            payment provider or bank.
          </p>
        </Prose>
      </Container>
    </>
  );
}
