# COMP3133 – Lab Test 1 – Real-Time Chat Application

**Student Name:** Gabriel Aparicio  
**Student ID:** 101419420  
**Course:** COMP3133  
**Technologies Used:** Node.js, Express, Socket.io, MongoDB, Mongoose, Bootstrap, jQuery

---

## Project Overview

This project is a real-time chat application built using **Express** and **Socket.io**.

Users can:

- Create accounts (Signup)
- Login using stored credentials
- Join and leave chat rooms
- Send and receive group messages
- Send private messages
- View typing indicators
- Logout securely

All chat history (group and private) is stored in **MongoDB**.

---

## Installation & Setup

### 1) Install dependencies

```bash
npm install
```

### 2) Start MongoDB (Docker)

```bash
docker run -d -p 27017:27017 --name mongo-lab mongo
```

If the container already exists:

```bash
docker start mongo-lab
```

### 3) Start the server

```bash
npm run dev
```

### 4) Open in browser

- http://localhost:3000/view/signup.html
- http://localhost:3000/view/login.html
- http://localhost:3000/view/chat.html

---

## ✅ Features Implemented

###  Authentication
- Signup with **unique username validation**
- Login credential verification
- User session stored using `localStorage`
- Logout clears session

###  Room-Based Chat
- Join predefined rooms
- Leave rooms
- Send messages within selected room
- Users only see messages from the room they joined
- Room messages saved to MongoDB

###  Private Messaging
- Send direct messages to other users
- Private messages saved to MongoDB
- Typing indicator for 1-to-1 chat
- Send messages by pressing **Enter** (room + private)

###  Typing Indicators
- Room typing indicator
- Private chat typing indicator

### MongoDB Integration
- Users collection
- GroupMessages collection
- PrivateMessages collection
- All messages stored with timestamps

---

## Database

**Database Name:** `comp3133_chat`

### Collections

**Users**
- username
- firstname
- lastname
- password
- createdon

**GroupMessages**
- from_user
- room
- message
- date_sent

**PrivateMessages**
- from_user
- to_user
- message
- date_sent

---

##  Project Structure

```
models/
  User.js
  GroupMessage.js
  PrivateMessage.js

public/
  chat.js

view/
  signup.html
  login.html
  chat.html

server.js
.env
package.json
```

---

## Screenshots (Included in Submission Document)

- Signup (success)
- Duplicate username validation (error)
- Login (success)
- localStorage session (DevTools)
- Join room + group messaging
- Private messaging
- Typing indicators (room + private)
- MongoDB collections: `users`, `groupmessages`, `privatemessages`

---

## Summary

This application satisfies the lab requirements by implementing:

- Real-time communication using Socket.io  
- Room-based messaging  
- Private messaging with typing indicators  
- MongoDB message persistence  
- User authentication + localStorage session  
- Logout functionality

