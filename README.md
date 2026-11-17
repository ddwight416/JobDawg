# JobDawg

JobDawg helps University of Georgia students find and track jobs, internships, and volunteer opportunities. Users can manage applications and deadlines, enter preferences, and receive curated recommendations.

## Team

| Member | GitHub | Role |
| --- | --- | --- |
| Aiden Mori-Lair | `akira23456` | Project Leader |
| Andrew Babatunde | `andrew-babatunde2004` | Project Manager |
| Dont'e Dwight | `ddwight416` | GitHub Captain |

## Features

- Signup, email verification, login, and protected pages.
- A MongoDB opportunity tracker with create, read, update, and delete operations. Only owners can edit or delete their opportunities.
- Application status and deadline tracking, including an email action for deadline information.
- A preferences questionnaire and optional Gemini resume parsing.
- Gemini-curated jobs that users can save as **Interested**, mark **Applied**, or dismiss as **Not interested**. Saving a recommended job requests a Gemini summary email and schedules a Resend reminder for two days later. Applying or deleting the job cancels a pending reminder.
- Responsive pages, mobile navigation, and a custom not-found page.

## Technology stack and structure

| Area | Technology |
| --- | --- |
| UI and routing | Next.js 16 App Router, React 19, TypeScript |
| Styling | Tailwind CSS 4 and global CSS |
| Authentication | NextAuth 5 credentials provider and bcryptjs |
| Database | MongoDB and Mongoose |
| External APIs | Google Gemini and Resend |

```text
jobdawg/
  src/
    app/          App Router pages and API route.ts handlers
    components/   Forms, navigation, Card, job lists, and tracker UI
    models/       Mongoose User and Opportunity schemas
    lib/          Gemini, email, validation, and recommendation logic
    auth.ts       NextAuth configuration
    proxy.ts      Private page route protection
  public/         Static assets
```

See [`package.json`](jobdawg/package.json) for exact versions and the `dev`, `build`, `start`, and `lint` scripts.

## Run locally

From `jobdawg`, run `npm install`, copy `.env.example` to `.env.local`, fill in the values, and run `npm run dev`. Open `http://localhost:3000`. Keep `.env.local` private.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `AUTH_SECRET` | NextAuth signing secret |
| `GEMINI_KEY` | Gemini key for recommendations, resume parsing, and summaries |
| `GEMINI_MODEL` | Optional model override |
| `GEMINI_SEARCH` | Set to `1` to enable grounded posting search when available |
| `RESEND_KEY` | Resend API key |
| `RESEND_FROM_EMAIL` | Verified sender address |
| `AUTH_URL` or `NEXTAUTH_URL` | Public URL for verification links when deployed |

Signup requires a working email sender so new users can verify their account before logging in.

## Client routes

| Route | Purpose |
| --- | --- |
| `/` | Public splash page or signed-in home |
| `/jobs` | Curated jobs or preferences prompt |
| `/login`, `/signup` | Authentication forms |
| `/verify-email` | Verify email or request a new link |
| `/preferences` | Questionnaire and resume upload |
| `/tracker` | Tracked opportunities |
| `/tracker/add` | Create an opportunity |
| `/tracker/[id]/edit` | Edit an owned opportunity |

Invalid page routes render the custom not-found page.

## API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/signup` | Create account and send verification email |
| `POST` | `/api/verify-email` | Verify token |
| `POST` | `/api/resend-verification` | Send another verification link |
| `GET`, `POST` | `/api/auth/[...nextauth]` | NextAuth handlers |
| `GET`, `POST` | `/api/opportunities` | List or create opportunities |
| `GET`, `PUT`, `DELETE` | `/api/opportunities/[id]` | Read, edit, or delete an opportunity |
| `POST` | `/api/opportunities/[id]` | Email deadline information |
| `GET`, `PUT` | `/api/preferences` | Read or save preferences |
| `POST` | `/api/preferences/resume` | Extract preference values from a resume |
| `GET`, `POST` | `/api/recommendations` | Load cached or generate fresh matches |
| `POST` | `/api/recommendations/save` | Save match and request summary email |
| `POST` | `/api/recommendations/apply` | Mark match as applied |
| `POST` | `/api/recommendations/dismiss` | Hide match |
| `POST` | `/api/recommendations/restore` | Restore hidden match |

Handlers validate requests and return JSON with HTTP status codes. Private actions check the session; editing and deleting also check ownership.

## Database models

**User** (`jobdawg/src/models/userSchema.ts`) stores username, unique email, bcrypt-hashed password, verification state, preferences, cached recommendations, and dismissed/hidden jobs. Verification tokens are random; only their hashes and expiration times are stored.

**Opportunity** (`jobdawg/src/models/opportunitySchema.ts`) stores owner ID, type, title, organization, location, work mode, pay, deadline, application link, skills, description, status, image, source, and timestamps. The owner ID supports access checks.

## Implementation and project story

Forms send JSON to App Router API handlers. The handlers connect to MongoDB through Mongoose, validate input, await database operations, and return responses. The tracker loads its list into React state and updates visible rows after changes. `src/proxy.ts` protects private pages, and API handlers check sessions directly.

The project combines authenticated CRUD, persistent application tracking, curated recommendations, and email flows. Integrating these required coordinating server session checks with client state and keeping recommended jobs linked to tracker entries. Email verification and job summaries needed clear handling when an external provider fails. A saved job remains saved even if its summary email fails.

Future improvements include a background email queue with retries, stronger protection against simultaneous duplicate saves, and more verified live posting links.

## Acknowledgements

Built for CSCI 4300 Web Programming at the University of Georgia. The splash page credits the UGA Arch photograph to goingstuckey under CC BY-NC-SA 2.0. 
