# MyVault

Secure Personal Document & Financial Manager.

## Repository Structure

- `MyVault_Documentation/` — Product, Technical, App Flow, UI/UX, Backend Schema, and Implementation Plan (v1.1)
- `docs/phase-0/` — Threat model, data classification, and Architecture Decision Records (ADRs)
- `backend/` — ASP.NET Core Web API, Background Worker, and Clean Architecture layers (`MyVault.sln`)
- `mobile/` — React Native CLI (bare workflow, TypeScript) mobile app for Android & iOS

## Prerequisites

- **Backend:** .NET 10 SDK, Microsoft SQL Server (local/Docker)
- **Mobile:** Node.js 22+, JDK 17 + Android Studio (for Android builds), macOS + Xcode + CocoaPods (for iOS builds)

## Quick Start

### Backend
```bash
cd backend
dotnet restore
dotnet build
dotnet test
```

### Mobile
```bash
cd mobile
npm install
npm test
npm run typecheck
```
