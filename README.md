# ConnectMinds

ConnectMinds is a MERN knowledge-sharing application that brings technical
contributions, peer learning, communities, and competitions into one place.

## Overview and problem statement

Learning resources, technical discussions, and potential collaborators are
often spread across separate tools. ConnectMinds provides a shared space where
members can publish knowledge, find people with related interests, and learn
through Circles and competitions.

## Goals and target users

The project is intended to:

- Make it easier for members to share practical technical knowledge.
- Support peer learning through profiles, follows, Circles, and discussions.
- Provide structured opportunities to practise through quizzes and coding
  challenges.

The application is designed for learners, developers, and technology
practitioners who want to share expertise or learn with a community.

## Core features

- Account registration, email verification, login, profile setup, and editing.
- Public, followers-only, and Circle-only posts with attachments, comments,
  reactions, and saved resources.
- Member discovery, follow relationships, and a personalized network.
- Public and private learning Circles with invitations, discussions, and
  projects.
- Quiz and coding competitions with registration, timed attempts, submissions,
  results, and leaderboards.
- Persistent notifications and protected administrative summary access.

Coding competition submissions remain pending evaluation because no code
execution evaluator is configured; the application does not fabricate coding
scores.

## Technology stack

- Frontend: React, Vite, Tailwind CSS, Zustand, React Router.
- Backend: Node.js, Express, Mongoose, Zod, JWT, and bcryptjs.
- Database: MongoDB.
- Testing: Vitest, Supertest, and MongoMemoryServer.

## Application architecture

The React single-page application calls the Express API through a shared Axios
client. Express routes validate request bodies, authenticate protected
requests, and call application services. Services use Mongoose models to read
and write MongoDB documents. Authorization for private posts, attachments, and
Circles is enforced by the backend.

```text
React pages and components
          |
          v
Axios API services (access token + refresh-cookie handling)
          |
          v
Express routes -> middleware/validation -> services -> Mongoose models
                                                       |
                                                       v
                                                    MongoDB
```

## Project structure

```text
backend/
  src/
    config/          Environment validation and database connection
    controllers/     HTTP handlers
    middleware/      Authentication, authorization, validation, uploads
    models/          Mongoose schemas
    routes/          Express API route definitions
    services/        Application and persistence logic
    utils/           Shared helpers
    validators/      Zod request schemas
  scripts/           Explicitly invoked demo seed and cleanup commands
  tests/             Unit and integration tests
  uploads/           Local uploaded/demo attachment files (ignored by Git)
  vitest.config.js   Backend test configuration
frontend/
  public/            Static assets
  src/
    components/      Shared UI and feature components
    pages/           Route-level screens
    routes/          Frontend route configuration
    services/        Backend API clients
    store/           Client authentication state
    utils/           Shared frontend helpers
  eslint.config.js   Lint configuration
  vite.config.js    Vite and Tailwind configuration
```

The backend and frontend are independent npm projects with separate package
manifests and lockfiles.

## Authentication and security

- Passwords are hashed before persistence.
- Email verification and password-reset codes are stored as hashes.
- Short-lived JWT access tokens are paired with HttpOnly refresh cookies.
- Refresh sessions support rotation and revocation.
- Authentication endpoints are rate-limited and request bodies are validated.
- Administrative permissions are checked against the active database account,
  not trusted from a JWT role claim.
- Private post and file access is checked on the server against current follow
  and Circle membership state.
- Private Circles are not discoverable by unrelated users and do not permit
  direct joining.

## Database design overview

MongoDB documents are modeled with Mongoose. The main collections/models are:

- `User`, including member profile and account state.
- `Post`, `Comment`, and `Follow` for knowledge sharing and relationships.
- `Upload` for file metadata and access control.
- `Circle`, which contains member roles, invitations, discussions, and projects.
- `Competition` and `CompetitionAttempt` for registration and participation.
- `Notification` for persistent activity notifications.
- `RefreshSession` and `VerificationToken` for authentication lifecycle data.

References between users and content allow the API to enforce ownership and
visibility rules. The backend tests use an isolated in-memory MongoDB instance.

## Main application workflows

1. A member registers, verifies an email address, logs in, and completes a
   profile.
2. A member creates a post, selects its visibility, and may attach supported
   resources. The feed applies visibility rules before returning posts.
3. Members discover and follow one another, join public Circles, or accept
   invitations to private Circles.
4. Circle members discuss topics and collaborate on projects.
5. Members register for competitions, start timed attempts, submit answers, and
   view available results and leaderboards.
6. Members receive persistent notifications for supported interactions and can
   mark them read.

## Prerequisites

- Node.js `^20.19.0` or `>=22.12.0` and npm (the Vite runtime requirement).
- A local MongoDB instance or a dedicated non-production development database.
- SMTP settings only when testing email verification or password recovery.

Never point local development or seed commands at production data. The server
does not run seeders automatically.

## Environment configuration

If local environment files do not already exist, copy the examples and replace
the placeholders locally. Do not commit credentials or connection strings.

