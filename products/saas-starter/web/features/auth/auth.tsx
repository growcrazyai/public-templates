"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  useForm,
  type FieldValues,
  type Path,
  type UseFormSetError,
} from "react-hook-form";
import { z } from "zod";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { api, ApiClientError, type PublicSession } from "@/lib/api/client";

import { GuardedRoute, SignOutDialog, useSession } from "./session";

const emailSchema = z.object({ email: z.email("Enter a valid email address") });
const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(200);
const signInSchema = emailSchema.extend({
  password: z.string().min(1, "Enter your password"),
});
const signUpSchema = emailSchema.extend({
  name: z.string().trim().min(1, "Enter your name").max(80),
  password: passwordSchema,
});
const resetSchema = z.object({
  token: z.string().min(8, "Enter the reset token"),
  password: passwordSchema,
});
const verifySchema = z.object({
  token: z.string().min(8, "Enter the verification token"),
});
const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80),
});
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  password: passwordSchema,
});

function setServerErrors<T extends FieldValues>(
  caught: unknown,
  setError: UseFormSetError<T>,
  setMessage: (message: string) => void,
) {
  if (caught instanceof ApiClientError) {
    for (const [field, messages] of Object.entries(caught.fields ?? {})) {
      setError(field as Path<T>, {
        type: "server",
        message: messages[0] ?? "Check this field",
      });
    }
    setMessage(caught.message);
    return;
  }
  setMessage("Something went wrong. Try again.");
}

function AuthFrame({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md py-8">
      <p className="text-accent-strong text-xs font-bold tracking-widest uppercase">
        {eyebrow}
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-3 text-sm leading-6">
        {description}
      </p>
      <div className="border-border bg-surface mt-8 rounded-xl border p-5 md:p-7">
        {children}
      </div>
      {footer ? (
        <div className="text-muted-foreground mt-5 text-center text-sm">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

function FormError({ message }: { message: string | null }) {
  return message ? (
    <p
      role="alert"
      className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-3 text-sm"
    >
      {message}
    </p>
  ) : null;
}

export function SignInForm() {
  const router = useRouter();
  const session = useSession();
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof signInSchema>>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "owner@example.test",
      password: "correct-horse-battery-staple",
    },
  });
  const submit = handleSubmit(async (values) => {
    setMessage(null);
    try {
      const result = await api.signIn(values);
      await session.refresh();
      router.push(result.data.user.activeOrganizationId ? "/overview" : "/organizations");
    } catch (caught) {
      setServerErrors(caught, setError, setMessage);
    }
  });
  return (
    <AuthFrame
      eyebrow="Welcome back"
      title="Sign in"
      description="Open your current workspace, subscription, and shared notes."
      footer={
        <>
          New here?{" "}
          <Link className="text-accent-strong font-semibold" href="/sign-up">
            Create an account
          </Link>
        </>
      }
    >
      <form className="space-y-5" onSubmit={submit} noValidate>
        <div className="field-stack">
          <label htmlFor="sign-in-email">Email</label>
          <Input
            id="sign-in-email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          {errors.email ? (
            <p className="field-error">{errors.email.message}</p>
          ) : null}
        </div>
        <div className="field-stack">
          <div className="flex items-center justify-between">
            <label htmlFor="sign-in-password" className="text-sm font-semibold">
              Password
            </label>
            <Link
              className="text-accent-strong text-sm"
              href="/forgot-password"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="sign-in-password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password ? (
            <p className="field-error">{errors.password.message}</p>
          ) : null}
        </div>
        <FormError message={message} />
        <Button className="w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Signing in" : "Sign in"}
        </Button>
        <p className="text-muted-foreground text-xs leading-5">
          Demo access is prefilled. Use the workspace owner account to explore
          every role-aware action.
        </p>
      </form>
    </AuthFrame>
  );
}

export function SignUpForm() {
  const [complete, setComplete] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
  });
  const submit = handleSubmit(async (values) => {
    setMessage(null);
    try {
      await api.register(values);
      setComplete(true);
    } catch (caught) {
      setServerErrors(caught, setError, setMessage);
    }
  });
  if (complete)
    return (
      <AuthFrame
        eyebrow="One more step"
        title="Check your email"
        description="We created your account. Use the verification token sent through the configured delivery channel to confirm your address."
      >
        <Button asChild className="w-full">
          <Link href="/verify-email">Verify email</Link>
        </Button>
      </AuthFrame>
    );
  return (
    <AuthFrame
      eyebrow="Start free"
      title="Create your account"
      description="Set up your profile now; you can create or join a workspace after verification."
      footer={
        <>
          Already registered?{" "}
          <Link className="text-accent-strong font-semibold" href="/sign-in">
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-5" onSubmit={submit} noValidate>
        <div className="field-stack">
          <label htmlFor="sign-up-name">Name</label>
          <Input id="sign-up-name" autoComplete="name" {...register("name")} />
          {errors.name ? (
            <p className="field-error">{errors.name.message}</p>
          ) : null}
        </div>
        <div className="field-stack">
          <label htmlFor="sign-up-email">Email</label>
          <Input
            id="sign-up-email"
            autoComplete="email"
            {...register("email")}
          />
          {errors.email ? (
            <p className="field-error">{errors.email.message}</p>
          ) : null}
        </div>
        <div className="field-stack">
          <label htmlFor="sign-up-password">Password</label>
          <Input
            id="sign-up-password"
            type="password"
            autoComplete="new-password"
            {...register("password")}
          />
          {errors.password ? (
            <p className="field-error">{errors.password.message}</p>
          ) : (
            <p className="field-help">At least 12 characters.</p>
          )}
        </div>
        <FormError message={message} />
        <Button className="w-full" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Creating account" : "Create account"}
        </Button>
      </form>
    </AuthFrame>
  );
}

