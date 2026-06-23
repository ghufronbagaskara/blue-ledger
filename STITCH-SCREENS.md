# BlueLedger — Stitch Screens Manifest

Generated UI screens in Google Stitch. Theme: **dark, elegant, gold + cyan, no green.**

## Project
- **Stitch project:** `projects/10861450746936837443` (title: BlueLedger)
- **Design system:** `assets/17072496762871166540` — "Ocean Ink + Gold"
- **Model:** Gemini 3.1 Pro

## Design tokens (Ocean Ink + Gold)
| Token | Value | Role |
|---|---|---|
| colorMode | `DARK` | base |
| background / neutral seed | `#0B0F14` | near-black canvas |
| surface | `#111A24` | deep navy cards |
| primary (CTA/brand) | `#D4AF37` | champagne gold |
| secondary (data) | `#38BDF8` | ice cyan |
| tertiary | `#4EA8DE` | electric blue |
| headline font | `SPACE_GROTESK` | display |
| body / label font | `INTER` | text |
| roundness | `ROUND_TWELVE` | 12px |
| colorVariant | `FIDELITY` | keep seeds exact |

## Screens (22) — first screen id per flow

### Public
| Screen | Device | Screen ID | PRD |
|---|---|---|---|
| Landing | DESKTOP | `73766894d6f040aeb28d14b1c164d517` (+2) | §5 |
| Explorer Registry | DESKTOP | `571fdd5834a8420caeec82318baa3b1f` | F11.1 |
| Public Project Page | DESKTOP | `5d8f1e73be5c445bbf62899e8a52a2cb` | F5.2 |
| Carbon Calculator | MOBILE | `82a9bc100cd64636902a43f9733b47c6` | F8.5 |
| Auth (multi-role) | MOBILE | `02249cc4570646f085fd080b0a87ff19` | F1.1 |

### Community
| Screen | Device | Screen ID | PRD |
|---|---|---|---|
| Dashboard | DESKTOP | `3fe614bf233a41f3866a0f02009714bb` | F7.1/7.3 |
| My Projects | DESKTOP | `034826b06371417c9fc927e28976f7c2` | F2.1 |
| Create Project Wizard | DESKTOP | `d8c2c83c58b0443394a879cff57f1819` | F2.1/2.2 |
| **MRV Studio** ⭐ | DESKTOP | `323ae9cfa9ee474ebfc8b682dcbb291a` | M3 |
| Field App | MOBILE | `af0ee8fcb3834037b52b30ff8f8940cb` (+2) | M9 |
| Revenue / Payout | DESKTOP | `daa0924c89524b3796d4935bfa3883c8` | F7.1/7.2 |
| Missions / Leaderboard | DESKTOP | `9992c38783c8411d9e37f6acf093b186` | F7.4/7.5 |

### Buyer
| Screen | Device | Screen ID | PRD |
|---|---|---|---|
| **Marketplace** ⭐ | DESKTOP | `938c0a08ce15434cb0aa86b425111fa6` | F5.1 |
| Impact Dashboard | DESKTOP | `687c4d4afada420889e105d3381ca802` | M6 |
| Checkout | DESKTOP | `dd3eb561164f426380e4e033600f932d` | F5.4 |
| Certificates / Orders | DESKTOP | `ae3623232a5041a6b5f5c18897c58f53` (+1) | F4.5 |
| ESG Report | DESKTOP | `d316c315ca7e47b99b55b36c1a0cede4` | F6.4 |

### Verifier / Admin
| Screen | Device | Screen ID | PRD |
|---|---|---|---|
| Review Queue | DESKTOP | `5ca98b4871d94e7396cf3d568bfdf16c` | F10.1 |
| Satellite-vs-Field | DESKTOP | `21f01b9cb7fa4508833a6d34d2badaa7` | F10.2 |
| Methodology Config | DESKTOP | `daf00e8255f84a58b17d0d899b2ffc3a` | F10.3 |
| Audit Log | DESKTOP | `18de4f74452344d383c8ae88fb6dc1b6` | F10.5 |

### Global
| Screen | Device | Screen ID | PRD |
|---|---|---|---|
| AI Copilot | DESKTOP | `1abc79f2b561433cbf1baef69c4e257d` | F8.1 |

## Stitch access (MCP broken, use raw HTTP)
Claude Code MCP client fails (`tools fetch failed`, ~314KB tool payload). Call Stitch directly:
- `.stitch/call.sh <tool> '<args_json>' <out>` — raw JSON-RPC caller
- `.stitch/gen.sh <DEVICE> <out> "<prompt>"` — generate screen (project + design system baked in)
- `.stitch/dl.sh <scr_name>...` — download w1400 thumbnails
- `.stitch/show.sh <out>` — extract ids/thumbs

Thumbnails: `.stitch/thumb_scr_*.png`. Raw results: `.stitch/scr_*.json`.
