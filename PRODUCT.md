# Product

## Register

product

## Platform

web

## Users

Casual and semi-professional designers (social media managers, students, small-business owners) who want to create polished graphics without learning professional design tools. They arrive with a task ("make an Instagram post", "make a poster") and expect to finish in minutes.

## Product Purpose

A full-featured Canva-style design platform: a homepage for discovering templates and starting designs, and a canvas editor with draggable/resizable elements, text editing, shapes, graphics, freehand drawing, uploads, multiple pages, undo/redo, and PNG/JPG export. Success = a user can go from blank page to exported design entirely in the browser, with no backend.

## Brand Personality

Playful, empowering, effortless. Brand identity: lowercase gradient wordmark (cyan → violet), rounded geometry, friendly copy ("What will you design today?"). The editor itself is neutral and disappears into the task: dark chrome, light workspace.

## Anti-references

- Professional intimidating tools (Photoshop-style dense panels, tiny icons everywhere).
- Generic Bootstrap-admin dashboards.
- Canva's actual trademarked assets: no Canva logo, name, or proprietary templates/photos — the UX pattern is replicated, the assets are original.

## Design Principles

1. **The canvas is the hero** — chrome recedes (dark, quiet), the user's design is the brightest thing on screen.
2. **Direct manipulation first** — everything on the canvas is clickable, draggable, resizable in place; panels only supply things to add.
3. **Familiarity is the feature** — follow the Canva-established vocabulary exactly (left rail → drawer → canvas → context toolbar) so users already know how to use it.
4. **Never lose work** — autosave to localStorage on every change; undo always available.
5. **Every control has all its states** — hover, active, selected, disabled, across both light home and dark editor.
6. **Curation before accumulation** — generated material becomes reusable library content only after an explicit user choice, with prompt and model provenance retained.

## Accessibility & Inclusion

WCAG AA contrast on all text (including on the dark editor chrome), full keyboard shortcuts for core editing (delete, duplicate, undo/redo, nudge), `prefers-reduced-motion` honored, focus-visible styles on all interactive controls.
