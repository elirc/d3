export default function AuthErrorPage() {
  return (
    <main className="panel p-6 max-w-md">
      <h1 className="text-2xl font-bold">Authentication failed</h1>
      <p className="mt-2 text-sm text-slate-300">
        The sign-in link may be expired or invalid. Check your email provider and retry.
      </p>
    </main>
  );
}
