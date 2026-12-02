# ApoyoTec

ApoyoTec is a medium-sized academic project prototype for managing free technology equipment loans to university students. It is an academic demonstration, not an official UTN service.

## Stack

- Frontend: React, Vite, JavaScript, Bootstrap, and custom CSS
- Backend: Node.js, Express, Firebase Admin SDK
- Authentication: Firebase Authentication (email/password and Google)
- Operational database: Cloud Firestore (server-side access only)
- Private file storage: Cloudflare R2
- Simulated academic data: a JSON object in private R2 storage; local sample data is available for development
- Deployment plan: Firebase Hosting + Express through Firebase Functions

The source code, folder names, variables, functions, API routes, and data fields are in English. The application interface remains in Spanish for UTN students.

## Project structure

```text
ApoyoTec/
├── frontend/
│   └── src/
│       ├── views/
│       ├── controllers/
│       ├── models/
│       ├── services/
│       │   ├── api.js
│       │   └── firebase.js
│       ├── components/
│       ├── styles/
│       ├── assets/
│       ├── App.jsx
│       └── main.jsx
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── validators/
│   │   ├── config/
│   │   ├── middlewares/
│   │   └── app.js
│   ├── sample-data/
│   ├── scripts/
│   └── tests/
└── README.md
```

## Local setup

1. Install Node.js 22 and create a Firebase project.
2. Copy `frontend/.env.example` to `frontend/.env` and add the Firebase Web SDK values.
3. Copy `backend/.env.example` to `backend/.env` and configure the project ID and R2 credentials.
4. For local Firebase Admin authentication, configure Application Default Credentials with `GOOGLE_APPLICATION_CREDENTIALS` using a service account file outside the repository. Do not commit credentials.
5. From the root folder, run:

```bash
npm run install:all
npm run dev:backend
npm run dev:frontend
```

Open `http://localhost:5173`. The API health route is `http://localhost:3001/api/health`.

The homepage can be viewed without Firebase configuration. Authenticated operations require real Firebase and R2 credentials.

## Academic data simulation

Use `ACADEMIC_DATA_SOURCE=local` to load fictitious development records from `backend/sample-data/academic-records.json`.

To store the same file in a private R2 bucket:

```bash
cd backend
node scripts/uploadAcademicRecords.js
```

Then change `ACADEMIC_DATA_SOURCE=r2` in `backend/.env`. The backend reads the JSON from R2. Students have no direct access to this file. The simulated data does not establish the authenticity of any official UTN document.

## Role management

New accounts receive the `student` role. A trusted administrator can assign staff roles with:

```bash
cd backend
node scripts/setRole.js FIREBASE_USER_UID supervisor
```

Available roles: `student`, `administrator`, `supervisor`, `delivery`, `technician`.

## Implemented foundations

- Minimal editorial public pages with the ApoyoTec logo, Manrope typography, dark ink, and restrained orange accents
- Firebase sign-up and login with email/password and Google
- Firebase email verification and backend authentication token checks
- Private navigation for five roles
- Student profile and initial loan application with guarantor details
- Firestore persistence for profiles, applications, and uploaded document metadata
- Server-side access to simulated academic records from local JSON or R2
- Private PDF uploads to R2, capped at 8 MB
- Basic validation tests

## Not implemented yet

- Full `AVATAR.pdf` content extraction and comparison against simulated academic data
- Downloadable, fillable student and guarantor PDF forms and their full validations
- Supervisor decisions and an end-to-end approval workflow
- Equipment inventory CRUD, delivery and return transactions
- Incident assignment, technician workflow, case messages, and history
- Notifications, profile picture upload, complete base-data CRUD, and PDF reports
- Production deployment and end-to-end integration tests

The current API only checks the PDF header before storage. It does **not** yet verify the contents of enrollment documents or approve an application.

## Code style

- English identifiers and filenames, except standard library names
- User-facing messages in Spanish
- Small functions, functional components, and a simple MVC-inspired separation
- Business rules on the Express backend; UI logic on the React frontend
- No unnecessary repository, dependency injection, class, or additional framework layer
- No code comments

## Course requirements reminder

The final project must demonstrate Authentication, Hosting, Firestore, approved R2 storage, and Notifications. It also needs four complete CRUD maintenance modules, two consultations, PDF exports of two support-data reports and one main-process report, a principal loan transaction process, an About section, and external documentation with objectives and Mermaid sequence diagrams. The draft does not yet meet the complete rubric.

## Note on deployment

`firebase.json` includes an optional Firebase Hosting rewrite to an Express Cloud Function. Deployment can require enabling billable Firebase services. Review Firebase pricing and permissions before deploying.
