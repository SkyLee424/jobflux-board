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
npm install
```

2. Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Build for Production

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
docker run -p 3000:80 \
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