export function ForgotPasswordForm() {
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof emailSchema>>({
    resolver: zodResolver(emailSchema),
  });
  const submit = handleSubmit(async ({ email }) => {
    setMessage(null);
    try {
      await api.forgotPassword(email);
      setAccepted(true);
    } catch (caught) {
      setServerErrors(caught, setError, setMessage);
    }
  });
  return (
    <AuthFrame
      eyebrow="Account recovery"
      title="Reset your password"
      description="Enter your email. The confirmation stays the same whether or not an account exists."
    >
      {accepted ? (
        <div className="space-y-4">
          <p className="text-sm leading-6">
            If an account matches that address, a reset token is ready in the
            configured delivery channel. The seeded owner token is prefilled
            below for this exemplar.
          </p>
          <Button asChild className="w-full">
            <Link href="/reset-password">Continue with a token</Link>
          </Button>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={submit}>
          <div className="field-stack">
            <label htmlFor="forgot-email">Email</label>
            <Input
              id="forgot-email"
              autoComplete="email"
              {...register("email")}
            />
            {errors.email ? (
              <p className="field-error">{errors.email.message}</p>
            ) : null}
          </div>
          <FormError message={message} />
          <Button className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Sending instructions" : "Send reset instructions"}
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}

export function ResetPasswordForm() {
  const [complete, setComplete] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      token: "valid-reset-token",
      password: "replacement-passphrase",
    },
  });
  const submit = handleSubmit(async ({ token, password }) => {
    setMessage(null);
    try {
      await api.resetPassword(token, password);
      setComplete(true);
    } catch (caught) {
      setServerErrors(caught, setError, setMessage);
    }
  });
  return (
    <AuthFrame
      eyebrow="Account recovery"
      title="Choose a new password"
      description="Reset tokens are single-use and expire after the recovery window."
    >
      {complete ? (
        <div className="space-y-4">
          <p>Your password has been changed and prior sessions were revoked.</p>
          <Button asChild className="w-full">
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={submit}>
          <div className="field-stack">
            <label htmlFor="reset-token">Reset token</label>
            <Input
              id="reset-token"
              autoComplete="one-time-code"
              {...register("token")}
            />
            {errors.token ? (
              <p className="field-error">{errors.token.message}</p>
            ) : null}
          </div>
          <div className="field-stack">
            <label htmlFor="reset-password">New password</label>
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              {...register("password")}
            />
            {errors.password ? (
              <p className="field-error">{errors.password.message}</p>
            ) : null}
          </div>
          <FormError message={message} />
          <Button className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Updating password" : "Update password"}
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}

export function VerifyEmailForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [resendEmail, setResendEmail] = useState("admin@example.test");
  const [resending, setResending] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof verifySchema>>({
    resolver: zodResolver(verifySchema),
    defaultValues: { token: "valid-verification-token" },
  });
  const submit = handleSubmit(async ({ token }) => {
    setMessage(null);
    try {
      await api.verifyEmail(token);
      setVerified(true);
    } catch (caught) {
      setServerErrors(caught, setError, setMessage);
    }
  });
  async function resend() {
    setResending(true);
    setMessage(null);
    try {
      await api.resendVerification(resendEmail);
      setMessage("If that address needs verification, a fresh token is ready.");
    } catch (caught) {
      setMessage(
        caught instanceof Error ? caught.message : "Could not resend yet.",
      );
    } finally {
      setResending(false);
    }
  }
  return (
    <AuthFrame
      eyebrow="Confirm your address"
      title="Verify email"
      description="Verification unlocks workspace creation, invitations, and billing actions."
    >
      {verified ? (
        <div className="space-y-4">
          <p>Email verified. You can now sign in.</p>
          <Button asChild className="w-full">
            <Link href="/sign-in">Continue to sign in</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <form className="space-y-5" onSubmit={submit}>
            <div className="field-stack">
              <label htmlFor="verify-token">Verification token</label>
              <Input
                id="verify-token"
                autoComplete="one-time-code"
                {...register("token")}
              />
              {errors.token ? (
                <p className="field-error">{errors.token.message}</p>
              ) : null}
            </div>
            <Button className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Verifying" : "Verify email"}
            </Button>
          </form>
          <div className="border-border border-t pt-5">
            <label className="text-sm font-semibold" htmlFor="resend-email">
              Need a new token?
            </label>
            <div className="mt-2 flex gap-2">
              <Input
                id="resend-email"
                type="email"
                value={resendEmail}
                onChange={(event) => setResendEmail(event.target.value)}
              />
              <Button
                disabled={resending}
                onClick={() => void resend()}
                variant="secondary"
              >
                {resending ? "Sending" : "Resend"}
              </Button>
            </div>
          </div>
          <FormError message={message} />
        </div>
      )}
    </AuthFrame>
  );
}

export function ProfileForm() {
  const session = useSession();
  const toast = useToast();
  const [message, setMessage] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    values: { name: session.user?.name ?? "" },
  });
  const submit = handleSubmit(async ({ name }) => {
    setMessage(null);
    try {
      await api.updateProfile(name);
      await session.refresh();
      toast({ title: "Profile updated" });
    } catch (caught) {
      setServerErrors(caught, setError, setMessage);
    }
  });
  return (
    <GuardedRoute>
      <div className="space-y-7">
        <PageHeader
          eyebrow="Account"
          title="Profile"
          description="Update how your name appears to workspace members."
        />
        <form
          className="border-border bg-surface max-w-xl space-y-5 rounded-xl border p-5 md:p-7"
          onSubmit={submit}
        >
          <div className="field-stack">
            <label htmlFor="profile-name">Name</label>
            <Input
              id="profile-name"
              autoComplete="name"
              {...register("name")}
            />
            {errors.name ? (
              <p className="field-error">{errors.name.message}</p>
            ) : null}
          </div>
          <div className="field-stack">
            <label htmlFor="profile-email">Email</label>
            <Input
              id="profile-email"
              disabled
              value={session.user?.email ?? ""}
            />
            <p className="field-help">Verified account identity</p>
          </div>
          <FormError message={message} />
          <Button disabled={isSubmitting}>
            {isSubmitting ? "Saving" : "Save profile"}
          </Button>
        </form>
      </div>
    </GuardedRoute>
  );
}

