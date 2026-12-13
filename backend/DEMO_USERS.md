# Synthetic demo users

The user seeder creates 100 clearly fictional, verified, active user accounts. The separate community seeder can then create demo knowledge posts and community activity using only those tagged users.

## Safety

- The command is never run by the application server.
- Set `NODE_ENV` explicitly to `development` or `test`.
- Seeding and cleanup require their respective confirmation flags.
- Normal database mode accepts a local MongoDB URI (`localhost`, `127.0.0.1`, or `::1`) or an Atlas `mongodb+srv` URI ending in `.mongodb.net`. Both require the exact database name `connectminds_dev` or `connectminds_test`; ambiguous, production, and other remote targets are refused.
- Atlas seeding requires both `--confirm-demo-seed` and `--confirm-atlas-demo-seed`. Atlas cleanup requires both `--confirm-demo-user-cleanup` and `--confirm-atlas-demo-user-cleanup`.
- Community Atlas seeding and cleanup use separate confirmation pairs: `--confirm-demo-community-seed` with `--confirm-atlas-demo-community-seed`, and `--confirm-demo-community-cleanup` with `--confirm-atlas-demo-community-cleanup`.
- `--memory` is available only with `NODE_ENV=test` and uses a disposable in-memory MongoDB instance.
- Community data is never created at application startup. Its cleanup uses the exact internal community seed marker, preserves 100 demo users, and retains/unmarks content with later user activity rather than deleting that activity.
- If a reserved demo email already belongs to an unseeded account, seeding stops without changing that account.

## Seed accounts

The seed creates 100 clearly fictional accounts using reserved `example.test`
addresses. Before running `seed:demo-users`, configure `DEMO_USER_PASSWORD`
locally through an ignored `backend/.env` file or a secure environment-variable
mechanism. The seed command requires a unique value of 20–72 UTF-8 bytes and
never prints it; only its password hash is stored. Do not reuse a real account
password or add the value to tracked files, logs, or screenshots.

All generated demo accounts share the configured local seed password. Keep it
available only in a local secret manager or other secure store when you need to
sign in to those accounts.

## Commands

For a local development MongoDB configured in the backend environment:

```sh
NODE_ENV=development npm run seed:demo-users -- --confirm-demo-seed
NODE_ENV=development npm run clean:demo-users -- --confirm-demo-user-cleanup
```

After the 100 demo users exist, seed the community separately:

```sh
NODE_ENV=development npm run seed:demo-community -- --confirm-demo-community-seed
NODE_ENV=development npm run clean:demo-community -- --confirm-demo-community-cleanup
```

For an Atlas development URI, include the dedicated database name in the URI path (for example, `/connectminds_dev`) and run:

```sh
NODE_ENV=development npm run seed:demo-users -- --confirm-demo-seed --confirm-atlas-demo-seed
NODE_ENV=development npm run clean:demo-users -- --confirm-demo-user-cleanup --confirm-atlas-demo-user-cleanup
```

The community commands require their own explicit Atlas confirmations:

```sh
NODE_ENV=development npm run seed:demo-community -- --confirm-demo-community-seed --confirm-atlas-demo-community-seed
NODE_ENV=development npm run clean:demo-community -- --confirm-demo-community-cleanup --confirm-atlas-demo-community-cleanup
```

To create one ongoing demo quiz with three synthetic, server-scored leaderboard entries:

```sh
NODE_ENV=development npm run seed:live-competition -- --confirm-live-competition-seed --confirm-atlas-live-competition-seed
NODE_ENV=development npm run clean:live-competition -- --confirm-live-competition-cleanup --confirm-atlas-live-competition-cleanup
```

The live competition fixture requires the 100 tagged demo users, uses three of those accounts as participants, and does not modify user records. Its separate cleanup removes only records carrying the exact live-competition seed marker; it leaves demo users and any unmarked attempts untouched.

Never copy a production URI into the development environment. The seeder refuses a missing or non-allow-listed database name.

To exercise the command against a disposable in-memory database:

```sh
NODE_ENV=test npm run seed:demo-users -- --confirm-demo-seed --memory
```

The community fixture is verified by `npm test` against an in-memory MongoDB after the user seeder has populated its 100-user fixture. It creates 200 posts (40 AI/ML, 40 web, 30 data science, 25 cloud/DevOps, 20 cybersecurity, 25 programming/DSA, and 20 UI/UX/mobile/database), 600 follows, 450 likes, 160 saves, 220 top-level comments plus 40 replies, 20 Circles, and 10 competitions. Generated TXT documents are actual local files; GitHub/documentation/video resources use verified public URLs.

Private Circles support invitations in the application, but the community fixture creates no pending invitations; its private sample Circles contain only their creator. Coding challenges are created without attempts or scores; no code execution/evaluation service is connected. AI/ML knowledge challenges use the existing quiz competition type. The application stores persistent notifications for supported follow, like, comment, and reply interactions; the fixture does not promise a particular notification count.

Community cleanup removes only tagged generated records. If a seeded post, Circle, or competition has acquired unseeded comments, members, projects, participants, or attempts, cleanup preserves and unmarks it; associated uploaded files are retained with preserved posts. Cleanup never removes the 100 demo users.
