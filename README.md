# Chat Workplace - Full-Stack Real-Time Chat Application

A modern, full-stack real-time chat application built with React, TypeScript, Node.js, and Socket.IO. This project demonstrates advanced patterns, clean architecture, and professional development practices for both frontend and backend.

## Features

### Frontend (React + TypeScript)

- **Real-time messaging** with Socket.IO
- **Offline-first architecture** with IndexedDB
- **Modern React patterns** (Custom hooks, Context API)
- **TypeScript** for type safety
- **Virtual scrolling** for performance
- **Message persistence** and sync
- **Clean architecture** with separated concerns

### Backend (Node.js + TypeScript)

- **REST API** with Express.js
- **Real-time WebSocket** communication
- **PostgreSQL** database with TypeORM
- **JWT Authentication**
- **TypeScript** throughout
- **Modular architecture**
- **Socket.IO** for real-time features

## Project Structure

```
chat-workplace/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # React Context providers
│   │   ├── hooks/          # Custom React hooks
│   │   ├── core/           # Core business logic
│   │   │   ├── db/        # IndexedDB operations
│   │   │   ├── socket/    # Socket.IO client
│   │   │   ├── http/      # HTTP client
│   │   │   └── worker/    # Web Workers
│   │   ├── utils/          # Utility functions
│   │   ├── constants/      # Application constants
│   │   └── types/          # TypeScript definitions
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── routes/         # API routes
│   │   ├── models/         # Database models (TypeORM)
│   │   ├── services/       # Business logic
│   │   ├── socket/         # Socket.IO handlers
│   │   ├── middleware/     # Express middleware
│   │   └── lib/            # Utilities
│   └── package.json
└── README.md
```

## Quick Start

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL database
- npm or yarn

### 1. Clone the repository

```bash
git clone https://github.com/your-username/chat-workplace.git
cd chat-workplace
```

### 2. Setup Backend

```bash
cd server
npm install

# Copy environment template
cp .env.example .env
# Edit .env with your database credentials

# Run database migrations (if any)
npm run build
npm start
```

### 3. Setup Frontend

```bash
cd client
npm install
npm run dev
```

### 4. Open the application

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000

## Development

### Backend Development

#### Environment Variables

Create a `.env` file in the `server` directory:

```bash
PORT=4000
DATABASE_URL=postgres://username:password@localhost:5432/chatapp
JWT_SECRET=your_super_secret_jwt_key
```

#### Available Scripts

```bash
npm run dev        # Development with hot reload
npm run build      # Build TypeScript
npm run start      # Start production server
npm run type-check # Type checking only
```

#### Database Setup

1. Create PostgreSQL database
2. Update DATABASE_URL in .env
3. The app will auto-create tables using TypeORM

### Frontend Development

#### Available Scripts

```bash
npm run dev        # Development server
npm run build      # Production build
npm run preview    # Preview production build
npm run lint       # Lint code
```

#### Key Architecture Patterns

- **Custom Hooks**: Decomposed complex components into focused hooks
- **Repository Pattern**: Clean data access layer
- **Provider Pattern**: Centralized state management
- **Worker Pattern**: Background sync operations

### Custom Hooks (Frontend)

The project demonstrates advanced React patterns:

- `useMessageState`: Core message state management
- `useMessageSync`: Background synchronization
- `useSocketMessages`: Real-time message handling
- `useMessageLoader`: Message pagination and loading
- `useMessageSender`: Message sending logic

## 📱 API Documentation

### Authentication Endpoints

```
POST /api/auth/register  # User registration
POST /api/auth/login     # User login
POST /api/auth/refresh   # Refresh JWT token
```

### Chat Endpoints

```
GET    /api/chat/conversations    # Get user conversations
GET    /api/chat/messages/:id     # Get conversation messages
POST   /api/chat/messages         # Send message
```

### WebSocket Events

```
message:new      # New message received
user:online      # User came online
user:offline     # User went offline
conversation:read # Mark conversation as read
```
