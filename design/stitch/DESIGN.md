---
name: "Freeo — The Open Square"
description: "Bold, color-blocked consumer social design system for Freeo, a decentralized social network powered by Stellar."
---

## Overview

Freeo is an independent, culturally relevant consumer social platform where people share thoughts, photographs, and conversations in **The Open Square** while owning their identity and social graph. Its visual personality is bold, youthful, expressive, and sophisticated — pairing warm editorial neutrals for everyday reading with confident, solid color-blocking in Electric Blue, Sunshine Yellow, Midnight Navy, Soft Pink, and Fresh Mint.

The design style combines **High-Contrast / Bold** color blocking with **Editorial Minimalism** on content surfaces. Every surface uses flat, solid color rather than gradients, glassmorphism, or decorative glows. Pill-shaped interactive controls, tight geometric display typography, and playful asymmetrical compositions give Freeo the energy of a modern independent consumer brand rather than a crypto dashboard or legacy microblog.

## Colors

Freeo's palette anchors on six signature brand colors preserved verbatim, supported by accessible light and dark surface tiers. Ordinary posts stay on neutral surfaces (`light-surface-container-lowest` or `dark-surface-container`) so reading remains effortless, while Electric Blue, Sunshine Yellow, Soft Pink, and Fresh Mint punctuate primary actions, navigation, and featured community modules.

- **Electric Blue (`#4438F5`):** Primary brand moments, active states, and key CTAs paired with crisp white text.
- **Sunshine Yellow (`#FFDA24`):** Prominent creation actions, selected highlights, and floating action pills paired with Midnight Navy text.
- **Midnight Navy (`#13112B`):** Dark-mode ground, floating navigation dock, and high-contrast ink in light mode.
- **Soft Pink (`#F5B6D8`) & Fresh Mint (`#AFEBD1`):** Carefully selected secondary modules, discovery callouts, and profile accents.
- **Warm White (`#F8F7F3`):** Light-mode canvas ground that softens contrast and keeps editorial feeds inviting.

```yaml
colors:
  electric-blue: "#4438F5"
  on-electric-blue: "#FFFFFF"
  sunshine-yellow: "#FFDA24"
  on-sunshine-yellow: "#13112B"
  midnight-navy: "#13112B"
  on-midnight-navy: "#F8F7F3"
  soft-pink: "#F5B6D8"
  on-soft-pink: "#13112B"
  fresh-mint: "#AFEBD1"
  on-fresh-mint: "#13112B"
  warm-white: "#F8F7F3"
  success: "#13503D"
  on-success: "#FFFFFF"
  warning: "#6F5D00"
  on-warning: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  light:
    primary: "#4438F5"
    on-primary: "#FFFFFF"
    primary-container: "#E2DFFF"
    on-primary-container: "#0D006A"
    secondary: "#FFDA24"
    on-secondary: "#13112B"
    tertiary: "#F5B6D8"
    on-tertiary: "#13112B"
    surface: "#F8F7F3"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F1ED"
    surface-container: "#EAE8E3"
    surface-container-high: "#E3E2DF"
    on-surface: "#13112B"
    on-surface-variant: "#464460"
    outline: "#777493"
    outline-variant: "#D6D4CE"
  dark:
    primary: "#6560FF"
    on-primary: "#060606"
    primary-container: "#1A00A6"
    on-primary-container: "#E2DFFF"
    secondary: "#FFDA24"
    on-secondary: "#13112B"
    tertiary: "#F5B6D8"
    on-tertiary: "#13112B"
    surface: "#13112B"
    surface-container-lowest: "#0E0C22"
    surface-container-low: "#1A1833"
    surface-container: "#22203E"
    surface-container-high: "#2F2D49"
    on-surface: "#F8F7F3"
    on-surface-variant: "#C7C3E6"
    outline: "#918DAE"
    outline-variant: "#373554"
```

## Typography

Freeo uses **Space Grotesk** for oversized, tight-tracked display headlines and wordmark moments, **Instrument Sans** for clean, highly legible post copy and interface controls, and **Space Mono** for Stellar public keys, byte counters, and discreet on-chain hashes.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 60px
    letterSpacing: -1.5px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.75px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.8px
  headline-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.6px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.4px
  title-lg:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 25px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Space Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop uses an expansive, modular **Fluid Editorial Grid** (max-width `1360px`) with a horizontal top navigation bar and 3–4 responsive content columns in **The Open Square**, never a narrow central timeline with a fixed left sidebar. Mobile uses a clean single-column editorial feed with generous horizontal breathing room (`16px`–`20px`) and a floating bottom navigation pill. All spacing follows a strict `4px` / `8px` rhythmic grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
  desktop-margin: 32px
```

## Elevation & Depth

Freeo creates hierarchy through **solid color blocking** and **crisp 1px tonal outlines** (`outline-variant`), never drop-shadow clutter, gradients, or glassmorphism (`backdrop-blur` is forbidden). Floating elements — such as the mobile bottom navigation dock or onboarding cards — use high-contrast solid surfaces (`midnight-navy` in light mode, `dark-surface-container-high` in dark mode) or subtle offset elevation without heavy blur.

## Shapes

Every interactive action (buttons, tabs, tags, navigation pills, and composer controls) uses full pill geometry (`9999px`). Content cards, photography frames, and feature modules use generous, tactile corner radii (`20px` to `24px`), with nested badges and media stepping down cleanly (`12px` to `16px`).

```yaml
rounded:
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  2xl: 28px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate, tactile, and spring-snappy without decorative loops. State transitions (like liking a post, toggling view mode, or selecting a pill) settle within `120ms`, while full-screen sheets and modals enter with a decelerating curve over `220ms`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 1, 1)
```

## Voice & Content Strategy

Freeo speaks like an independent cultural magazine and consumer product — warm, direct, and free of crypto jargon.

- **Plain-spoken decentralization:** Say "Recorded on Stellar" or "Owned by your wallet" instead of "Web3 gasless L1 consensus". Never claim on-chain posts are fact-checked or that handles are real-world verified identities. Never ask for private keys or seed phrases.
- **Capitalisation:** Sentence case across navigation, buttons, and headings (except proper nouns like `Freeo`, `The Open Square`, and `Stellar`). The brand wordmark is always lowercase `freeo`.
- **Action labels:** Verb-led and concrete (`Explore Freeo`, `Connect Wallet`, `Publish to Square`, `Approve in Wallet`).
- **Timestamps & metrics:** Compact relative timestamps (`4m`, `2h`, `1d`) and `tabular-nums` for all counts and the `280`-byte composer meter.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
