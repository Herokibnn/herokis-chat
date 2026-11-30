# Herokis Chat

A real-time chatting web application built with React, TypeScript, Tailwind CSS, and Firebase (Authentication + Cloud Firestore) on the `herokis` Firebase project.

## Features

- **Authentication**: Google Sign-In, Email/Password sign up & sign in, and Guest (anonymous) login.
- **Real-time Channels**: Live room list with latest message previews and ability to create/delete channels.
- **Real-time Messaging**: Instant message streaming via Firestore `onSnapshot`, grouped messages, day dividers, and inline edit/delete for your own messages.
- **Security Rules**: Strict `firestore.rules` validating authentication, ownership, schema fields, and string length limits.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your `herokis` Firebase Web SDK config values.
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```
