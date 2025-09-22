# Overview

GeoDrop is a gamified airdrop platform where users complete tasks to earn points and cryptocurrency rewards. The application features a task-based reward system, user progress tracking, leaderboards, and wallet integration for crypto payments. Built as a full-stack web application with modern React frontend and Express backend.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Components**: Shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (dark theme focus)
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query for server state management
- **Authentication**: Session-based authentication with automatic redirects

## Backend Architecture
- **Framework**: Express.js with TypeScript
- **Authentication**: Replit Auth integration with OpenID Connect
- **Session Management**: Express-session with PostgreSQL session store
- **API Design**: RESTful API structure with middleware for logging and error handling
- **Development Setup**: Hot reload with Vite integration in development mode

## Database Design
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Connection**: Neon serverless PostgreSQL with connection pooling
- **Schema Structure**:
  - Users table with authentication fields, wallet addresses, points, and levels
  - Tasks table with categories (social, referral, engagement, wallet)
  - UserTasks junction table for completion tracking
  - Referrals table for tracking user referrals
  - Sessions table for authentication (required for Replit Auth)

## Authentication & Authorization
- **Provider**: Replit Auth with OpenID Connect
- **Session Storage**: PostgreSQL-backed sessions with configurable TTL
- **Security**: HTTP-only secure cookies, CSRF protection
- **User Management**: Automatic user creation/updates on authentication
- **Route Protection**: Middleware-based authentication checks

## Task System
- **Categories**: Social media, referrals, engagement activities, wallet connections
- **Completion Tracking**: Database-backed task completion status
- **Point System**: Configurable points per task with user level progression
- **External Actions**: Support for external URLs (social media tasks)

## External Dependencies

- **Database**: Neon PostgreSQL serverless database
- **Authentication**: Replit Auth service
- **UI Components**: Radix UI component primitives
- **Wallet Integration**: Phantom wallet for Solana blockchain
- **Fonts**: Google Fonts (Inter, Font Awesome icons)
- **Development Tools**: Replit-specific Vite plugins for development experience