### Backend: `backend/.env`

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Runtime mode: `development`, `production`, or `test`; defaults to `development`. |
| `PORT` | HTTP port; defaults to `5000`. |
| `MONGODB_URI` | MongoDB connection string for a dedicated development/test database. |
| `CLIENT_URL` | Frontend origin allowed by CORS, for example `http://localhost:5173`. |
| `JWT_ACCESS_SECRET` | Access-token signing secret; at least 32 characters. |
| `JWT_ACCESS_EXPIRES_IN` | Access-token lifetime; defaults to `15m`. |
| `REFRESH_TOKEN_DAYS` | Refresh-session lifetime in days; defaults to `7`. |
| `COOKIE_NAME` | Refresh-cookie name; defaults to `connectminds_refresh`. |
| `EMAIL_HOST` | SMTP server hostname; optional unless sending email. |
| `EMAIL_PORT` | SMTP server port; optional unless sending email. |
| `EMAIL_USER` | SMTP username; optional unless sending email. |
| `EMAIL_PASS` | SMTP password; optional unless sending email. |
| `EMAIL_FROM` | Sender identity for outgoing email. |
| `OTP_HASH_SECRET` | Secret used to hash verification/reset codes; at least 32 characters. |
| `DEMO_USER_PASSWORD` | Seed-only; set a unique 20–72 UTF-8 byte value locally before running the demo-user seeder. |

### Frontend: `frontend/.env`

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API base URL; defaults to `http://localhost:5000/api`. |

The tracked `.env.example` files contain placeholders only. The backend validates
required values on startup; email settings are optional when email delivery is
not being tested.

## Backend setup and execution

```bash
cd backend
npm install
# First-time setup only; this does not overwrite an existing local .env:
test -e .env || cp .env.example .env
npm run dev
```

`npm start` runs the backend without the development file watcher.

## Frontend setup and execution

In another terminal:

```bash
cd frontend
npm install
# First-time setup only; this does not overwrite an existing local .env:
test -e .env || cp .env.example .env
npm run dev
```

Vite serves the frontend on port `5173` by default. Set the backend
`CLIENT_URL` to the exact frontend origin.

## API overview

Feature API routes are under `/api`; protected routes require authentication.

| Route group | Purpose |
| --- | --- |
| `/api/auth` | Registration, verification, login, refresh, logout, and password recovery. |
| `/api/users` | Profiles, member search, suggestions, and follow relationships. |
| `/api/posts` | Feed, post creation/editing/deletion, reactions, and saved posts. |
| `/api/comments` | Post comments and replies. |
| `/api/uploads` | Validated uploads and authorized attachment access. |
| `/api/circles` | Circle discovery/management, membership, invitations, discussions, and projects. |
| `/api/competitions` | Competition listing/management, registration, attempts, results, and leaderboards. |
| `/api/notifications` | Notification listing, unread count, and read state. |
| `/api/admin` | Database-authorized administrative summary endpoints. |

`GET /api/health` is available for a basic API health check. Private Circle
invitations use `GET /api/circles/invitations` and
`POST /api/circles/:id/invitations`. Competition hosts can update eligible
upcoming competitions with `PATCH /api/competitions/:id` and cancel them with
`POST /api/competitions/:id/cancel`.

## Testing

Run the complete backend suite using an isolated in-memory MongoDB database:

```bash
cd backend
npm test
```

Run frontend lint and production build:

```bash
cd frontend
npm run lint
npm run build
```

The backend integration tests do not require or connect to MongoDB Atlas. The
frontend package currently has lint and build scripts but no dedicated test
script.

## Screenshots and demonstration

### Authentication
| Login | Registration |
|-------|--------------|
| ![Login](docs/screenshots/login.png) | ![Registration](docs/screenshots/registration.png) |
| *User login with email and password* | *New account registration form* |

### Core application
| Home feed | User profile | Discover members |
|-----------|--------------|------------------|
| ![Home feed](docs/screenshots/home-feed.png) | ![Profile](docs/screenshots/profile.png) | ![Discover](docs/screenshots/discover.png) |
| *Personalized feed with posts and interactions* | *Member profile with posts and activity* | *Discover and follow other members* |

### Circles
| Circles overview | Public circles | Private circles |
|------------------|----------------|-----------------|
| ![Circles](docs/screenshots/circles.png) | ![Public circles](docs/screenshots/circles-public.png) | ![Private circles](docs/screenshots/circles-private.png) |
| *Learning circles listing* | *Public circles available to join* | *Private circles with invitation access* |

### Competitions and notifications
| Competitions | Notifications |
|--------------|---------------|
| ![Competitions](docs/screenshots/competitions.png) | ![Notifications](docs/screenshots/notifications.png) |
| *Quiz and coding competitions with registration* | *Persistent activity notifications* |

All screenshots captured from a running development environment using safe demo accounts. No real member data or credentials are displayed.

## Known limitations

- Coding challenge submissions remain pending evaluation; no code runner is
  configured.
- Email delivery requires valid SMTP settings.
- The production build currently emits a non-fatal large JavaScript chunk
  warning.
- Browser-level end-to-end coverage is not configured in the frontend package.

## Future improvements

- Add a secure, sandboxed coding evaluator before scoring code challenges.
- Add browser end-to-end coverage for key member workflows and responsive
  layouts.
- Review code splitting to reduce the production JavaScript bundle warning.
- Add verified screenshots and a short demonstration for the project README.

## AI development tools and Code0 experience

This section does not claim that a particular AI extension has been used.
**Code0 development activities will be documented after the required Code0
extension is used.** The later report will include 3–5 real activities, their
prompts, independent verification, and outcomes.
