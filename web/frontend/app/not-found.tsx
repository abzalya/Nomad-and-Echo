import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <main className="panel">
        <h1>There is no page here</h1>
        <p>
          <Link href="/">Play Nomad or Echo</Link>
        </p>
      </main>
    </div>
  );
}
