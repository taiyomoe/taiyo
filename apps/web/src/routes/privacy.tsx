import * as stylex from "@stylexjs/stylex"
import { config } from "@taiyomoe/config"
import { Link, createFileRoute } from "@tanstack/react-router"
import { env } from "@/env/client"
import { LegalContact, LegalPage, prose } from "@/features/legal/components/legal-page"

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Taiyō" },
      { name: "description", content: "What Taiyō collects, why, and what you can do about it." },
    ],
  }),
  component: RouteComponent,
})

function RouteComponent() {
  const support = env.VITE_SUPPORT_EMAIL

  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      updated="4 December 2026"
      intro="This policy explains what Taiyō collects, why we collect it, who else sees it, and the control you have over it. We have tried to write it in plain language rather than in the shape of a liability shield."
      sections={[
        {
          id: "scope",
          heading: "1. Who this covers",
          body: (
            <>
              <p sx={prose.p}>
                This policy applies to the Taiyō website and to any account you hold with us. It
                does not apply to sites we link to, which have their own policies.
              </p>
              <p sx={prose.p}>
                For the purposes of the UK and EU GDPR, the operator of Taiyō is the data controller
                for the information described here.
              </p>
            </>
          ),
        },
        {
          id: "what-we-collect",
          heading: "2. What we collect",
          body: (
            <>
              <p sx={prose.p}>
                <strong sx={prose.strong}>Account information.</strong> Your display name, email
                address, and a hashed form of your password. We never store your password in a form
                we can read. If you sign in with Google or Discord instead, we receive your email
                address and basic profile information from them, not your password. If you turn on
                two-factor authentication, we store the secret your authenticator app uses and your
                backup codes in encrypted form, and a cookie on any device you choose to trust.
              </p>
              <p sx={prose.p}>
                <strong sx={prose.strong}>Content you submit.</strong> Your library entries and
                reading progress, the custom lists you create, the titles you add to them and the
                lists you upvote, the users you follow, the chapter pages you upload, the edits you
                suggest to a title and the note you attach to them, the groups you belong to and the
                permissions you hold in them, the invitations you send and receive, and the message
                and links you provide when you ask to take ownership of a group or to create one.
                When you take part in discussions we store the comments and replies you post on
                titles, chapters, groups and profiles, the earlier versions of a comment you edit
                (visible to moderators only), the images and GIFs you upload for them, the images
                you favorite, the comments you upvote, and the reports you send about comments or
                chapter pages. Uploaded images are re-encoded and stripped of their metadata, such
                as camera details and location, before they are stored; one that no comment uses and
                nobody favorited is deleted after a day.
              </p>
              <p sx={prose.p}>
                <strong sx={prose.strong}>Your public profile.</strong> The avatar and banner you
                upload, and whatever you choose to add about yourself: an about text, your city,
                country, gender and birth date. Everything here is optional and shown publicly on
                your profile, along with the title and name effect you pick. Your comments are
                public too, on the page you posted them, and so are the lists you make public, on
                your profile and on the lists page. Your reading and library statistics are shown on
                your profile, unless you hide your library.
              </p>
              <p sx={prose.p}>
                <strong sx={prose.strong}>Notifications.</strong> The notifications we create for
                you — new chapters of the titles in your library and of the groups you follow,
                replies to your comments, upvotes on your comments and new followers — and when you
                read them, kept for up to a year. For upvotes and follows we also record who caused
                them, so each person notifies you once; we show you who followed you, but upvotes
                stay anonymous and only their number is shown. If you turn on push notifications on
                a device, we store the address its browser gives us for delivering them and the keys
                that encrypt them, until you turn them off, sign out there, or the browser stops
                accepting them.
              </p>
              <p sx={prose.p}>
                <strong sx={prose.strong}>Technical information.</strong> Your IP address, browser
                and device type, and the pages you request, recorded in server logs. We use this to
                keep the Service running, to investigate abuse, and to diagnose faults.
              </p>
              <p sx={prose.p}>
                <strong sx={prose.strong}>Audience measurement.</strong> To know how many people
                visit and how they find us, we count visits with Umami, which we host ourselves: the
                pages you view, the site that sent you, your browser, operating system, device type,
                screen size and language, and the country, region and city derived from your IP
                address. Umami sets no cookie and does not store your IP address; it groups your
                page views under an identifier that changes every month, so it cannot follow you
                over time or across sites.
              </p>
              <p sx={prose.p}>
                <strong sx={prose.strong}>Anti-abuse signals.</strong> When you sign up we use
                Cloudflare Turnstile to tell humans from bots. Turnstile receives technical signals
                from your browser; it is designed not to profile you across sites.
              </p>
            </>
          ),
        },
        {
          id: "why",
          heading: "3. Why we use it, and on what basis",
          body: (
            <>
              <ul sx={prose.ul}>
                <li>
                  <strong sx={prose.strong}>To provide the Service</strong> — creating your account,
                  authenticating you, storing your library and reading progress. Legal basis:
                  performance of our contract with you.
                </li>
                <li>
                  <strong sx={prose.strong}>To keep the Service safe</strong> — rate limiting, abuse
                  and fraud prevention, enforcing our{" "}
                  <Link to="/terms" {...stylex.props(prose.a)}>
                    Terms of Service
                  </Link>
                  . Legal basis: our legitimate interest in a service that is not overrun.
                </li>
                <li>
                  <strong sx={prose.strong}>To understand our audience</strong> — how many people
                  visit, which pages they read and where they come from, measured without cookies.
                  Legal basis: our legitimate interest in improving the Service.
                </li>
                <li>
                  <strong sx={prose.strong}>To communicate with you</strong> — verification emails,
                  password resets, group invitations, and notices about material changes. Legal
                  basis: performance of our contract, and our legitimate interest in keeping you
                  informed.
                </li>
                <li>
                  <strong sx={prose.strong}>To meet legal obligations</strong> — responding to valid
                  legal requests and to copyright notices. Legal basis: compliance with a legal
                  obligation.
                </li>
              </ul>
              <p sx={prose.p}>
                We do not sell your personal information, and we do not use it to build advertising
                profiles.
              </p>
            </>
          ),
        },
        {
          id: "cookies",
          heading: "4. Cookies",
          body: (
            <p sx={prose.p}>
              We use one strictly necessary cookie: a session cookie that keeps you signed in. It is
              required for the Service to work, so it is not subject to consent. Your display
              preferences are stored on your account rather than in a cookie. Our audience
              measurement uses no cookie either. We do not use advertising or cross-site tracking
              cookies.
            </p>
          ),
        },
        {
          id: "sharing",
          heading: "5. Who else sees it",
          body: (
            <>
              <p sx={prose.p}>
                We share personal information only with providers who process it on our
                instructions, under contract, and only as far as they need to:
              </p>
              <ul sx={prose.ul}>
                <li>our hosting and storage providers, who run the servers and store uploads;</li>
                <li>Cloudflare, for network protection and bot detection;</li>
                <li>our logging and monitoring provider, which receives our server logs;</li>
                <li>
                  our transactional email provider, for verification, password-reset and group
                  invitation mail;
                </li>
                <li>
                  the push service your browser uses, such as Google, Mozilla, Apple or Microsoft,
                  if and only if you turn on push notifications on a device; the notifications are
                  encrypted so that only that device can read them;
                </li>
                <li>Google and Discord, if and only if you choose to sign in with one of them.</li>
              </ul>
              <p sx={prose.p}>
                Within Taiyō, administrators can see your account details and where you are signed
                in, including the device and IP address of each session, and can sign those sessions
                out. They can also sign in as you for up to an hour, for example to look into a
                problem. Each of those sessions records which administrator opened it.
              </p>
              <p sx={prose.p}>
                We may also disclose information where we are legally required to, or where it is
                necessary to establish or defend legal claims. If Taiyō is ever transferred to
                another operator, information would move with it, and we would tell you first.
              </p>
            </>
          ),
        },
        {
          id: "transfers",
          heading: "6. International transfers",
          body: (
            <p sx={prose.p}>
              Some of our providers operate outside your country. Where personal information leaves
              the UK or the EEA, we rely on an adequacy decision or on the UK Addendum and the EU
              Standard Contractual Clauses, together with additional safeguards where they are
              needed.
            </p>
          ),
        },
        {
          id: "retention",
          heading: "7. How long we keep it",
          body: (
            <>
              <p sx={prose.p}>
                We keep account information for as long as your account exists. When you delete your
                account, your personal information is deleted at once, except where we must keep
                something longer — for example, records of copyright notices, or the security log of
                actions taken on accounts, which keeps your account&rsquo;s ID but not your profile.
              </p>
              <p sx={prose.p}>
                Server logs are kept for a short period, normally no more than 90 days, and then
                deleted. Audience measurement data is deleted after 90 days. Backups roll off on
                their own schedule.
              </p>
              <p sx={prose.p}>
                A copy of your data you request is deleted {config.dataExports.expiryDays} days
                after it is ready.
              </p>
            </>
          ),
        },
        {
          id: "rights",
          heading: "8. Your rights",
          body: (
            <>
              <p sx={prose.p}>
                Depending on where you live, you have some or all of the following rights over your
                personal information:
              </p>
              <ul sx={prose.ul}>
                <li>to know what we hold, and to get a copy of it;</li>
                <li>to have inaccurate information corrected;</li>
                <li>to have information deleted;</li>
                <li>to restrict or object to how we use it;</li>
                <li>to receive it in a portable format;</li>
                <li>to withdraw consent, where we relied on consent.</li>
              </ul>
              <p sx={prose.p}>
                You can download a copy of your data yourself: in{" "}
                <Link search={{ tab: "privacy" }} to="/settings" {...stylex.props(prose.a)}>
                  Settings, under Privacy
                </Link>
                , request your data. A few minutes later you get an email and a notification, and
                you can download a ZIP archive of JSON files with your account, profile, settings,
                library, reading history, lists, ratings, reviews, comments, follows, reports,
                requests, notifications, rewards, purchases and sign-in sessions, along with your
                avatar, banner and comment images. You can request one a day. Passwords, two-factor
                secrets and sign-in tokens are left out, as are reports other people filed about
                you.
              </p>
              <p sx={prose.p}>
                You can also delete your account yourself, from{" "}
                <Link search={{ tab: "account" }} to="/settings" {...stylex.props(prose.a)}>
                  Settings, under Account
                </Link>
                . We email you a link to confirm, and once you do, your account and personal
                information are deleted right away. What you added to the shared catalog for other
                readers — chapters, titles, covers, staff and groups — stays, credited to
                &ldquo;Deleted user&rdquo;, and your comments show as deleted. Owners of a group
                transfer or delete it first.
              </p>
              <p sx={prose.p}>
                For anything else, write to{" "}
                <a href={`mailto:${support}`} sx={prose.a}>
                  {support}
                </a>{" "}
                and we will respond within one month. You also have the right to complain to your
                local data protection authority; in the UK that is the Information
                Commissioner&rsquo;s Office.
              </p>
            </>
          ),
        },
        {
          id: "security",
          heading: "9. Security",
          body: (
            <p sx={prose.p}>
              Traffic is encrypted in transit, passwords are hashed, and access to production
              systems is limited to the people who need it. No service is perfectly secure, so if we
              discover a breach that is likely to put your rights at risk, we will notify you and
              the relevant regulator as the law requires.
            </p>
          ),
        },
        {
          id: "children",
          heading: "10. Children",
          body: (
            <p sx={prose.p}>
              Taiyō is not directed at children under 13, or under 16 in the EEA and the UK. If we
              learn that we hold personal information about a child below the applicable age, we
              will delete it. If you believe a child has given us information, contact us at{" "}
              <a href={`mailto:${support}`} sx={prose.a}>
                {support}
              </a>
              .
            </p>
          ),
        },
        {
          id: "changes",
          heading: "11. Changes to this policy",
          body: (
            <p sx={prose.p}>
              When this policy changes we update the date at the top of the page. If a change
              materially affects how we use your information, we will give notice in the product or
              by email before it takes effect.
            </p>
          ),
        },
        {
          id: "contact",
          heading: "12. Contact",
          body: (
            <LegalContact>
              <p sx={prose.p}>
                Privacy questions, access requests, and deletion requests all go to{" "}
                <a href={`mailto:${support}`} sx={prose.a}>
                  {support}
                </a>
                .
              </p>
            </LegalContact>
          ),
        },
      ]}
    />
  )
}
