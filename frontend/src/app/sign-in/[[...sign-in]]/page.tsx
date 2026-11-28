import { SignIn, SignOutButton } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ArrowRight, LogIn } from "lucide-react";
import {
  getWorkspaceAuth,
  workspaceDestination,
} from "../../../lib/auth/session";
import styles from "../sign-in.module.css";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const query = await searchParams;
  const next = workspaceDestination(query.next);
  const identity = await getWorkspaceAuth();
  if (identity.status === "member") redirect(next);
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
        <a className={styles.login} href="#sign-in">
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
            <p>Use your invited account to open the Breltz Bags workspace.</p>
            {identity.status === "guest" && (
              <div className={styles.clerk}>
                <SignIn
                  path="/sign-in"
                  routing="path"
                  forceRedirectUrl={next}
                  appearance={{
                    variables: { colorPrimary: "#24201d", borderRadius: "8px" },
                    elements: {
                      rootBox: "w-full",
                      cardBox: "w-full shadow-none",
                      header: "hidden",
                    },
                  }}
                />
              </div>
            )}
            {identity.status === "denied" && (
              <>
                <p className={styles.notice} role="alert">
                  This account does not have workspace access. Try the address
                  you were invited with.
                </p>
                <SignOutButton redirectUrl="/sign-in">
                  <button type="button" className={styles.login}>
                    Use another account
                  </button>
                </SignOutButton>
              </>
            )}
            {identity.status === "unconfigured" && (
              <p className={styles.notice} role="status">
                Sign-in setup is pending. Contact your workspace administrator
                for access.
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
