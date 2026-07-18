import Link from "next/link";

export default function HomePage() {
  return (
    <div className="hero">
      <p className="tagline">κρυπτός · hidden</p>
      <h1>Kryptos</h1>
      <p>
        What stays hidden stays yours. A customizable privacy layer for AI tools —
        conceal env secrets and customer data <em>your</em> way, keep private memory
        anchored on Midnight, and prove ownership with zero-knowledge.
      </p>

      <div className="row" style={{ marginTop: "1.25rem" }}>
        <Link className="btn primary" href="/chat">
          Open protected chat
        </Link>
        <Link className="btn" href="/profiles">
          Cipher profiles
        </Link>
        <Link className="btn" href="/vault">
          Memory vault
        </Link>
      </div>

      <div className="trust">
        <div>
          <strong>Local</strong>
          Conceal engine · drafts · keys
        </div>
        <div>
          <strong>Model sees</strong>
          Only cleaned prompt (residual risk)
        </div>
        <div>
          <strong>Midnight</strong>
          Commitments · ownership proofs
        </div>
      </div>

      <div className="card">
        <h2>Hackathon demo path</h2>
        <ol className="clean">
          <li>Pick the Developer cipher profile</li>
          <li>Paste a prompt with fake `.env` + email</li>
          <li>Review cryptonyms → send (Mock LLM works offline)</li>
          <li>Save a note to the vault → inject into the next chat</li>
          <li>Prove ownership (mock ZK until live Compact deploy)</li>
        </ol>
      </div>

      <div className="card">
        <h3>Built for MLH Midnight — AI Track</h3>
        <p className="muted">
          Process sensitive data without exposing the underlying secrets. Not full
          confidential inference — practical concealment + user-owned memory +
          attestations on Midnight.
        </p>
      </div>
    </div>
  );
}
