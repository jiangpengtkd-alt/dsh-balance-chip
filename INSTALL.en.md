# Install & platform support

> This is not the only entry point — in the same directory: [QUICKSTART.en.md](./QUICKSTART.en.md) (getting started, what each number means).
> Technical details (data sources, pricing rules, implementation notes): [README.en.md](./README.en.md);
> version history: [CHANGELOG.md](./CHANGELOG.md). Chinese originals: [INSTALL.md](./INSTALL.md), [README.md](./README.md).

## 1. Requirements

| Item | Requirement | Why |
|---|---|---|
| **DSH Desktop** | installed and starts normally | the plugin runs inside it |
| **Node** | **≥ 22.15.0** | host uses `node:zlib`'s `zstdDecompressSync` to decompress session logs (Node 22.15.0+) |

> DSH Desktop **bundles** Node (measured 24.18.1), so a normal DSH install does not need a separate Node.
> This requirement only matters when you run the `tools/` test scripts with an external Node.

## 2. Platform support

**The plugin is plain JavaScript — the same code runs on Windows / macOS / Linux.**

> Earlier versions claimed "macOS ❌ no official macOS build" — **that was wrong**; it is quoted here only as a corrected conclusion.
> The claim was based on the build metadata of this machine's install, which describes **one machine**, not the official platform list.
> A macOS build exists and has been tested.

| Platform | Status | Verified combination |
|---|---|---|
| **Windows x64** | ✅ tested | win32-x64 + DSH 0.2.0-rc.2 / 0.2.1-rc.3 (Node 24.18.1) |
| **macOS arm64** | ✅ tested | darwin-arm64 + DSH 0.2.0-rc.2 (Node 24.18.1) |
| macOS x64 | expected to work | same code, not separately verified |
| Linux | expected to work | same code, not separately verified |

To check which platform your DSH is, read `resources/app.asar` → `dsh/desktop-runtime.json`:

```json
{ "platform": "darwin", "arch": "arm64", "release": { "version": "0.2.0-rc.2", "nodeVersion": "24.18.1" } }
```

`platform` is `win32` on Windows, `darwin` on macOS and `linux` on Linux.

### The plugin itself is cross-platform

Because it:

- is plain JavaScript with **no native modules** (no `.node` binaries)
- has **no install / postinstall scripts** and no build step
- has no `process.platform` / `win32` / drive-letter / backslash platform checks
- builds its only file path via `path.join(os.homedir(), ".dsh")` — `/Users/<you>/.dsh` on macOS, `/home/<you>/.dsh` on Linux
- uses the POSIX relative path `./cordis.patch.yml` in `cordis.patch.yml`
- runs its client half in the browser, independent of the OS
- ships the holiday table as static data; at runtime it **does not call any external API**

---

## 2. Install (ordered by convenience)

### Option 1: install from the tarball — recommended, works offline

Copy the `.tgz` to the target machine (USB stick, cloud drive, `scp`, AirDrop — anything) and run **on the target machine**:

**Windows (PowerShell)**

```powershell
dsh plugin --profile desktop add "C:\path\dsh-balance-chip-<version>.tgz"
```

**macOS / Linux (bash / zsh)**

```bash
dsh plugin --profile desktop add ~/Downloads/dsh-balance-chip-<version>.tgz
```

> This command has been tested on macOS (darwin-arm64).

> Tip: quote the path if it contains spaces; `~` is not expanded inside quotes — use the full path or
> `"$HOME/Downloads/..."`.

After installing, **restart DSH**. No network access is needed.

### ⚠️ Pitfall: installing directly from the repo's `releases/`

If you installed with `dsh plugin add ./releases/dsh-balance-chip-<version>.tgz`, the profile records
**that path**. `releases/` keeps **only the current version** (the pack script removes old artifacts),
so after the next `git pull` deletes the old tgz, pnpm fails with ENOENT while resolving existing dependencies:

```
[ENOENT] no such file or directory, open '…/releases/dsh-balance-chip-0.10.5.tgz'
dsh: plugin command failed    [exit=254]
```

**Result: even the new version can't be installed**, because resolution of the old dependency fails first.

**Do this instead**: copy the tgz to a location that does not change with `git pull` before installing:

```bash
cp releases/dsh-balance-chip-<version>.tgz ~/.dsh/plugins/
dsh plugin --profile desktop add ~/.dsh/plugins/dsh-balance-chip-<version>.tgz
```

**Already hit the problem? Recover in two steps:**

```bash
dsh plugin --profile desktop remove dsh-balance-chip   # remove the dangling dependency
dsh plugin --profile desktop add <stable path of the new tgz>   # install again
```

> Side note: `remove` also removes the entry from the profile's `dsh.profile.bundles`, and `add` adds it back —
> both steps are symmetric; no manual config editing needed.

### Option 2: copy the directory + one command — for hacking on the code

`add` accepts a local directory; DSH creates a link to it in the profile, so
**code changes take effect after a restart**, without reinstalling.

**Windows**

