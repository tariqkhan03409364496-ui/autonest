import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Prose } from "@/components/layout/prose";
import { Container } from "@/components/ui/container";

// NOTE FOR THE OWNER: have these terms reviewed by a lawyer before launch and add
// your registered business name and address.

export const metadata: Metadata = { title: "Terms and Conditions" };

export default function TermsPage() {
  return (
    <>
      <PageHeader title="Terms and Conditions" description="Last updated: 7 December 2026" breadcrumb={[{ label: "Terms and conditions" }]} />
      <Container className="py-12 sm:py-16">
        <Prose>
          <p>
            These terms apply to everyone who uses AutoNest. By creating an account or using the website, you agree
            to them. If you do not agree, please do not use AutoNest.
          </p>

          <h2>1. What AutoNest is</h2>
          <p>
            AutoNest is an online marketplace where sellers advertise cars and buyers find them. AutoNest is
            <strong> not a party to any sale</strong>. We do not own, inspect or guarantee the cars advertised, and
            we are not responsible for the condition of a car, its documents, or any agreement between a buyer and
            a seller.
          </p>

          <h2>2. Accounts</h2>
          <ul>
            <li>You must give accurate information and keep your password private.</li>
            <li>You are responsible for everything done through your account.</li>
            <li>We may suspend or close accounts that break these terms or are used for fraud.</li>
          </ul>

          <h2>3. Rules for sellers</h2>
          <ul>
            <li>Only advertise cars you own or are authorised to sell.</li>
            <li>Give honest details and use real, recent photos of the actual car.</li>
            <li>Do not post duplicate advertisements, misleading prices or stolen vehicles.</li>
            <li>Every advertisement is reviewed by our team before it is published. We may reject or remove any advertisement without giving a reason.</li>
            <li>Mark your advertisement as sold or delete it once the car is sold.</li>
          </ul>

          <h2>4. Rules for buyers</h2>
          <ul>
            <li>Browsing advertisements is free.</li>
            <li>To see a seller&rsquo;s contact details or message a seller, you must buy a contact package.</li>
            <li>Use seller contact details only to discuss the car advertised. Do not share them, sell them or use them for marketing.</li>
            <li>Inspect the car and its documents yourself before paying the seller.</li>
          </ul>

          <h2>5. Packages and payments</h2>
          <ul>
            <li>Package prices, the number of contact unlocks and how long a package lasts are shown on the <Link href="/packages">packages page</Link> before you pay.</li>
            <li>A package becomes active only after the payment provider confirms your payment to us.</li>
            <li>Unused unlocks expire when the package expires.</li>
            <li>Refunds are covered by our <Link href="/refund-policy">refund policy</Link>.</li>
          </ul>

          <h2>6. Prohibited use</h2>
          <p>
            You must not use AutoNest to commit fraud, harass anyone, post illegal or offensive content, copy our
            content or data with automated tools, or interfere with the website&rsquo;s security.
          </p>

          <h2>7. Reporting problems</h2>
          <p>
            If an advertisement or user looks suspicious, please <Link href="/contact?topic=fraud">report it</Link>.
            We review every report.
          </p>

          <h2>8. Liability</h2>
          <p>
            AutoNest is provided &ldquo;as is&rdquo;. To the extent allowed by law, we are not liable for losses
            arising from dealings between buyers and sellers, or from the website being temporarily unavailable.
          </p>

          <h2>9. Changes</h2>
          <p>We may update these terms. The latest version will always be on this page.</p>

          <h2>10. Governing law</h2>
          <p>These terms are governed by the laws of Pakistan.</p>
        </Prose>
      </Container>
    </>
  );
}
