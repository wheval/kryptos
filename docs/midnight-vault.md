# Midnight memory vault and dashboard

The hackathon version of Kryptos also stores sensitive context in a private vault on the Midnight Network, using zero-knowledge proofs, so it can be reused without being exposed to the chain or the AI. This part is separate from the browser extension, which works without it.

## Deployed contract

The Private Memory Vault contract is deployed on the **Midnight Preprod** network:

`7f0cf7519bae10d52d26311784ac512256a9d12d7ded2cf3ad62704704bfa40f`

You can deploy your own vault instance by connecting the 1AM wallet and clicking **Deploy vault** in the dashboard.

## Run the dashboard

```bash
npm install
npm run dev
```

The dashboard runs at http://localhost:3000. It holds the profiles ("Ciphers"), the vault and an optional test chat.

API keys for the test chat live in `.env` (server only, see `.env.example`). `LLM_PROVIDER=xai` or `groq` works better than Gemini, whose free tier often returns 429 errors.

## Install the Compact compiler

**Git Bash, WSL, macOS or Linux:**

```bash
curl --proto '=https' --tlsv1.2 -LsSf \
  https://github.com/midnightntwrk/compact/releases/latest/download/compact-installer.sh | sh

# refresh PATH (adjust for your shell)
export PATH="$HOME/.compact/bin:$PATH"
# or: source ~/.bashrc / ~/.zshrc

compact update
compact --version
```

**Windows:** use WSL or Git Bash for the installer above. See [COMPACT-WINDOWS.md](COMPACT-WINDOWS.md).

Then compile the contract and start the app:

```bash
npm run compact
npm run sync:assets
npm run dev
```

In the app: Vault, then Connect 1AM (preprod), then Deploy vault.

Also see the [Midnight docs](https://docs.midnight.network) and the [1AM wallet](https://1am.dev).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | App at http://localhost:3000 |
| `npm test` | Unit tests for the redaction rules |
| `npm run compact` | Compile the Compact contract (needs the `compact` CLI) |
| `npm run sync:assets` | Copy ZK keys to `public/zk/kryptos-vault` |