```powershell
# copy the whole plugin directory to the target machine, e.g. D:\plugins\dsh-balance-chip
dsh plugin --profile desktop add "D:\plugins\dsh-balance-chip"
```

**macOS / Linux**

```bash
# e.g. ~/dsh-plugins/dsh-balance-chip
dsh plugin --profile desktop add ~/dsh-plugins/dsh-balance-chip
```

### Option 3: download from GitHub Releases — easiest for sharing

Every release attaches `dsh-balance-chip-<version>.tgz` to
[Releases](https://github.com/jiangpengtkd-alt/dsh-balance-chip/releases).
Download it and `add` it directly; installing needs no network and no account:

```bash
dsh plugin --profile desktop add <download path>/dsh-balance-chip-<version>.tgz
```

> **This plugin is not published on npm.** Installation is always via the tarball (repo `releases/` or GitHub Releases),
> so there is no "package name taken", no npm account and no registry access issue.

### Verify the package (recommended)

Every release ships `SHA256SUMS.txt`. Check it matches the value on the release page before installing:

```powershell
# Windows
Get-FileHash .\dsh-balance-chip-<version>.tgz -Algorithm SHA256
```

```bash
# macOS / Linux
sha256sum dsh-balance-chip-<version>.tgz
```

**Only download from this repository's Releases.** The plugin reads the local `~/.dsh/.credentials.yaml`
for the fallback balance query: **with the default configuration** credentials are sent only to
`api.deepseek.com`; **modified copies carry no such guarantee** — that is exactly why you should verify the hash.

> ⚠️ **Exception**: `baseURL` is configurable in the profile. If you change it, the fallback query sends your
> API key to **that address**. The guarantee above holds only for the default value.

---

## 3. About `--profile`

`desktop` is a profile name, **not a fixed value**. The real name is a directory under `~/.dsh/profiles/`:

```bash
ls ~/.dsh/profiles          # macOS / Linux
dir %USERPROFILE%\.dsh\profiles   # Windows
```

If you use another name, replace `desktop` in the commands. Installing into the wrong profile does not error,
but you will not see anything after restarting.

---

## 4. How to confirm after installing

After restarting DSH, a chip with colored dots should appear **in the row below the composer** (to the right of the context meter):

```
◉ ¥569.37 · ¥0.016 · ¥7.62
   ↑balance  ↑this turn  ↑session total
```

Checklist:

1. **Position** — right of the context meter, on the same row as the other stats chips
2. **Font size** — must match the "context %" and the other chips **exactly**
3. **Three labels** — `Balance ¥… · Session total ¥… · Turn cost ¥…`.
   The three numbers differ: balance is the account snapshot; **session total** is the cumulative cost of this session;
   **turn cost** is what your current message has cost so far.
   **All three slots are always present**: when the turn value cannot be computed yet it shows `—` (never disappears)
4. **Dot colors** — balance ≥100 green · 20–99 yellow · 1–19 red · other gray
5. **Click** — opens the details panel (total balance / topped-up balance / granted balance / average per turn /
   session tokens and cache share / today's tokens / unit price; bottom row: "↻ Refresh now" + "Current period: off-peak/peak")
6. **Close** — click outside or press Esc

---

## 5. Not showing up?

### 1) You see a "third-party plugin failed to load" recovery prompt

Click it to recover. **Note: this backs up and resets your profile's `cordis.patch.yml`**
(your custom settings are lost and the plugin list resets to the template). After recovery, restore the backup:

```bash
ls ~/.dsh/profiles/<profile>/cordis.patch.yml.bak-*
# copy the one you need back to cordis.patch.yml, then restart DSH
```

### 2) No recovery prompt, but the plugin is not shown

Check in order:

| Check | How |
|---|---|
| DSH version matches | developed on `0.2.0-rc.2` and re-checked on `0.2.1-rc.3`; host API changes may need adaptation — see "Implementation notes" in the README |
| Profile name correct | see section 3 above |
| Account logged in | balance comes from the `deepseekAccount` service; when logged out the chip shows "balance not configured" or "balance unavailable" |
| Installed into another profile | `dsh plugin --profile <name> list` |

> **Why no `engines.dsh` / `peerDependencies`**: DSH is still in RC; semver's pre-release rules make ranges like
> `>=0.2.0-rc.2` **not match** `0.2.1-rc.x` (measured: `satisfies('0.2.1-rc.3', '>=0.2.0-rc.2')` is `false`).
> If declared, the host would mark the plugin "incompatible" and refuse to load it at startup — much worse than not declaring.
> Version compatibility is tracked in this document and the README's tested table; a gate could only pin exact versions,
> which would break on every host upgrade.

### 3) Balance shows but costs do not

Costs need **token usage in the current session**. For the first few seconds of a new session the host may not have it yet;
the client retries quickly (3 second interval) and usually fills in within seconds — by design, not a bug.

---

## 6. Uninstall

```bash
dsh plugin --profile desktop remove dsh-balance-chip
```

Then restart DSH. If installed via Option 2, delete the directory you copied as well.
