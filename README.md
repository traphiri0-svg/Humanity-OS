# HUMANITY OS — IMPACTLINK ONE (v0.2)

A React + Vite starter integrated with Supabase Auth and the existing HUMANITY OS PostgreSQL schema.

## Included
- Email/password sign-up and sign-in through Supabase Auth.
- Organisation workspace creation through a narrowly scoped owner-bootstrap RPC.
- Read and create needs using the existing `organisations` and `needs` tables.
- Read the signed-in organisation's resource records.
- Responsive interface and safe environment-variable setup.

## Important before running
1. Keep your existing Supabase project and tables. Do not rerun the original schema just because you use this ZIP.
2. In Supabase SQL Editor, run `supabase/migrations/202701010001_create_organisation_owner_rpc.sql` once. It fixes the first-owner membership bootstrap gap in the supplied RLS policies.
3. In Supabase Authentication settings, choose whether email confirmation is required. If enabled, confirm the signup email before signing in.
4. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from Supabase Project Settings → API.
5. Never use the `service_role` key in a browser app or commit secrets to GitHub.
6. Install dependencies and run:

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
```

## Database mapping
The app uses the existing schema names and enum values:
- `organisations`: organisation workspace
- `needs`: request records
- `resources`: resource list

The app currently selects the first organisation visible to the signed-in user. A multi-organisation switcher, invitation workflow, resource creation, assignments, evidence uploads, outcome verification, audit triggers and dispute screens are not yet implemented.

## Security notes
- Browser code uses only the Supabase anon/public key; RLS must remain enabled.
- The owner-bootstrap function only creates an organisation for `auth.uid()` and inserts that same user as `owner`.
- Do not enter beneficiary names, identity numbers, medical details, precise shelter locations or live emergency information in this prototype.
- Have the RLS policies, storage policies, audit immutability, privacy impact assessment and tenant isolation tested before any real-world pilot.
