import type { Metadata } from "next";
import Link from "next/link";
import { ThemeSync } from "./theme-sync";

export const metadata: Metadata = {
  title: "Privacy and terms · Wuko AI Chat",
  description:
    "Where your messages go when you chat with Wuko, what stays in your browser, and the rules for using this demo.",
};

const link =
  "underline underline-offset-2 text-teal-700 hover:decoration-2 dark:text-teal-400";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="flex min-h-screen flex-col bg-gray-50 text-gray-700 dark:bg-gray-900 dark:text-gray-300">
      <ThemeSync />
      <div className="mx-auto w-full max-w-2xl space-y-8 p-4 py-10 leading-relaxed">
        <p>
          <Link href="/" className={link}>
            Back to the chat
          </Link>
        </p>

        <header className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
            Privacy and terms
          </h1>
          <p className="text-sm">Last updated December 31, 2026</p>
        </header>

        <p>
          Wuko AI Chat is a personal demo project by Mytruc Nguyen. This page
          says where your messages go, what stays in your browser, and the
          rules for using the chat. By using the chat you agree to what is
          described here.
        </p>

        <Section title="Where your messages go">
          <p>
            When you send a message, it and the earlier messages in the same
            conversation go to this site&apos;s server, which passes them to
            Google&apos;s Gemini API. Gemini writes the reply. This site&apos;s
            server does not save your messages.
          </p>
          <p>
            To stop the chat being abused, the server counts how many messages
            come from each IP address, for up to an hour. That count is held in
            memory only. It is not written anywhere and is not linked to what
            you typed.
          </p>
          <p>
            This demo uses the free tier of the Gemini API. On that tier,
            Google may use what you send and the replies to provide, improve
            and develop its products, and people at Google may read them as
            part of that work. Google&apos;s own{" "}
            <a
              href="https://ai.google.dev/gemini-api/terms"
              target="_blank"
              rel="noreferrer"
              className={link}
            >
              Gemini API terms
            </a>{" "}
            and{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noreferrer"
              className={link}
            >
              privacy policy
            </a>{" "}
            apply to what it receives.
          </p>
          <p>
            <strong className="font-semibold text-gray-900 dark:text-gray-100">
              Do not type personal, confidential or sensitive information into
              the chat.
            </strong>{" "}
            That includes names, addresses, passwords, and health or financial
            details, yours or anyone else&apos;s.
          </p>
        </Section>

        <Section title="What stays in your browser">
          <p>
            Your conversation and your light or dark theme choice are saved in
            your browser&apos;s local storage, so they are still there when you
            come back. They stay on your device. &quot;Clear Chat&quot; deletes
            the conversation, and clearing this site&apos;s data in your
            browser removes both.
          </p>
        </Section>

        <Section title="What this site does not do">
          <p>
            No cookies, no analytics, no advertising and no accounts. The site
            is hosted by Vercel, which may keep standard server logs, such as
            IP address and time of request, to run its service. See
            Vercel&apos;s{" "}
            <a
              href="https://vercel.com/legal/privacy-policy"
              target="_blank"
              rel="noreferrer"
              className={link}
            >
              privacy policy
            </a>
            .
          </p>
        </Section>

        <Section title="Rules for using the chat">
          <ul className="list-disc space-y-2 pl-5">
            <li>You must be 18 or older.</li>
            <li>
              Because it runs on Gemini&apos;s free tier, this demo is not
              offered to people in the European Economic Area, the United
              Kingdom or Switzerland.
            </li>
            <li>
              Replies are written by an AI model. They can be wrong, out of
              date or made up. Do not rely on them for medical, legal,
              financial or safety decisions.
            </li>
            <li>
              Do not use the chat to produce harmful or unlawful content, or to
              get around its safety limits.
            </li>
            <li>
              The chat is provided as it is, with no guarantees, and may change
              or go offline at any time.
            </li>
          </ul>
        </Section>

        <Section title="Questions">
          <p>
            This site keeps nothing about you on its server, so there is
            nothing for me to look up or delete. For anything else, use the
            contact form at{" "}
            <a href="https://www.mytrucnguyen.dev/#contact" className={link}>
              mytrucnguyen.dev
            </a>
            . If this page changes, the date at the top changes with it.
          </p>
        </Section>
      </div>
    </main>
  );
}
