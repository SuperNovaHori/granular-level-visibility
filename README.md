# Granular Level Visibility

[![Foundry VTT v14](https://img.shields.io/badge/Foundry%20VTT-v14-orange.svg)](https://foundryvtt.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Granular Level Visibility** is a lightweight module for **Foundry VTT v14** that splits Level visibility into independent controls, allowing you to show **Tokens**, **Background textures**, and **Foreground textures** from other Levels separately.

## Why Use This Module?

In Foundry VTT v14's native Levels system, adding another Level to **Visible Levels** makes everything from that Level visible at once (Tokens, Background, and Foreground). Sometimes you want finer control — for example:

- Showing the **Background** of a lower floor (e.g., a courtyard or street below a balcony) without revealing the **Tokens** or **Foreground** on that floor.
- Showing **Tokens** from another Level without rendering its **Background** or **Foreground** textures.
- Layering **Foreground** elements (like roofs, canopies, or rafters) from an upper Level while keeping upper-floor Tokens hidden.

## Features

Adds three multi-select fields directly below the native **Visible Levels** setting in the **Level Configuration** sheet:

![Granular Level Visibility options in Level Configuration](assets/level-config.png)

- **Visible Levels (Tokens):** Additional Levels from which Tokens are visible when viewing the current Level.
- **Visible Levels (Background):** Additional Levels from which Background textures are rendered when viewing the current Level.
- **Visible Levels (Foreground):** Additional Levels from which Foreground textures are rendered when viewing the current Level.

All three fields are **additive** to Foundry's native `Visible Levels` setting and trigger reactive canvas redraws automatically when updated.

## Installation

### Via Manifest URL (Recommended)

1. Open Foundry VTT and go to **Add-on Modules** → **Install Module**.
2. Paste the following **Manifest URL** at the bottom of the window:
   ```
   https://github.com/SuperNovaHori/granular-level-visibility/releases/latest/download/module.json
   ```
3. Click **Install**, then enable **Granular Level Visibility** in your World's **Manage Modules** settings.

## Usage

1. Open a Scene with multiple Levels in Foundry VTT v14.
2. Edit a Level's configuration (**Level Configuration**).
3. Under the native **Visible Levels** field, configure any combination of:
   - **Visible Levels (Tokens)**
   - **Visible Levels (Background)**
   - **Visible Levels (Foreground)**
4. Save the Level configuration — the canvas updates immediately.

## Compatibility

- **Foundry VTT:** v14+ (verified on `14.370`)
- **System-agnostic:** Works with any game system.
- **[libWrapper](https://foundryvtt.com/packages/lib-wrapper) (Optional, Recommended):** Automatically integrates with `libWrapper` if installed and active; falls back cleanly to safe prototype wrapping otherwise.
- **Languages:** English (`en`), Português (Brasil) (`pt-BR`).

## Author & License

Created by **Nova527** ([GitHub](https://github.com/SuperNovaHori) · `nova527arc@gmail.com`).

Licensed under the [MIT License](LICENSE).