export function SecurityPanel() {
  const toast = useToast();
  const [sessions, setSessions] = useState<PublicSession[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
  });
  useEffect(() => {
    void api
      .listSessions()
      .then((result) => setSessions(result.data))
      .catch((caught) =>
        setMessage(
          caught instanceof Error ? caught.message : "Could not load sessions.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);
  const submit = handleSubmit(async ({ currentPassword, password }) => {
    setMessage(null);
    try {
      await api.changePassword(currentPassword, password);
      reset();
      toast({
        title: "Password changed",
        description: "Other sessions were revoked.",
      });
      const result = await api.listSessions();
      setSessions(result.data);
    } catch (caught) {
      setServerErrors(caught, setError, setMessage);
    }
  });
  async function revoke(id: string) {
    try {
      await api.revokeSession(id);
      setSessions((current) => current.filter((item) => item.id !== id));
      toast({ title: "Session revoked" });
    } catch (caught) {
      setMessage(
        caught instanceof Error ? caught.message : "Could not revoke session.",
      );
    }
  }
  return (
    <GuardedRoute>
      <div className="space-y-7">
        <PageHeader
          eyebrow="Account"
          title="Security"
          description="Change your password and review every active browser session."
        />
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            className="border-border bg-surface space-y-5 rounded-xl border p-5 md:p-7"
            onSubmit={submit}
          >
            <h2 className="text-lg font-semibold">Change password</h2>
            <div className="field-stack">
              <label htmlFor="current-password">Current password</label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                {...register("currentPassword")}
              />
              {errors.currentPassword ? (
                <p className="field-error">{errors.currentPassword.message}</p>
              ) : null}
            </div>
            <div className="field-stack">
              <label htmlFor="new-password">New password</label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                {...register("password")}
              />
              {errors.password ? (
                <p className="field-error">{errors.password.message}</p>
              ) : null}
            </div>
            <FormError message={message} />
            <Button disabled={isSubmitting}>
              {isSubmitting ? "Updating" : "Change password"}
            </Button>
          </form>
          <section className="border-border bg-surface rounded-xl border p-5 md:p-7">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Active sessions</h2>
              <SignOutDialog />
            </div>
            {loading ? (
              <p className="text-muted-foreground mt-5 text-sm">
                Loading sessions…
              </p>
            ) : (
              <ul className="divide-border mt-5 divide-y">
                {sessions.map((item) => (
                  <li
                    className="flex items-center justify-between gap-4 py-4"
                    key={item.id}
                  >
                    <div>
                      <p className="font-medium">
                        {item.current
                          ? "This browser"
                          : `Session ${item.id.slice(-6)}`}
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs">
                        Expires {new Date(item.expiresAt).toLocaleDateString()}
                      </p>
                    </div>
                    {item.current ? (
                      <span className="text-success text-xs font-semibold">
                        Current
                      </span>
                    ) : (
                      <Button
                        size="compact"
                        variant="secondary"
                        onClick={() => void revoke(item.id)}
                      >
                        Revoke
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </GuardedRoute>
  );
}
