import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ArrowRight, LogIn } from "lucide-react";
import { getGoogleSettings } from "../../lib/auth/google";
import { getSession, workspaceDestination } from "../../lib/auth/session";
import styles from "./sign-in.module.css";

export const metadata: Metadata = { title: "Sign in" };

const errors = {
  access:
    "This Google account does not have access. Try an invited account or contact your workspace administrator.",
  cancelled: "You cancelled sign-in. You can try again below.",
  expired: "Your sign-in request expired. Start again below.",
  provider: "Google sign-in could not be completed. Please try again.",
  setup:
    "Google sign-in is being configured. Contact your workspace administrator for access.",
} as const;

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const query = await searchParams;
  const next = workspaceDestination(query.next);
  if (await getSession()) redirect(next);
  const ready = Boolean(getGoogleSettings());
  const message =
    query.error && Object.hasOwn(errors, query.error)
      ? errors[query.error as keyof typeof errors]
      : undefined;
  const login = "/api/auth/google?" + new URLSearchParams({ next }).toString();
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link
          href="/sign-in"
          aria-label="Hawky.ai Return Intelligence sign in"
          className={styles.wordmark}
        >
          <span className={styles.mark}>
            <Activity size={21} aria-hidden="true" />
          </span>
          <span>
            hawky<span className={styles.dot}>.ai</span>
            <small>Return Intelligence</small>
          </span>
        </Link>
        <a className={styles.login} href={ready ? login : "#sign-in"}>
          Login <ArrowRight size={16} aria-hidden="true" />
        </a>
      </header>
      <main className={styles.main}>
        <div className={styles.tiles} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className={styles.content}>
          <section className={styles.intro} aria-labelledby="product-heading">
            <p className={styles.workspace}>
              <span /> Breltz Bags workspace
            </p>
            <h1 id="product-heading">
              Return
              <br className={styles.break} /> intelligence
              <span className={styles.dot}>.</span>
            </h1>
            <p className={styles.description}>
              See what comes back, trace it to the evidence, and decide what to
              change.
            </p>
          </section>
          <section
            className={styles.card}
            id="sign-in"
            aria-labelledby="sign-in-heading"
            tabIndex={-1}
          >
            <span className={styles.cardIcon}>
              <LogIn size={21} aria-hidden="true" />
            </span>
            <h2 id="sign-in-heading">Sign in to Hawky</h2>
            <p>
              Use your invited Google account to open the Breltz Bags workspace.
            </p>
            {ready ? (
              <a href={login} className={styles.google}>
                <span className={styles.googleMark} aria-hidden="true">
                  G
                </span>
                Continue with Google
                <ArrowRight
                  size={16}
                  className={styles.googleArrow}
                  aria-hidden="true"
                />
              </a>
            ) : (
              <button className={styles.google} type="button" disabled>
                Continue with Google
              </button>
            )}
            {(message || !ready) && (
              <p className={styles.notice} role={message ? "alert" : "status"}>
                {message ?? errors.setup}
              </p>
            )}
          </section>
        </div>
      </main>
      <footer className={styles.footer}>
        Hawky.ai
        <span />
        Breltz Bags
      </footer>
    </div>
  );
}
