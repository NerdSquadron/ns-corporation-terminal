# Replit Configuration for N|S Corporation Terminal System

## Overview

This is a full-stack web application implementing a corporate terminal system for N|S Corporation. The application features a cyberpunk-themed interface for organizational communication, task management, user administration, and system monitoring. Built with React frontend and Express.js backend, it provides role-based access control for different organizational ranks (OVERSEER, EXECUTIVE, ADMIN, WORKER) across various sectors (DEFENSE, COMMUNITY, ADMINISTRATIVE, COMMAND).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development/build tooling
- **UI Components**: Radix UI primitives with shadcn/ui component library for consistent design
- **Styling**: Tailwind CSS with custom CSS variables for dark cyberpunk theme
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket connection for live updates and notifications

### Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Authentication**: JWT-based session management with bcrypt for password hashing
- **Real-time Features**: WebSocket server for live communication and activity tracking
- **Development Setup**: Vite middleware integration for seamless development experience

### Data Storage Solutions
- **Primary Database**: PostgreSQL (configured for Neon serverless in production)
- **Schema Management**: Drizzle Kit for migrations and schema definition
- **Session Storage**: PostgreSQL with connect-pg-simple for session persistence
- **Database Models**: Users, communication groups, messages, tasks, activity logs, and sessions

### Authentication and Authorization
- **Session Management**: JWT tokens with server-side session validation
- **Role-Based Access**: Four-tier hierarchy (OVERSEER → EXECUTIVE → ADMIN → WORKER)
- **Security Features**: IP address tracking, password hashing, and session invalidation
- **Access Control**: Feature restrictions based on user rank and sector assignments

### External Dependencies
- **Database Provider**: Neon Database (PostgreSQL serverless)
- **UI Component System**: Radix UI for accessible component primitives
- **Development Tools**: Replit-specific plugins for error handling and debugging
- **Font Services**: Google Fonts for typography (JetBrains Mono, Inter)
- **Real-time Communication**: Native WebSocket implementation for bi-directional communication

### Key Architectural Decisions
- **Monorepo Structure**: Shared schema and types between client/server for consistency
- **Type Safety**: Full TypeScript implementation with Zod validation schemas
- **Component Design**: Modular tab-based interface with role-specific feature access
- **Real-time Updates**: WebSocket integration for live activity feeds and communication
- **Security Model**: Multi-layered authentication with role-based feature gating
- **Development Experience**: Hot module replacement and integrated error overlays for rapid development