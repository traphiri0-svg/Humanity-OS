# HUMANITY OS — IMPACTLINK ONE prototype v0.1

A responsive, local-first interactive demonstration for coordinating needs, resources, assignments and evidence across three pilot missions: essential resources, employment and disaster response.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

To build a static production bundle:

```bash
npm run build
npm run preview
```

## What's included
- Responsive React/Vite demo dashboard.
- Sample needs across all three missions.
- Search and mission filters.
- Register a demo need.
- Link a sample resource.
- Update workflow status.
- Add demonstration evidence notes.
- Supabase/PostgreSQL starter schema with organisation membership and RLS policies.
- Product requirements, founding package and IP research plan.

## Important limitations
- The UI currently uses in-memory sample data. Refreshing the page resets changes.
- It is not connected to Supabase, authentication, email, SMS, payment services, maps or AI.
- The SQL is an initial schema, not a production security certification. It requires expert review and additional policies/triggers/storage controls before real data is used.
- No real emergency response should be coordinated through this prototype.
- Do not enter personal, medical, identity, beneficiary or exact shelter-location data.

## Connect Supabase (next engineering step)
1. Create a new Supabase project.
2. Open SQL Editor and review `supabase/schema.sql` with a developer/security reviewer.
3. Apply the reviewed schema to the new project.
4. Configure authentication and private storage buckets with strict policies.
5. Add environment variables only through a local `.env` file (never commit secrets):

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

6. Implement authentication, organisation onboarding and database CRUD. Do not use a service-role key in the browser.
7. Run tenant-isolation and role-permission tests before any pilot.

## Suggested GitHub setup
Create a private repository named `humanity-os-impactlink-one`, upload the project contents (not `node_modules`), and protect the default branch. Add issues for auth, organisations, needs, resources, assignments, evidence, review, audit, privacy and testing.
