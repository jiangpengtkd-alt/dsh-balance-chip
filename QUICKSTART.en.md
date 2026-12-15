# dsh-balance-chip — Quick start

A DSH (DeepSeek Harness) Web GUI plugin: shows **balance** and **cost** in the row below the composer; click to expand details.

```
Chip (live):    ◉ Balance ¥548.68   ● Session total ¥19.33   ● Turn cost ¥0.054   Off-peak

Panel (details): [wallet icon] Total balance ¥554.13         Today's spend ¥1.842
                  ─────────────────────────────────────────────
                  Topped-up balance                       ¥554.13
                  Granted balance (spent first)            ¥12.34
                  Average per turn                 ¥0.158 · 84 turns
                  Session tokens                            433M
                  Cache-hit tokens                    431M (99.4%)
                  Today's tokens                           12.9M
                  Unit price (¥ per 1M tokens)  hit 0.02 · miss 1 · output 4
                  ─────────────────────────────────────────────
                  ↻ Refresh now           Current period: Off-peak
```

**The two views have different jobs**: the chip is for live values, the panel for totals.

---

## 1. Requirements

| Item | Requirement | Why |
|---|---|---|
| **DSH Desktop** | installed and starts normally | the plugin runs inside it |
| **Node** | **≥ 22.15.0** | host uses `node:zlib`'s `zstdDecompressSync` to decompress session logs; requires Node 22.15.0+ |
| Network | **not needed** to install | see "Does it use the network?" below |

> DSH Desktop **bundles** Node (measured 24.18.1), so a normal DSH install does not need a separate Node —
> the requirement only applies when you run the plugin's test scripts with an external Node.

**Platform**: the plugin is plain JavaScript; the **same code** runs on Windows / macOS / Linux.
To check your DSH platform, read `resources/app.asar` → `dsh/desktop-runtime.json`:

```json
{ "platform": "darwin", "arch": "arm64", "release": { "version": "0.2.0-rc.2", "nodeVersion": "24.18.1" } }
```

Tested combinations: **darwin-arm64 + DSH 0.2.0-rc.2** (macOS), **win32-x64 + DSH 0.2.0-rc.2 / 0.2.1-rc.3** (Windows).

---

## 2. Install

**Windows (PowerShell)**

```powershell
dsh plugin --profile desktop add "C:\path\dsh-balance-chip-<version>.tgz"
```

**macOS / Linux (bash / zsh)**

```bash
dsh plugin --profile desktop add ~/Downloads/dsh-balance-chip-<version>.tgz
```

After installing, **restart DSH**. `desktop` is a profile name — the real name is a directory under `~/.dsh/profiles/`.

You can also install from a directory (no packing): `dsh plugin --profile desktop add <extracted dsh-balance-chip-<version> directory>`.

---

## 3. Confirm after installing

1. **Position** — right of the context meter, on the same row as the other stats chips
2. **Chip font size** — identical to the neighboring native chips
3. **Three indicator blocks** — same size (5px rounded squares); green / blue / light purple
4. **Between segments** — whitespace only, **no `·` or other separator character**
5. **Click the panel** — header "icon + balance + amount", "Today's spend" on the right, a thin divider below
6. **Panel font size / line height / padding** — match the native stats popup (12px / 18px / 16px)
7. **Panel font weight** — header slightly bolder (500), body lighter (400)
8. **Panel colors** — body values are as dim as labels (that is how the official UI does it); right alignment separates them
9. **Send a message** — "Turn cost" should show an amount within 2 seconds and tick upward

**If it does not appear**: if a "third-party plugin failed to load" recovery prompt pops up, click it to recover.
Note that this **backs up and resets** the profile's `cordis.patch.yml`; afterwards restore
`~/.dsh/profiles/<profile>/cordis.patch.yml.bak-*`.

**To check the plugin itself** (**no DSH needed**, requires Node ≥ 22.15.0):

