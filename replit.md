# LLM Runner - Multi-Modal AI Inference Platform

## Overview

LLM Runner is a comprehensive multi-modal AI inference platform that provides a unified interface for running, managing, and interacting with Large Language Models. The application serves as a local AI development environment with advanced features for chat-based interactions, intelligent model auto-selection, screen capture capabilities for offline coding assistance, multi-backend support, and comprehensive security monitoring.

The platform is designed as a full-stack solution combining a modern React frontend with an Express.js backend, supporting multiple AI model backends including llama-cpp-python and ctransformers. It provides researchers and developers with tools for AI experimentation, code generation, data analysis, performance monitoring, and secure offline development assistance.

### 🚀 Key Features Implemented (January 2025)

**Core LLM Runner Features:**
- ✅ Multi-backend execution support (llama.cpp, transformers, vLLM)
- ✅ Multi-model hot swap without restarting
- ✅ Context size control and dynamic adjustment
- ✅ Offline + online hybrid mode capabilities
- ✅ Memory persistence for ongoing research conversations

**AI-Powered Intelligence:**
- ✅ Intelligent model auto-selector with small model optimization
- ✅ Task analysis and optimal model recommendation
- ✅ Performance mode switching (speed/balanced/quality/maximum)
- ✅ User feedback learning system

**Screen Capture & Offline Assistance:**
- ✅ Cross-platform screen capture (Windows/macOS/Linux)
- ✅ Offline coding assistance with privacy controls
- ✅ Real-time screen analysis with OpenAI integration
- ✅ Contextual coding suggestions and error detection

**Research & Developer Features:**
- ✅ Interactive prompt templates with variable substitution
- ✅ Code execution sandbox with security monitoring
- ✅ Document ingestion and processing (PDF, CSV, JSON, code files)
- ✅ Drag-and-drop file input with intelligent parsing
- ✅ Comprehensive benchmarking and performance metrics

**GUI & Productivity Features:**
- ✅ Multi-panel workspace with customizable layouts
- ✅ Live model switcher with real-time metrics
- ✅ Session save/restore functionality
- ✅ Interactive prompt builder with templates
- ✅ Tabbed interface for different workspaces
- ✅ Dark/light mode with theme persistence

**Advanced Security Framework:**
- ✅ Screen capture whitelist and privacy blur
- ✅ Prompt injection detection with pattern matching
- ✅ Code execution sandboxing with resource limits
- ✅ User approval workflow for sensitive operations
- ✅ Comprehensive security event logging
- ✅ Real-time security monitoring dashboard

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client is built using **React 18** with **TypeScript** and **Vite** as the build tool. The architecture follows modern React patterns:

- **Component Structure**: Uses shadcn/ui component library for consistent design system with Radix UI primitives
- **State Management**: Implements Zustand for client-side state management with separate stores for chat, models, and performance data
- **Routing**: Uses Wouter for lightweight client-side routing
- **Data Fetching**: TanStack Query (React Query) for server state management with custom query functions
- **Styling**: Tailwind CSS with CSS variables for theming support and dark mode
- **Real-time Communication**: Custom WebSocket hooks for live system metrics and streaming responses

### Backend Architecture
The server is built with **Express.js** and **TypeScript** using ES modules:

- **API Design**: RESTful API with WebSocket support for real-time features
- **Middleware**: Custom logging middleware for API request tracking and performance monitoring
- **Error Handling**: Centralized error handling with structured error responses
- **Development Integration**: Vite integration for hot module replacement in development

### Data Storage Solutions
The application uses **PostgreSQL** as the primary database with **Drizzle ORM** for type-safe database operations:

- **Schema Design**: Comprehensive schema supporting users, models, conversations, messages, datasets, and system metrics
- **Connection**: Neon Database serverless PostgreSQL with connection pooling
- **Migrations**: Drizzle Kit for database schema migrations and management
- **Type Safety**: Full TypeScript integration with generated types from database schema

### Authentication and Authorization
Currently implements a basic user system with:

- **User Management**: User creation and authentication (basic implementation)
- **Session Management**: Uses connect-pg-simple for PostgreSQL-backed sessions
- **API Security**: Request validation and user context handling

### Model Management System
Sophisticated model lifecycle management:

- **Multi-Backend Support**: Supports various LLM backends (llama-cpp-python, ctransformers)
- **Model States**: Tracks loading, activation, and performance states
- **Configuration Management**: Per-model configuration including quantization, context length, and performance parameters
- **Performance Monitoring**: Real-time metrics collection for model performance analysis

### Real-time Features
WebSocket implementation for live updates:

- **System Metrics**: Real-time CPU, GPU, memory usage monitoring
- **Model Performance**: Live tokens-per-second and queue length tracking
- **Chat Streaming**: Streaming response support for LLM conversations
- **Connection Management**: Automatic reconnection with exponential backoff

### Code Execution Engine
Integrated code execution capabilities:

- **Multi-language Support**: Python, JavaScript, Bash, and SQL execution
- **Template System**: Pre-built code templates for common tasks
- **Output Handling**: Structured output capture and display
- **Execution History**: Persistent execution history tracking

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Drizzle ORM**: Modern TypeScript ORM with excellent type safety

### UI and Styling
- **shadcn/ui**: Comprehensive React component library built on Radix UI
- **Radix UI**: Low-level accessible component primitives
- **Tailwind CSS**: Utility-first CSS framework for rapid UI development
- **Lucide React**: Icon library for consistent iconography

### Development Tools
- **TypeScript**: Strong typing throughout the entire stack
- **Vite**: Fast build tool with hot module replacement
- **ESBuild**: Fast JavaScript bundler for production builds
- **Replit Integration**: Native Replit development environment support

### AI and ML Infrastructure
- **Model Backends**: Support for llama-cpp-python and ctransformers
- **Local Model Management**: File system based model storage and loading
- **GPU Acceleration**: CUDA support for compatible hardware

### Data Visualization
- **Recharts**: React charting library for performance metrics visualization
- **Chart Components**: Custom chart implementations for system monitoring

### Form and Validation
- **React Hook Form**: Performant forms with easy validation
- **Zod**: Runtime type validation and schema validation
- **Drizzle-Zod**: Integration between Drizzle ORM and Zod validation

The architecture prioritizes type safety, real-time performance, and scalability while maintaining a clean separation of concerns between frontend presentation, backend logic, and data persistence layers.