import type { Metadata } from 'next';
import { ContactLine, LegalPage } from '@/components/legal-page';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What PersonnelQ collects, who can see it, and the choices you have.',
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      updated="22 December 2026"
      intro="At PersonnelQ, we understand that personality assessments involve personal information, and we take the responsibility of protecting that information seriously."
    >
      <p>This Privacy Policy explains the information we collect when you use PersonnelQ, how it is used, who may have access to it, and the choices available to you in managing your personal data.</p>

      <h2>1. Information we collect</h2>
      <p>When you create an account or use PersonnelQ, we collect certain information to provide and maintain our services. This may include:</p>
      <ul>
        <li><strong>Account information:</strong> Your name, email address and a securely hashed version of your password. We do not store your actual password.</li>
        <li><strong>Assessment information:</strong> Your responses to assessments, your resulting personality scores and classifications, and any written insights generated from your results.</li>
        <li><strong>Payment information:</strong> Records of transactions, including the service purchased, amount paid, payment date and Paystack transaction reference. Your card details are handled by Paystack and are not stored by PersonnelQ.</li>
        <li><strong>Organisation membership information:</strong> If you participate through a company, school or community, we may retain details of your membership, your department and job title where provided, and information about the person or organisation that invited you.</li>
        <li><strong>Security and activity records:</strong> Records of account sign-ins and certain activities involving organisation data, such as an administrator accessing a participant’s assessment results.</li>
      </ul>
      <p>We collect this information to operate the platform, provide assessment services, manage accounts and maintain the security of PersonnelQ.</p>

      <h2>2. Who can access your information?</h2>
      <p>We believe you should have a clear understanding of who can see your personality results. Access depends on how you use PersonnelQ and the choices you make.</p>
      <p><strong>Your personal assessments.</strong> Assessments you complete independently are private to you by default. An organisation cannot access results from assessments you take privately outside its invitation.</p>
      <p><strong>Organisations you join.</strong> If you participate through an invitation from a company, school or community, the organisation may access the results you submit through that invitation. This is communicated to you before you accept the invitation. Access is limited to the relevant organisation’s authorised administrators and HR representatives.</p>
      <p><strong>PersonnelQ support team.</strong> Our support team has limited access to account and service information when needed to assist you. This includes your account details, organisation memberships, assessment history and payment records. Support team members cannot access your assessment scores, individual answers, written insights or badge links.</p>
      <p><strong>People you share your badge with.</strong> If you choose to share your personality badge, anyone with the active badge link can view the information you have selected to display. You remain in control of sharing and can switch it off or retire the link at any time. Once retired, the link will no longer provide access to your badge.</p>

      <h2>3. Organisation membership and your data</h2>
      <p>How your account is connected to an organisation affects the level of control you have over your membership and associated information.</p>
      <p>If you join an organisation using an account you already own, you can leave that organisation at any time through your dashboard. Once you leave, the organisation’s access to your results through that membership ends, and your account and results remain yours.</p>
      <p>However, if your account is created directly through an organisation’s invitation, it remains linked to that organisation while you are a member. Under this arrangement, you cannot independently leave the organisation, delete the account or change its registered email address until the organisation removes you. This condition is communicated during the invitation and registration process.</p>
      <p>If you would prefer to retain independent control over your account and its associated data, we recommend signing in with an existing personal PersonnelQ account when accepting an organisation’s invitation.</p>
      <p>An organisation can remove you from its membership, after which the account is returned to your control.</p>

      <h2>4. Third-party services</h2>
      <p>PersonnelQ works with selected external service providers to deliver certain platform features. These providers receive only the information required to perform their respective services. The services currently used include:</p>
      <ul>
        <li><strong>Paystack (payment processing).</strong> Paystack processes payments made on PersonnelQ. The information shared includes your email address and the payment amount. Your card details are handled directly by Paystack.</li>
        <li><strong>Anthropic, Claude (AI-generated insights).</strong> We use Anthropic’s Claude to generate the brief analysis provided with the free Personality Preview and the written insights included in the Full Personality Assessment. To generate these insights, we share your five assessment dimension scores and personality class. Your name, email address and other personal account details are not included in the information sent for this purpose.</li>
        <li><strong>Resend (email delivery).</strong> Resend helps us deliver service-related emails, including payment receipts, assessment invitations, reminders, password reset messages and reports you request.</li>
      </ul>
      <p>These providers process information as necessary to deliver their services to PersonnelQ.</p>

      <h2>5. Cookies and website tracking</h2>
      <p>PersonnelQ does not use advertising or analytics tracking tools.</p>
      <p>We use a sign-in token stored in your browser to maintain your authenticated session and keep you signed in as you navigate the platform. According to our current service configuration, this is the only information stored in your browser for this purpose.</p>

      <h2>6. Your privacy choices and data rights</h2>
      <p>You have access to several controls that allow you to manage your account, assessment information and sharing preferences. Through your Account page, you can:</p>
      <ul>
        <li><strong>Access your reports:</strong> Download your assessment report as a PDF or request that it be sent to your email.</li>
        <li><strong>Manage your personality badge:</strong> Enable or disable sharing, choose the information displayed and set an expiry date for your badge.</li>
        <li><strong>Manage organisation membership:</strong> Leave an organisation if you joined using an existing personal account. Accounts created through organisation invitations remain linked until the organisation removes the participant.</li>
        <li><strong>Request a copy of your information:</strong> Download a copy of the personal information held about you.</li>
        <li><strong>Delete your account:</strong> You may delete your account unless it was created through an organisation’s invitation. Deletion removes your assessment results, answers, badges and organisation memberships. Certain payment records may be retained where required by law, without your name.</li>
        <li><strong>Update your account details:</strong> Change your name, email address or password.</li>
        <li><strong>Manage account access:</strong> Sign out of all devices.</li>
      </ul>
      <p>Some account controls may be restricted for accounts created through organisation invitations, as explained in the Organisation membership section above.</p>

      <h2>7. How we protect your information</h2>
      <p>We take steps to protect the information entrusted to us and reduce the risk of unauthorised access, misuse or disclosure. Our current security measures include:</p>
      <ul>
        <li>Passwords are securely hashed rather than stored in plain text.</li>
        <li>Connections to the platform are encrypted.</li>
        <li>Access to organisation data is checked whenever a request is made.</li>
        <li>Payment confirmations are verified directly with Paystack rather than relying solely on information submitted through the browser.</li>
      </ul>
      <p>While we work to maintain appropriate security measures, no online platform can guarantee absolute security.</p>

      <h2>8. Questions or requests about your information</h2>
      <ContactLine topic="this Privacy Policy" />
      <p>We want you to feel informed and confident about how your information is handled whenever you use PersonnelQ.</p>
    </LegalPage>
  );
}
