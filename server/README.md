# Expense Tracking App - Server

A robust Node.js/Express server for the Expense Tracking application with secure authentication, rate limiting, and error handling.

## Table of Contents

- [Setup](#setup)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
  - [Authentication](#authentication)
- [Error Handling](#error-handling)
- [Security Features](#security-features)

## Setup

### Prerequisites

- Node.js (v20 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. Clone the repository
2. Navigate to the server directory:
   ```bash
   cd server
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Copy the environment variables file:
   ```bash
   cp .env.sample .env
   ```
5. Update the `.env` file with your configurations
6. Start the development server:
   ```bash
   npm run dev
   ```

## API Documentation

### Authentication

#### Register User

- **URL**: \`POST /api/auth/register\`
- **Description**: Create a new user account
- **Request Body**:
  ```json
  {
    "name": "string",
    "email": "string",
    "password": "string"
  }
  ```
- **Response**: \`201 Created\`
  ```json
  {
    "_id": "string",
    "name": "string",
    "email": "string"
  }
  ```

#### Login

- **URL**: \`POST /api/auth/login\`
- **Description**: Authenticate user and get tokens
- **Request Body**:
  ```json
  {
    "email": "string",
    "password": "string"
  }
  ```
- **Response**: \`200 OK\`
  ```json
  {
    "_id": "string",
    "name": "string",
    "email": "string"
  }
  ```
- **Cookies Set**:
  - \`accessToken\`: JWT access token
  - \`refreshToken\`: JWT refresh token

#### Get User Profile

- **URL**: \`GET /api/auth/me\`
- **Description**: Get authenticated user's profile
- **Authentication**: Required
- **Response**: \`200 OK\`
  ```json
  {
    "_id": "string",
    "name": "string",
    "email": "string"
  }
  ```

#### Refresh Token

- **URL**: \`POST /api/auth/refresh-token\`
- **Description**: Get new access token using refresh token
- **Authentication**: Refresh token in cookies
- **Response**: \`200 OK\`
  ```json
  {
    "message": "Tokens refreshed successfully"
  }
  ```

#### Logout

- **URL**: \`POST /api/auth/logout\`
- **Description**: Logout user and invalidate tokens
- **Authentication**: Required
- **Response**: \`200 OK\`
  ```json
  {
    "message": "Logged out successfully"
  }
  ```

## Error Handling

The server implements a centralized error handling system with custom error classes:

- \`ValidationError\`: 400 Bad Request
- \`AuthenticationError\`: 401 Unauthorized
- \`ForbiddenError\`: 403 Forbidden
- \`NotFoundError\`: 404 Not Found
- \`ConflictError\`: 409 Conflict

Error responses follow this format:

```json
{
  "status": "fail" | "error",
  "message": "string",
  "errors": ["string"] // For validation errors
}
```

## Security Features

1. **Authentication**:

   - JWT-based authentication
   - Access and refresh token mechanism
   - Secure HTTP-only cookies
   - Token rotation on refresh

2. **Password Security**:

   - Bcrypt password hashing
   - Salt rounds configuration

3. **API Security**:

   - Rate limiting
   - CORS configuration
   - HTTP-only cookies
   - Secure headers

4. **Error Handling**:

   - Centralized error handling
   - Custom error classes
   - Sanitized error responses
   - Detailed logging

5. **Token Security**:
   - Short-lived access tokens
   - Refresh token rotation
   - Token invalidation on logout
   - Secure token storage
