# Local demo accounts

These checked-in profiles are for local development only. The local DB setup imports them without contacting a production database.

| Profile | Email | Password |
| --- | --- | --- |
| Stacy | `n@n.com` | `123` |
| Demo | `d@d.com` | `123` |
| Alex | `op@op.com` | `123` |

Start the app with `npm start` from the repository root; it starts local MongoDB, the backend, and the frontend together. Run `npm run db:local` from `backend` only when you want to start MongoDB by itself. These credentials are public development credentials and must not be used in a deployed environment.