```bash
cd <plugin directory>
node tools/selftest.mjs         # 112 items  host end-to-end (balance, pricing, loopback check, turn baseline)
node tools/render-test.mjs .    # 152 items  rendering (money precision, label pairing, chip visibility, tier segment, panel)
node tools/heartbeat-test.mjs . #   6 items  heartbeat independent of component, pacing
node tools/refresh-test.mjs .   #  13 items  "Refresh now" queueing and re-issue
node tools/gen-preview.mjs      #  30 items  preview page self-check
```

Exit code 0 means all pass.

---

## 4. What each number means

### The three numbers on the chip

Ordered by rate of change (slowest first); the most active is on the right. **All three slots are always present**;
when a value cannot be computed it shows `—` (never disappears, or the numbers would jump sideways):

| Number | Meaning | Refresh |
|---|---|---|
| **Total balance** | available account total = **topped-up balance + granted balance** (snapshot). Open the panel for the breakdown | 15s |
| **Session total** | cost of this session from creation to now | 15s |
| **Turn cost** | **what this message has cost** — from send to now | **2s** |

When no turn is in progress, "Turn cost" shows the previous turn's value (with no suffix label).

### The pricing period at the end of the chip

After the three numbers comes a **period**: `Off-peak` / `Peak` / `Holiday`.

| Display | Meaning |
|---|---|
| `Off-peak` | billed at the off-peak rate (half the peak rate) |
| `Peak` | weekdays 9–12 / 14–18, unit price doubled — seeing it explains why this turn was expensive |
| `Holiday` | Chinese statutory holiday: official rules bill the **whole day off-peak**, so it is actually "cheap"; shown separately so you know the plugin recognized the holiday |
| `—` | no data yet. **This segment is never omitted** — omitting it changes chip width at period boundaries and shifts the elements to the right |

It decides whether the unit price is 1× or 2×, so it is always shown on the chip without opening the panel.

### Rows in the panel

| Position | Meaning |
|---|---|
| **Title "Total balance"** | available account total = paid + granted. Same number as on the chip |
| **First row "Topped-up balance"** | topped-up balance (excluding granted) |
| **Header "Today's spend"** | **all sessions today combined** (from Beijing-time midnight) |
| **Second row "Granted balance (spent first)"** | the account's **second wallet**: the granted part that expires. **Official rule: when both exist, granted is deducted first** — hence "spent first". Shows `—` when there is no grant |
| **Average per turn** | session total ÷ official turn count — average cost per message |
| **Session tokens** | total tokens of this session from creation to now |
| **Cache-hit tokens** | the **cache-read** part of the total above; the parentheses show the share |
| **Today's tokens** | same interval as "Today's spend" |
| **Unit price** | the current period's rate (peak/off-peak, dynamic) |
| **Footer "Current period"** | right-aligned on the same row as "↻ Refresh now": `Off-peak` (green) or `Peak` (orange), conclusion only |

> When statutory-holiday data for the year is missing, the panel adds a "Holiday data" warning row; when complete it is hidden.

> **Why cache hits can be 99%**: every step re-reads the whole context, and those re-reads all hit the cache.
> A 24% context (~220K) over a 10-step turn is 2.2M cache reads — and that turn may cost only ¥0.3.
> This row explains **why 800M tokens only cost a few dozen yuan**.

> ⚠️ **The same number never appears in two places**. Balance and today's spend are in the header;
> session total and turn cost are on the chip; panel body only holds **derived** metrics.
> A number appearing twice with different refresh rates makes it hard to tell which is right.

### The unit price is dynamic

| Period | Cache hit | Cache miss | Output |
|---|---|---|---|
| **Off-peak** | 0.02 | 1 | 4 |
| **Peak** | 0.04 | 2 | 8 |

