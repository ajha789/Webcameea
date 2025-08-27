# replit.md

## Overview

This is an AI Code Assistant web application that provides intelligent coding support through a chat-based interface. The application allows users to interact with various AI models (GPT-4, Claude, DeepSeek) to get coding help, explanations, and assistance with programming tasks. It features a modern React frontend with a Node.js/Express backend, supporting real-time conversations and code snippet management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: React Query (TanStack Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API endpoints for conversations and messages
- **Development Setup**: Hot reload with Vite middleware in development mode
- **Error Handling**: Centralized error middleware with structured error responses

### Data Storage Solutions
- **ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL (configured via Drizzle config)
- **Connection**: Neon Database serverless driver for cloud PostgreSQL
- **Schema**: Defined in shared directory for type consistency across client/server
- **Development Storage**: In-memory storage implementation for development/testing

### Database Schema Design
The application uses four main entities:
- **Users**: Authentication and user management
- **Conversations**: Chat sessions with AI models
- **Messages**: Individual messages within conversations (user/assistant roles)
- **Code Snippets**: Code samples associated with conversations

### Authentication and Authorization
- Currently uses mock authentication with a default user ID
- Session management prepared with connect-pg-simple for PostgreSQL sessions
- User management endpoints defined but not fully implemented

### AI Integration Architecture
- **Provider**: OpenRouter API for accessing multiple AI models
- **Models Supported**: OpenAI GPT-4, Anthropic Claude, DeepSeek R1
- **API Communication**: HTTP-based requests with error handling
- **Configuration**: Environment-based API key management

### Component Architecture
- **Design System**: Consistent component library with variants and themes
- **Layout**: Header, sidebar, and main content area with responsive design
- **Mobile Support**: Responsive design with mobile-specific navigation
- **Code Editor**: Integrated code editor with syntax highlighting and execution simulation

### Build and Development
- **Development**: Hot reload with Vite middleware
- **Production Build**: Vite for frontend, esbuild for backend bundling
- **Type Safety**: Shared TypeScript types between client and server
- **Path Aliases**: Configured for clean imports (@/, @shared/)