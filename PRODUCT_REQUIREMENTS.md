# HUMANITY OS — IMPACTLINK ONE Product Requirements (v0.1)

## Product statement
ImpactLink One is a multi-organisation coordination workspace for registering needs, offering resources, matching supply to demand, assigning work, collecting evidence, resolving disputes and recording verified outcomes.

## First pilot
One controlled South African pilot with three mission types:
1. Essential resources: food and essential goods.
2. Employment: skills-based placements and paid/supervised tasks.
3. Disaster response: preparedness and non-live exercise coordination initially.

The first release must not be used as an emergency dispatch service, a beneficiary database, a payment wallet, a medical record system or a substitute for official emergency services.

## User roles
- Individual participant: view relevant network opportunities, accept assignments and submit evidence.
- Organisation owner/admin: manage organisation profile, members, needs, resources and assignments.
- Organisation member: coordinate approved requests and resources.
- Reviewer: assess evidence, request clarification, accept/reject evidence and manage disputes.
- Platform administrator: manage platform configuration and abuse reports; must not silently override organisation records.

## Core workflows
### A. Register a need
Required: mission, title, description, organisation, general location, priority. Do not collect beneficiary names, ID numbers, health information or exact shelter coordinates in MVP.

### B. Offer a resource
Required: resource type, description, quantity/scope, general location, availability and offering organisation.

### C. Match and assign
An organisation proposes a resource match. The relevant parties accept or reject it. A task assignment is created with clear scope, owner and due date.

### D. Submit evidence
A participant submits an evidence type, description, timestamp and private storage reference. Evidence files must be private by default. Redaction and access controls are required before production.

### E. Review and verify
Workflow states: claimed → documented → corroborated → verified, with disputed and reversed states. A single uploaded photo must not automatically create a verified outcome. Reviewers must record method, decision and supporting evidence. High-impact cases should require a second reviewer.

### F. Resolve disputes
An authorised party can raise a dispute. The record remains visible to authorised parties and cannot be erased by changing its status. Resolution, reviewer and timestamp are recorded.

## MVP functional requirements
- Email/password authentication (demo UI currently has no live authentication).
- Organisation creation and membership.
- Three mission categories.
- Need and resource registers.
- Search and mission filtering.
- Matching and assignment workflow.
- Evidence metadata and private file storage.
- Review and dispute workflow.
- Audit event history.
- Basic outcome reporting.
- Responsive web interface; mobile-friendly layout.

## Non-functional requirements
- Tenant isolation and least-privilege access.
- POPIA-aligned data minimisation and purpose limitation.
- Encryption in transit and at rest through managed infrastructure.
- Private evidence storage and expiring access links.
- Accessible, low-bandwidth-friendly interface.
- Localisation-ready strings and country/region fields.
- Reliable backups, monitoring, incident response and recovery testing.
- Clear user consent, correction, access and deletion request processes.

## MVP acceptance criteria
1. A user can create a demo need in one of the three mission categories.
2. A member can add a resource and propose a match.
3. An organisation admin can assign an action.
4. An assignee can submit evidence metadata.
5. A reviewer can accept, reject or dispute evidence.
6. The outcome is not labelled verified until authorised review criteria are met.
7. An unauthorised organisation member cannot access another organisation's private records.
8. A user can see the status history of an authorised record.

## Explicit exclusions for v0.1
- Live emergency dispatch, emergency location tracking or public crisis alerts.
- Payments, escrow, lending, insurance or custody of funds.
- Biometric identity verification.
- Public beneficiary lists or public evidence files.
- Automated AI decisions about eligibility, employment or access to aid.
- Blockchain deployment. A conventional signed audit log is sufficient for initial validation.
