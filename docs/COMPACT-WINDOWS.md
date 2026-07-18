# Compact on Windows (why it failed + how to fix)

## What went wrong in your terminal

```text
bash: $'\302\226\302\226curl': command not found
```

Those `\302\226` bytes are **invisible characters** from copy-paste (not normal spaces).
Bash tried to run a command that looked like `curl` but wasn’t.

**Fix:** type the commands yourself, or paste into Notepad first and re-copy as plain text.

Also you had a typo risk: `cucurl` — it must be exactly `curl`.

---

## Second blocker (the real one)

Even with a clean curl, the installer said:

```text
ERROR: there isn't a download for your platform x86_64-pc-windows-gnu
```

**Compact has no native Windows binary.** Official docs: Linux / macOS only; on Windows use **WSL**.

Git Bash (MINGW64) will always fail for Compact.

---

## Path that works: WSL Ubuntu

### 1. Install WSL (PowerShell **as Administrator**)

```powershell
wsl --install -d Ubuntu
```

Reboot if Windows asks. Open **Ubuntu** from the Start menu, create a Linux username/password.

### 2. Inside Ubuntu, install Compact (type by hand)

```bash
curl --proto '=https' --tlsv1.2 -LsSf https://github.com/midnightntwrk/compact/releases/latest/download/compact-installer.sh | sh
```

Then:

```bash
echo 'export PATH="$HOME/.compact/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
compact update
compact --version
```

### 3. Compile Kryptos vault

```bash
cd /mnt/c/Users/HP/Work/projects/kryptos
# Node: use nvm or install node in WSL if needed
npm install
npm run compact
npm run sync:assets
```

### 4. Run the app (Windows or WSL)

```bash
# from the same project folder
npm run dev
```

### 5. Deploy (browser — needs your wallet)

1. Install [1AM](https://1am.dev), network **preprod**, fund faucet if needed  
2. Open http://localhost:3000/vault  
3. **Connect 1AM** → **Deploy vault contract**  

Nobody can deploy *for* you without your wallet keys. Compile is the machine step; **Deploy** is your click with 1AM.

---

## What I (the agent) can / cannot do on your PC

| Step | Status |
|------|--------|
| Fix copy-paste curl | Explained |
| Install Compact on pure Windows Git Bash | **Impossible** (no binary) |
| Install WSL | Needs **Admin** + your reboot/login |
| Compile after Compact exists in WSL | Yes |
| Deploy on-chain | You + 1AM in browser |

---

## Grok 4.5 note

Using **Grok Build / Grok 4.5 as the coding agent** is separate from the **Kryptos chat model**.

- Agent (me): Grok in this IDE  
- App chat: needs an **API key** in Settings → xAI Grok / Groq / Gemini  

For Grok in the app: [console.x.ai](https://console.x.ai) → API key → Settings → provider **xAI Grok**.
