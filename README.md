# Pastebin Lite

## Description
Minimal Pastebin-like app built with Next.js.
``bash
## Local Setup
npm install
npm run dev

## Persistence Layer
Uses Vercel KV (Redis) for persistence across serverless requests.

## Design Decisions
- Redis atomic counters for view limits
- Deterministic time handling for testing
## 