<div align="center">
  <h1>LMS & Wiki</h1>
  <p>A unified, high-performance learning management system and wiki platform built with React and NestJS.</p>

  <!-- Badges -->
  <p>
    <img src="https://img.shields.io/badge/Frontend-React%20%2B%20Vite-blue" alt="Frontend" />
    <img src="https://img.shields.io/badge/Backend-NestJS-ea2845" alt="Backend" />
    <img src="https://img.shields.io/badge/Database-MySQL%20%2B%20Prisma-005C84" alt="Database" />
    <img src="https://img.shields.io/badge/Package%20Manager-Bun-black" alt="Package Manager" />
  </p>
</div>

<br />

## 📖 Table of Contents

- [📖 Table of Contents](#-table-of-contents)
- [🎯 About the Project](#-about-the-project)
- [✨ Features](#-features)
- [🛠 Tech Stack](#-tech-stack)
  - [Frontend](#frontend)
  - [Backend](#backend)
  - [Tooling](#tooling)
- [🏗 Project Architecture](#-project-architecture)
- [🚀 Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Configuration](#environment-configuration)
- [💻 Usage](#-usage)
  - [Development Environment](#development-environment)
  - [Production Deployment](#production-deployment)
- [📜 Available Scripts](#-available-scripts)
- [📄 License](#-license)

## 🎯 About the Project

This project is a standalone, full-stack application cloned from the Wiki project. It serves as an integrated Learning Management System (LMS) and comprehensive Wiki, focusing exclusively on:

- **Trainings:** Structured courses and learning paths.
- **Guides:** In-depth mechanics, tier lists, and strategic content.
- **Quizzes:** Interactive knowledge checks and assessments.

The application features a modern, premium user interface utilizing glassmorphism, dynamic animations, and robust backend authentication.

## ✨ Features

- **Premium User Interface:** Built with Tailwind CSS, Radix UI primitives, and Framer Motion for a stunning, responsive experience.
- **Full-Stack Authentication:** Secure login system using JWTs.
- **Optimized Content Delivery:** Lightning-fast search and content parsing using specialized algorithms and TanStack Query.
- **Unified Monorepo Structure:** Seamless integration between the React frontend and NestJS backend.

## 🛠 Tech Stack

### Frontend

- **Framework:** React 19 via Vite+
- **Styling:** Tailwind CSS v4
- **Components:** Radix UI, Lucide React
- **State Management:** TanStack Query, React Context
- **Forms:** React Hook Form, Zod
- **Animations:** Framer Motion

### Backend

- **Framework:** NestJS 11
- **Database ORM:** Prisma
- **Database:** MySQL
- **Security:** Argon2 (hashing), Passport, JWT

### Tooling

- **Runtime & Package Manager:** Bun
- **Linting & Formatting:** Oxlint, Oxfmt (via Vite+)

## 🏗 Project Architecture

The repository is structured as a monorepo containing both the frontend and backend applications:

```text
.
├── .vite-hooks/            # Vite+ custom hooks
├── backend/                # NestJS application
│   ├── prisma/             # Database schemas and migrations
│   ├── src/                # Backend source code
│   │   ├── common/         # Common utilities, decorators, filters
│   │   ├── core/           # Core configurations and guards
│   │   └── modules/        # Feature modules
│   └── uploads/            # Uploaded files storage
├── frontend/               # React application
│   ├── public/             # Public static assets
│   └── src/                # Frontend source code
│       ├── app/            # App entry points and routing
│       ├── assets/         # Static assets (images, fonts, etc.)
│       ├── content/        # Markdown content files
│       ├── features/       # Domain-specific modules (Auth, Guides, Trainings, Quizzes)
│       ├── i18n/           # Internationalization setup
│       ├── lib/            # Utilities and services
│       └── shared/         # Reusable UI components, hooks, and contexts
├── index.html              # Frontend entry point
├── package.json            # Root configuration and unified scripts
└── vite.config.ts          # Vite configuration
```

## 🚀 Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

Ensure you have the following installed on your local machine:

- [Bun](https://bun.sh/) (v1.x or higher) - Used for package management and script execution.
- [MySQL](https://www.mysql.com/) (v8.x or higher) - Required for the backend database.

### Installation

1. **Clone the repository:**

   ```bash
   git clone <repository-url>
   cd cloned-app
   ```

2. **Install dependencies:**
   Using Bun, install all necessary packages for both frontend and backend in one command:

   ```bash
   bun install
   ```

3. **Generate Prisma Client:**
   ```bash
   bun run prisma:generate
   ```

### Environment Configuration

Create a `.env` file in the `backend/` directory based on your local database setup:

```env
# backend/.env
DATABASE_URL="mysql://username:password@localhost:3306/lms"
JWT_SECRET="your-super-secret-jwt-key"
```

## 💻 Usage

### Development Environment

In development, Vite proxies API requests (starting with `/api`) to the NestJS backend. You will need to run both servers concurrently.

**Terminal 1 (Backend):**

```bash
bun run dev:backend
```

_(Runs NestJS on http://localhost:3000)_

**Terminal 2 (Frontend):**

```bash
bun run dev:frontend
```

_(Runs Vite dev server on http://localhost:5173)_

### Production Deployment

To prepare the application for real-world deployment, you must build both the frontend and backend artifacts.

1. **Build the Frontend:**

   ```bash
   bun run build:frontend
   ```

   _This outputs optimized static files to the `dist/` directory._

2. **Build the Backend:**
   ```bash
   bun run build:backend
   ```
   _This compiles the NestJS application into `backend/dist/`._

**Deployment Strategies:**

- **Static Hosting + API Server:** Host the `dist/` frontend directory on a CDN or static host (Vercel, Netlify, Cloudflare Pages) and run the built NestJS server (`bun run start:prod`) on a cloud provider (AWS, DigitalOcean, Render). Update the frontend's API base URL to point to the deployed backend.
- **Unified Server:** Configure the NestJS application to serve the static files from the frontend `dist/` directory using `@nestjs/serve-static`, allowing you to deploy the entire application as a single Node.js process.

## 📜 Available Scripts

From the root directory, you can run the following scripts using `bun run <script>`:

- `dev:frontend`: Starts the Vite development server.
- `build:frontend`: Creates a production-ready frontend build.
- `dev:backend`: Starts the NestJS backend in watch mode.
- `build:backend`: Compiles the NestJS backend.
- `start:prod`: Starts the compiled backend production server.
- `lint`: Lints the codebase using Vite+ tools.
- `lint:fix`: Lints and automatically fixes issues.
- `fmt`: Formats the codebase using Vite+ tools.
- `fmt:check`: Checks if the codebase is formatted correctly.
- `prepare`: Sets up Vite+ configurations.
- `prisma:generate`: Generates the Prisma client for database access.
