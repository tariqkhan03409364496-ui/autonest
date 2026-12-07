import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Prose } from "@/components/layout/prose";
import { Container } from "@/components/ui/container";

// NOTE FOR THE OWNER: this policy describes how AutoNest actually works. Before
// launch, have it reviewed by a lawyer and add your registered business name.

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <>
      <PageHeader title="Privacy Policy" description="Last updated: 7 December 2026" breadcrumb={[{ label: "Privacy policy" }]} />
      <Container className="py-12 sm:py-16">
        <Prose>
          <p>
            This policy explains what information AutoNest collects, why we collect it, and the choices you have.
            By using AutoNest you agree to this policy.
          </p>

          <h2>1. Information we collect</h2>
          <ul>
            <li><strong>Account details:</strong> your name, email address, password (stored only in encrypted form) and city.</li>
            <li><strong>Seller details:</strong> your phone and WhatsApp number, and the details and photos of the cars you advertise.</li>
            <li><strong>Payments:</strong> the package you bought, the amount, the payment method and the transaction reference from the payment provider. We never see or store your full card number, PIN or wallet password.</li>
            <li><strong>Activity:</strong> favourites, saved searches, recently viewed cars, messages you send through AutoNest, and reports you submit.</li>
            <li><strong>Technical data:</strong> basic information your browser sends, such as IP address and device type, used for security and to keep the site working.</li>
          </ul>

          <h2>2. How we use your information</h2>
          <ul>
            <li>To run your account and show your advertisements.</li>
            <li>To share a seller&rsquo;s contact details with a buyer who has unlocked them through a paid package.</li>
            <li>To process payments and issue receipts.</li>
            <li>To review advertisements, prevent fraud, and investigate reports.</li>
            <li>To send you notifications about your account, advertisements and messages.</li>
          </ul>

          <h2>3. What other people can see</h2>
          <p>
            Your advertisements, your first name and city, and whether you are a verified seller are public. Your
            phone number is <strong>never shown publicly</strong>: it is shared only with buyers who have unlocked it.
            Messages are visible only to the buyer and seller in the conversation, and to our team when needed to
            investigate a fraud report.
          </p>

          <h2>4. Who we share information with</h2>
          <p>We do not sell your personal information. We share it only with:</p>
          <ul>
            <li>Payment providers (such as JazzCash and Easypaisa) to process your payment.</li>
            <li>Service providers that host our website and database on our behalf.</li>
            <li>Authorities, when required by Pakistani law.</li>
          </ul>

          <h2>5. How long we keep information</h2>
          <p>
            We keep your account information while your account is open. Payment records are kept for as long as
            the law requires for accounting purposes, even after an account is closed.
          </p>

          <h2>6. Your choices</h2>
          <ul>
            <li>You can edit your profile and delete your advertisements at any time.</li>
            <li>You can ask us to delete your account by <Link href="/contact">contacting us</Link>.</li>
          </ul>

          <h2>7. Security</h2>
          <p>
            We use encrypted connections, access controls in our database, and server-side payment verification to
            protect your information. No system is perfectly secure, so please use a strong password and keep it private.
          </p>

          <h2>8. Changes to this policy</h2>
          <p>We will post any changes on this page and update the date at the top.</p>

          <h2>9. Contact</h2>
          <p>
            Questions about privacy? <Link href="/contact">Contact us</Link>.
          </p>
        </Prose>
      </Container>
    </>
  );
}
