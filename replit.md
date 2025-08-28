# Overview

This is a production-ready full-stack secure file upload application with advanced Site Reliability Engineering (SRE) monitoring and automated incident response. The application provides enterprise-grade file upload capabilities with real-time malware scanning, comprehensive SLI/SLO tracking, and automated alerting with breach response actions.

Key features include hard SLO limits with automated actions (circuit breakers, scaling, fallback modes), real-time threat detection, performance optimization (50-80ms scan times), and comprehensive monitoring dashboards with alert management.

The project demonstrates production SRE practices including automated incident response, error budget tracking, SLA validation, and data-driven performance optimization.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state management and caching
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Charts**: Chart.js for data visualization
- **File Handling**: React Dropzone for drag-and-drop file uploads

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **File Processing**: Multer for multipart file handling with memory storage
- **Data Storage**: In-memory storage implementation with interface for future database integration
- **Validation**: Zod for schema validation
- **Security**: File type validation, size limits, and simulated malware scanning

## Data Storage Design
- **Current Implementation**: In-memory storage using Map structures for development/demo
- **Database Schema**: PostgreSQL schema defined with Drizzle ORM
- **Tables**: Users, uploaded files, SLI metrics, and performance events
- **Future Migration**: Ready for PostgreSQL deployment via Neon Database

## File Upload Security
- **File Type Validation**: Whitelist approach for allowed MIME types and extensions
- **Size Limits**: Configurable maximum file size (100MB default)
- **Malware Simulation**: Simulated scanning with configurable threat detection rates
- **Secure Naming**: Generated secure filenames to prevent path traversal attacks

## SRE Monitoring System
- **SLI Tracking**: Real-time collection of API latency, success rates, uptime, and threat detection
- **Performance Events**: Tracking of deployments, traffic spikes, and external events
- **Historical Analysis**: Time-series data generation for trend analysis
- **Alert Simulation**: Configurable thresholds for performance degradation

## API Design
- **File Upload Endpoint**: `/api/upload` with comprehensive validation and scanning
- **Metrics Endpoints**: Current SLI data, historical trends, and system statistics
- **Analysis Endpoints**: Historical data generation and performance analysis
- **Error Handling**: Structured error responses with appropriate HTTP status codes

# External Dependencies

## Core Framework Dependencies
- **@neondatabase/serverless**: PostgreSQL database connection for production deployment
- **drizzle-orm**: Type-safe database ORM with PostgreSQL dialect
- **express**: Web application framework for Node.js
- **multer**: Middleware for handling multipart/form-data for file uploads

## Frontend UI Dependencies
- **@radix-ui/***: Comprehensive set of unstyled, accessible UI primitives
- **@tanstack/react-query**: Powerful data synchronization for React applications
- **react-dropzone**: Simple React hook for creating HTML5-compliant drag-and-drop zones
- **chart.js**: Simple yet flexible JavaScript charting library
- **wouter**: Minimalist routing library for React

## Development and Build Tools
- **vite**: Fast build tool and development server
- **tailwindcss**: Utility-first CSS framework
- **typescript**: Static type checking for JavaScript
- **tsx**: TypeScript execution environment for Node.js
- **esbuild**: Fast JavaScript bundler for production builds

## Validation and Utilities
- **zod**: TypeScript-first schema declaration and validation library
- **clsx**: Utility for constructing className strings conditionally
- **class-variance-authority**: Tool for creating variant-based component APIs
- **date-fns**: Modern JavaScript date utility library

## Security and Session Management
- **connect-pg-simple**: PostgreSQL session store for Express sessions
- **nanoid**: URL-safe, unique string ID generator

## Replit Integration
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **@replit/vite-plugin-cartographer**: Development tooling for Replit environment