(Above: CNY per 1M tokens for `deepseek-flash`. **USD accounts** use the official English price table
instead — 0.003 / 0.15 / 0.6 off-peak, doubled at peak — selected by the wallet's `currency`.)

Peak = **Beijing time Monday–Friday (excluding statutory holidays) 9:00–12:00 and 14:00–18:00**.

> ⚠️ The unit-price row shows **the current period's rate, not the historical average**.
> Session and turn estimates use event times (UTC+8) and check all four token counts against the host. While history is unavailable or counts differ, the panel flags a current-rate estimate. The official bill takes precedence. Language does not change wallet currency.

"Current period" only shows the **conclusion** word, without the reasoning (the rules are in the README):

| Display | Meaning |
|---|---|
| `Peak` (orange) | in peak: weekdays 9-12 / 14-18 |
| `Off-peak` (green) | everything else: weekends, statutory holidays all day, weekday non-peak hours |

> The reasoning is no longer written in the panel (users found it too verbose). When data for the year is
> missing, the panel adds a "Holiday data" warning row — see the next section.

---

## 5. Annual maintenance: holiday table

`lib/holidays.js` contains the statutory holiday table (currently **2026, 2027**).
The State Council usually publishes next year's schedule around November each year; it needs updating then,
otherwise every statutory holiday of the next year is billed as a "weekday peak" (about 2× the off-peak rate).

**There is a UI hint for this**: when the year is missing, the panel adds a row
"Holiday data" row with "No holiday data for this year · estimates may be too high" — shown only when data is missing, hidden when complete.
More reliably, update once each November. The file header has the generation command.

---

## 6. Does it use the network?

**The primary path does not**: the balance is read through the **local** DSH account service
(`ctx.deepseekAccount.getBalance`); costs are computed from local session logs and session projections.
The goal is to **call no external API**.

**One fallback path does**: when the account service is unavailable (not logged in, or the service errors),
the plugin falls back to the API key path and sends one request to **`api.deepseek.com/user/balance`**
with the locally configured API key (sources in order: the credentials seam → the `DEEPSEEK_API_KEY` env var →
`~/.dsh/.credentials.yaml`).

| Case | Network? | Notes |
|---|---|---|
| Account service available (normal) | **No** | all data comes from the local machine |
| Account service unavailable | **Yes** | one balance query to `api.deepseek.com`, sending the existing local API key |

**With the default configuration**, credentials are not sent anywhere except `api.deepseek.com`, and are not written
to logs or response bodies (the response only returns the source name, e.g. `file:.credentials.yaml`).

> ⚠️ **Exception**: `baseURL` is configurable in the profile. If you change it, the fallback query sends your
> API key to **that address**. This guarantee holds only for the default value.

---

## 7. Uninstall

```bash
dsh plugin --profile desktop remove dsh-balance-chip
```

Then restart DSH.

---

## 8. What is in the package

The package is a single `.tgz` (npm-standard tar); extracted it is a `package/` directory matching the repository root:

| Path | Notes |
|---|---|
| `lib/` | plugin source: `client.js` (browser side), `index.js` (host side), `holidays.js` |
| `README.md` / `README.en.md` | technical docs: data sources and definitions, pricing rules, implementation notes, known limits |
| `INSTALL.md` / `INSTALL.en.md` | install and platform support (with troubleshooting) |
| `QUICKSTART.md` / `QUICKSTART.en.md` | this document: what each number means |
| `CHANGELOG.md` | full version history |
| `docs/preview.html` | style preview (generated from source by `tools/gen-preview.mjs`) |
| `docs/screenshot-*.png` | two screenshots from a real session |
| `tools/` | five test suites + the pack script `pack-release.mjs` |

> **Only the tgz artifact is published.** There used to be a zip with all the docs, but `dsh plugin add xxx.zip`
> fails with `ERR_PNPM_NOT_PACKAGE_DIRECTORY` (it is not a directory), and two files side by side on the download page
> guarantee someone clicks the wrong one — so the whole zip chain is gone. Read docs on GitHub instead; that is more comfortable
> than digging in an archive.
