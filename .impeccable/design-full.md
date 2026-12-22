---
name: Sean’s Desk
description: An interactive pixel-art portfolio set in Sean’s workspace at sunset.
colors:
  ink: "#19162f"
  paper: "#fff5de"
  action: "#86f3c6"
  star: "#ffd674"
  close: "#ff9d78"
  focus: "#f5af32"
  backdrop: "rgba(16,15,33,.70)"
typography:
  display:
    fontFamily: "Dusk Pixel, monospace"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
  metadata:
    fontFamily: "DM Mono, monospace"
---

# Sean’s Desk design system

## Overview

The pixel-art workspace is the first thing visitors explore. Everyday objects open portfolio sections, and the Rottweiler adds a brief moment of play.

## Colors

Deep violet frames the room and provides the foreground on cream panels. Mint marks primary actions. Gold marks hotspots and keyboard focus. Coral distinguishes the close button.

## Typography

Dusk Pixel gives the nameplate, panel headings, room labels and short controls their arcade character. Use Inter for descriptions, form labels and typed text. Use DM Mono for metadata such as dates and profile addresses.

## Layout

On desktop, fit the interactive center of the illustration below the header at its original proportions. The panorama extends the bookshelf, wall and floor around the center. Anchor hotspots and the puppy to percentage coordinates so they scale with the room. The résumé link sits in the right-side artwork when there is enough space and beside the welcome message in the header at other widths. Below 960px, the section grid sits beneath the illustration. At widths below 360px, stack the section buttons in one column.

## Elevation & Depth

Stepped borders and short, hard-edged shadows echo the pixel artwork. The dialog dims the room behind it and uses cream to keep longer text readable.

## Components

- **Hotspots** pair a labeled callout with a clickable object. Both are part of the same keyboard control.
- **Dialogs** put the section title first and keep the close and room-return actions visible in the interface.
- **Puppy** uses the original sprite poses and shows a still pose when reduced motion is enabled.
