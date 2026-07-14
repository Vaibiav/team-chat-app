# Team Chat App

A real-time team chat application (Slack-simplified) built with the **MERN stack** and **Socket.IO**. Supports user authentication, group chat, and one-to-one private messaging with live online-status updates.

## Features

- User registration and login with JWT authentication
- Password hashing with bcrypt
- Create and join group chats
- One-to-one private messaging
- Real-time message delivery via Socket.IO
- Live online/offline user status
- Logout

## Tech Stack

**Frontend:** React, React Router, Axios, Socket.IO Client
**Backend:** Node.js, Express, MongoDB, Mongoose, Socket.IO, JWT, bcrypt

## Project Structure

```
team-chat-app/
├── backend/
│   ├── config/db.js
│   ├── models/          # User, Group, Message
│   ├── controllers/     # authController, groupController, messageController
│   ├── routes/          # authRoutes, chatRoutes
│   ├── middleware/       # authMiddleware (JWT protection)
│   ├── socket/           # socketHandler (real-time events)
│   └── server.js
│
└── frontend/
    └── src/
        ├── api/           # axios instance
        ├── context/       # AuthContext
        ├── pages/         # Login, Register, Chat
        ├── App.jsx
        └── index.js
```

## Prerequisites

- Node.js (v18 or later recommended)
- MongoDB (running locally, or a MongoDB Atlas connection string)
- npm

## Installation & Setup

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd team-chat-app
```

### 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` with your own values:

```
PORT=5000
MONGO_URI=mongodb://localhost:27017/team-chat-app
JWT_SECRET=replace_this_with_a_long_random_secret
CLIENT_URL=http://localhost:3000
```

Start the backend:

```bash
npm run dev
```

The API will run at `http://localhost:5000`.

### 3. Frontend setup

Open a new terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

Edit `.env` if needed (defaults work for local development):

```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm start
```

The app will run at `http://localhost:3000`.

## API Reference

Base URL: `http://localhost:5000/api`

### Auth Routes (`/auth`)

| Method | Endpoint         | Access  | Description                          |
|--------|------------------|---------|---------------------------------------|
| POST   | `/auth/register` | Public  | Register a new user                   |
| POST   | `/auth/login`    | Public  | Log in and receive a JWT              |
| POST   | `/auth/logout`   | Private | Log out (marks user offline)          |
| GET    | `/auth/users`    | Private | Get all users except the current one  |

**Register — Request Body**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "secret123"
}
```

**Login — Request Body**
```json
{
  "email": "jane@example.com",
  "password": "secret123"
}
```

**Login/Register — Response**
```json
{
  "token": "<JWT>",
  "user": { "id": "...", "name": "Jane Doe", "email": "jane@example.com" }
}
```

### Group Routes (`/groups`) — all require `Authorization: Bearer <token>`

| Method | Endpoint   | Description                              |
|--------|-----------|-------------------------------------------|
| POST   | `/groups` | Create a new group                        |
| GET    | `/groups` | Get all groups the current user belongs to|

**Create Group — Request Body**
```json
{
  "name": "Engineering Team",
  "members": ["<userId1>", "<userId2>"]
}
```

### Message Routes (`/messages`) — all require `Authorization: Bearer <token>`

| Method | Endpoint                     | Description                              |
|--------|-------------------------------|-------------------------------------------|
| POST   | `/messages`                   | Send a message (to a group or a user)     |
| GET    | `/messages/group/:groupId`    | Get full chat history for a group          |
| GET    | `/messages/private/:userId`   | Get full chat history with a specific user |

**Send Message — Request Body (group chat)**
```json
{
  "content": "Hello team!",
  "groupId": "<groupId>"
}
```

**Send Message — Request Body (private chat)**
```json
{
  "content": "Hey, got a minute?",
  "receiverId": "<userId>"
}
```

## Socket.IO Events

| Event            | Direction        | Payload                                      | Description                          |
|-------------------|------------------|-----------------------------------------------|----------------------------------------|
| `user-online`      | Client → Server  | `userId`                                      | Registers the user as online on connect|
| `online-users`     | Server → Client  | `[userId, ...]`                                | Broadcasts the current online user list|
| `join-group`       | Client → Server  | `groupId`                                     | Joins a group's socket room             |
| `send-message`     | Client → Server  | `{ message, groupId? , receiverId? }`         | Sends a message for real-time delivery  |
| `receive-message`  | Server → Client  | `message`                                     | Delivers a new message to relevant users|

## Database Schema (MongoDB / Mongoose)

**User**
| Field     | Type    | Notes                     |
|-----------|---------|-----------------------------|
| name      | String  | required                    |
| email     | String  | required, unique            |
| password  | String  | required, hashed via bcrypt |
| isOnline  | Boolean | default: false              |

**Group**
| Field    | Type            | Notes                          |
|----------|-----------------|-----------------------------------|
| name     | String          | required                          |
| admin    | ObjectId (User) | group creator                     |
| members  | [ObjectId (User)] | all users in the group          |

**Message**
| Field    | Type              | Notes                                          |
|----------|-------------------|-------------------------------------------------|
| sender   | ObjectId (User)   | required                                         |
| content  | String            | required                                         |
| group    | ObjectId (Group)  | set for group messages, otherwise `null`         |
| receiver | ObjectId (User)   | set for private messages, otherwise `null`       |

