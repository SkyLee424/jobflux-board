# JobFlux Board

English | [简体中文](./README_zh_CN.md)

---

JobFlux Board is a AI-powered simulated interview platform designed specifically for developers, featuring real-time voice interaction, resume parsing, and in-depth performance analytics.

## Core Features

- **AI-Powered Mock Interviews**: Technical and HR interview simulations powered by the JobFlux Service backend.
- **Real-Time Voice Interaction**: Integrated Speech-to-Text (STT) and Text-to-Speech (TTS) capabilities for a natural conversational flow.
- **Resume Analysis**: Upload and parse resumes to generate customized, context-aware interview questions.
- **Performance Analytics**: Comprehensive five-dimensional evaluation, including radar charts and detailed performance metrics.
- **Multi-language Support**: Full support for both English and Chinese.
- **Interview Types**: Technical interviews (Foundational / Project-based / Comprehensive) and HR behavioral interviews.
- **Stress Mode**: Optional high-pressure simulation to test performance under stress.
- **Session History**: Track and review progress across multiple interview attempts.

## Tech Stack

- **Frontend Framework**: React 19.2.3 + TypeScript
- **Build Tool**: Vite 6.2.0
- **Routing**: React Router 7.13.0
- **Charts**: Recharts 3.6.0
- **Icons**: Lucide React
- **Testing**: Vitest + Testing Library

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Local Development

1. Clone the repository and install dependencies:

```bash
git clone git@github.com:SkyLee424/jobflux-board.git
cd jobflux-board
npm install
```

2. Configure Environment Variables:

Create a `.env.local` file in the root directory and configure the JobFlux API endpoints:

```bash
touch .env.local
```

Add the following configuration to `.env.local`:

```env
# JobFlux API Configuration
VITE_API_BASIC_SERVICE_BASE_URL=http://localhost:6657/jobflux-service
VITE_API_COGNITIVE_SERVICE_BASE_URL=http://localhost:6658/jobflux-service
VITE_API_TIMEOUT=30000
```

3. Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Build for Production

Before building, ensure your environment variables are correctly set (either in `.env.production` or via CI/CD environment variables).

```bash
npm run build
```

The build artifacts will be generated in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Docker Deployment

### Build Image

```bash
docker build -t jobflux-board:latest .
```

### Run Container

```bash
docker run -d -p 3000:80 \
  -e BASIC_SERVICE_URL=http://localhost:6657/jobflux-service \
  -e COGNITIVE_SERVICE_URL=http://localhost:6658/jobflux-service \
  jobflux-board:latest
```

### Using Makefile

```bash
# Build the image
make build

# Push the image to a repository
make push

# Build and push in one command
make all
```

## Testing

```bash
# Run tests
npm run test

# Run tests with coverage report
npm run test:coverage

# Run Vitest UI
npm run test:ui

# Run tests once
npm run test:run
```

## Project Structure

```
src/
├── features/          # Feature-based modules
│   ├── auth/         # Authentication logic
│   ├── interview/    # Interview functionality
│   ├── profile/      # User profile
│   ├── resume/       # Resume management
│   ├── ability/      # Ability assessment
│   └── configuration/# System configuration
├── shared/           # Shared resources
│   ├── components/   # Common UI components
│   ├── services/     # Service layer (API calls)
│   ├── contexts/     # React Contexts
│   ├── types/        # Type definitions
│   └── constants/    # Constant configurations
├── routes/           # Routing configuration
└── assets/           # Static assets
```

## License

This project is open source under the [GNU General Public License v3.0 (GPLv3)](./LICENSE).

Copyright (c) 2026 [SkyLee424](https://github.com/SkyLee424). All rights reserved.

Under the GPLv3 license, anyone is free to use, modify, and distribute this project. However, **the core restrictions** are as follows:

1. **Open Source Code:** If anyone develops, modifies, and distributes derivative software based on this project, the source code of that derivative software **must be open source under the GPLv3 license**.
2. **Copyright Retention:** Anyone in any derivative version **must fully retain the original author's copyright notice**.
3. **Plagiarism Prohibited:** It is prohibited for anyone to conceal the source code, appropriate this project for awards, major assignments, or commercial closed-source purposes.
