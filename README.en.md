# DSH Balance & Cost Monitor

[![tests](https://github.com/jiangpengtkd-alt/dsh-balance-chip/actions/workflows/tests.yml/badge.svg)](https://github.com/jiangpengtkd-alt/dsh-balance-chip/actions/workflows/tests.yml)
[![No Anthropic](https://img.shields.io/badge/No-Anthropic-C62828)](LICENSE)
[![node](https://img.shields.io/badge/node-%E2%89%A522.15.0-informational.svg)](./INSTALL.en.md)

[中文说明](./README.md)

A plugin for DeepSeek Harness (DSH).

The official UI tells you how many tokens you used, but not what they cost.
Install this plugin and the area below the input box shows your account
balance, what the current session has cost, and what your last message cost.
Click it to see today's total spend and whether you are currently in
peak or off-peak pricing.

![Chip: this plugin on the right, the three stock chips on the left, same row, same size, same baseline](docs/screenshot-chip.png)

## Why install it

- The three stock chips show turns, token counts, and context usage — no amounts
- Figuring out today's spend means multiplying token counts by unit prices yourself
- Official pricing doubles during peak hours, but the UI never shows which period you are in

## Install

1. Download the latest `dsh-balance-chip-<version>.tgz` from
   [Releases](https://github.com/jiangpengtkd-alt/dsh-balance-chip/releases)
2. Run `dsh plugin --profile desktop add dsh-balance-chip-<version>.tgz`
3. Restart DSH

No network access or account is needed to install. Once installed, clicking
the chip opens this panel:

![Panel: total balance and breakdown, today's spend, per-turn average, cache hit rate, live unit price, current pricing period](docs/screenshot-panel.png)

The two screenshots above show the Chinese UI. The English UI (switch under
DSH **Settings → General → Language**; amounts follow the account wallet's
currency — CNY account shown) looks like this:

![English UI: chip and panel (CNY account)](docs/screenshot-en.png)

## The three numbers on the chip

Session and turn estimates use event times (UTC+8) and check all four token counts against the host. While history is unavailable or counts differ, the panel flags a current-rate estimate. The official bill takes precedence. Language does not change wallet currency. [Wallet demos](docs/wallet-preview.html) (download and open locally).

Left to right: balance, current session total, and current turn cost. They
update at increasing frequency, so the rightmost number moves the most.

All three slots are always present; when a value cannot be computed it shows
`—` instead of disappearing, so the numbers never jump sideways.

| Number | What it is | Where it comes from |
|---|---|---|
| **Total balance** | Available account total = topped-up balance + granted balance | Snapshot value; also the panel title, with the breakdown below it |
| **Session total** | Cost of this session from creation to now | Official `tokenUsage.totals` |
| **Current turn** | **What your current message costs**, from send to now | per-turn events, with a totals-difference fallback, updated live, stops when the reply finishes |

At the far right is the pricing period: off-peak / peak / holiday. It decides
whether the unit price is 1× or 2×, so seeing "peak" explains why a turn
cost more. Chinese statutory holidays are billed off-peak all day per official
rules, but still displayed as "holiday" so you don't think the plugin missed
the holiday and billed you at weekday rates.

## Details

- **Fast**: balance and session total refresh every 15s, current turn every
  2s, so you can watch the number grow while a reply streams in
- **More in the panel**: today's spend, per-turn average, cache hit rate, and
  current unit price. Today's spend is computed by scanning **all** of
  today's session logs, not just the current session
- **Zero dependencies**: plain JavaScript, no native modules, no
  install/postinstall scripts; read-only on disk at runtime
  - **Offline by default**: balance comes from the local account service. Only
    when that is unavailable does it fall back to `api.deepseek.com` — see the
    security boundary in the [Chinese README](./README.md)
  - **Bilingual**: UI copy and the plugin-manager title/description follow the
    DSH language setting (Settings → General → Language); the first run uses
    the browser language
  - **UTC+8 pricing period**: peak/off-peak follows Beijing time and the panel
    footer marks `(UTC+8)`
  - **CNY / USD accounts**: the official price table and currency symbol follow
    the wallet's `currency` (no exchange-rate conversion)

`desktop` is a profile name; substitute your own. Full installation and
troubleshooting instructions are in [INSTALL.en.md](./INSTALL.en.md) (Chinese: [INSTALL.md](./INSTALL.md));
the number-by-number tour is in [QUICKSTART.en.md](./QUICKSTART.en.md).

This plugin is not published on npm; installation is via the release tgz and
requires no account.

To preview without installing: clone the repo, run
`node tools/gen-preview.mjs`, and open `docs/preview.html` — it renders the
stock chips and this plugin side by side for direct comparison.

## Security boundary and download source

**Only download installers from this repository's
[Releases](https://github.com/jiangpengtkd-alt/dsh-balance-chip/releases).**

The plugin reads the local `~/.dsh/.credentials.yaml` for the fallback balance
query to `api.deepseek.com/user/balance` when the account service is
unavailable. **With the default configuration**, credentials are sent only to
`api.deepseek.com`: never logged, never returned to the browser, never sent
to any third party.

⚠️ **Two exceptions, stated plainly:**

1. **`baseURL` is configurable** (see the configuration section in the
   Chinese README). If you change it, the fallback path sends your API key to
   **that address** — the guarantee above holds only for the default value.
2. **Modified copies** (forks, repackages, third-party file hosts) carry no
   guarantee — which is why you should verify the SHA256.

Each release includes `SHA256SUMS.txt` so you can verify downloads yourself.

## Maintenance

Actively maintained by the primary author: 313 offline tests, CI on every
push, mutation-testing assertions, and two rounds of external independent
audits with all 16 findings published in the repository. Holiday pricing
tables cover 2026 and 2027. See [CHANGELOG.md](./CHANGELOG.md) for the full
release history.

## License and credits

From 0.20.0, original plugin material is available under the [Public No-Anthropic License 1.0](LICENSE) (`LicenseRef-PNAL-1.0`). See [NOTICE](NOTICE) for scope and credits. Eligible users may use, modify and sell the plugin under these terms. Anthropic and other Excluded Parties receive no general grant. Keep covered material out of Claude and other Restricted Tools, including repository access, indexing and automated review. See sections 4 and 9 for narrow exceptions.

Versions through 0.19.0 keep their MIT terms. The visual design follows [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). DeepSeek's upstream material remains under MIT.
