# Bob's Corn Challenge 🌽

A full-stack application implementing a rate-limited corn purchasing system for farmer Bob. This project demonstrates advanced rate limiting techniques using Redis and provides a modern React frontend for corn purchasing.

## Overview

Farmer Bob has a fair policy: customers can buy at most 1 corn per minute. This application implements both the backend rate limiting system and a user-friendly frontend interface for purchasing corn.

## Architecture

### Backend (Node.js + Express + TypeScript)
- **Rate Limiter**: Redis-based sliding window rate limiting (1 corn per minute per client)
- **API Endpoints**: 
  - `POST /api/buy` - Purchase corn with rate limiting
  - `GET /api/corn` - Get total corn count
- **Storage**: Redis for rate limiting and corn count tracking

### Frontend (Next.js + React + TypeScript)
- **UI**: Clean, responsive interface with Tailwind CSS
- **Real-time Updates**: Live corn count display with animations
- **Error Handling**: Toast notifications for user feedback
- **Rate Limit Awareness**: Visual feedback when rate limits are hit

## Features

### Rate Limiting Implementation
- **Sliding Window Algorithm**: Uses Redis with TTL for precise 60-second windows
- **Per-Client Tracking**: Each client has independent rate limits
- **Atomic Operations**: Redis transactions ensure data consistency
- **Graceful Degradation**: Proper error handling and fallbacks

### Frontend Features
- **Intuitive Interface**: Single-click corn purchasing
- **Visual Feedback**: Animated corn counter and loading states
- **Real-time Updates**: Automatic refresh of corn totals
- **Responsive Design**: Works on desktop and mobile devices
- **Error Notifications**: Clear messaging for rate limit violations

## Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: Redis
- **Testing**: Jest + Supertest

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React Hooks
- **Notifications**: React Toastify

### Infrastructure
- **Containerization**: Docker + Docker Compose
- **Monitoring**: Redis Insight for debugging

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development)

### Running with Docker (Recommended)
```bash
# Clone the repository
git clone <repository-url>
cd bobscorn-challenge-v1

# Start all services
docker-compose up --build

# Access the application
# Frontend: http://localhost:3000
# Backend: http://localhost:5000
# Redis Insight: http://localhost:5540
```

### Local Development
```bash
# Start Redis
docker-compose up redis

# Backend development
cd backend
npm install
npm run dev

# Frontend development (new terminal)
cd frontend
npm install
npm run dev
```

## API Documentation

### POST /api/buy
Purchase corn with rate limiting.

**Request:**
```json
{
  "clientId": "unique-client-id"
}
```

**Response (Success - 200):**
```json
{
  "message": "total corn",
  "total": 5
}
```

**Response (Rate Limited - 429):**
```json
{
  "error": "Too Many Requests"
}
```

### GET /api/corn
Get total corn count for demo client.

**Response:**
```json
{
  "message": "total corn",
  "total": 10
}
```

## Rate Limiting Algorithm

The rate limiter implements a sliding window approach:

1. **Key Strategy**: `rate:corn:{clientId}` tracks requests per client
2. **Window Size**: 60 seconds with automatic TTL expiration
3. **Limit**: Maximum 1 corn purchase per window
4. **Atomic Operations**: Uses Redis MULTI/EXEC for consistency
5. **TTL Management**: Automatic expiration and renewal

## Testing

### Backend Tests
```bash
cd backend
npm test                 # Run all tests
npm run test:watch      # Watch mode
npm run test:coverage   # With coverage report
```

**Test Coverage**: 100% for core business logic (rate limiter & Redis client)

### Frontend Tests  
```bash
cd frontend
npm test                 # Run all tests
npm run test:watch      # Watch mode
npm run test:coverage   # With coverage report
```

**Test Coverage**: 91.66% overall coverage
- **Hooks**: 96.42% coverage (useBuyCorn, useGetCorn)
- **Components**: 75% coverage (CornBuyer)

**Test Suites**:
- Hook tests (API calls, error handling, loading states)
- Component tests (rendering, user interactions, accessibility)

### Manual Testing
1. Open the frontend at `http://localhost:3000`
2. Click "Buy Corn" - should succeed (200 response)
3. Click again immediately - should be rate limited (429 response)
4. Wait 60 seconds and try again - should succeed

## Monitoring

- **Redis Insight**: Available at `http://localhost:5540`
- **Frontend Toast**: Real-time user feedback for all operations
