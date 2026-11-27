# Campus Event Management System

React + Vite frontend, Node.js + Express backend, and MongoDB Atlas database.

## Features in this prototype

- Student and organizer signup/login
- Password hashing with Node.js `crypto.scrypt`
- Signed bearer-token authentication
- Browse upcoming events
- Search by event name and filter by category
- View event details
- Student event registration and cancellation
- My Events (restricted to the signed-in student)
- Organizer event creation, editing, and deletion
- Organizers can manage only events they created
- Duplicate registration prevention using a MongoDB unique index
- Deleting an event also deletes its registrations

## Database

The backend reuses the existing MongoDB database named `pa2` and the existing `users` collection. It creates two additional collections:

- `Events`
- `Registrations`

Event documents contain `name`, `date`, `time`, `location`, `description`, `category`, and `organizer_id`.
Registration documents contain `student_id`, `event_id`, and `registration_date`.

The `organizer_id`, `student_id`, and `event_id` fields are MongoDB ObjectId references.

## 1. Backend setup

Open a PowerShell terminal:

```powershell
cd path\to\icsi418y-pa2\server
npm install express cors mongodb dotenv
```

Copy `.env.example` to `.env` and replace the MongoDB connection string with your Atlas URI. Use a long random value for `SESSION_SECRET`.

Start the backend:

```powershell
node server.js
```

Expected message:

```text
Connected to MongoDB database: pa2
Campus Event Management API running at http://localhost:9000
```

## 2. Frontend setup

Open a second PowerShell terminal:

```powershell
cd path\to\icsi418y-pa2\client
npm install
npm install react react-dom
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## 3. Test the application

1. Sign up as a Student using a unique username and email.
2. Log in as that student.
3. Sign up as an Organizer using a different username and email.
4. Log in as the organizer and create an event. All event fields are required.
5. Log out and log in as the student.
6. Browse the event, search by its name, and filter by category.
7. Open Details and register for the event.
8. Try registering again. The API should reject the duplicate.
9. Open My Events and verify that the event appears.
10. Cancel the registration and verify that the event disappears from My Events.
11. Log in as the organizer again, edit the event, and verify the updated details.
12. Delete the event and verify that it no longer appears to students.

## 4. Important implementation notes

- New accounts require a role: Student or Organizer.
- Existing PA2 accounts with the old `password` field can still log in. After a successful login, the backend migrates the password to a salted hash and defaults the role to Student.
- Existing users who need organizer permissions should create a new Organizer account or have their role changed directly in MongoDB by the project team.
- A token is stored in browser local storage and expires after 12 hours. Restarting the backend invalidates existing tokens.
- This is a course prototype, not a production identity system. For production, use HTTPS, secure cookies, rate limiting, stronger session management, and administrative control over organizer account creation.
- Maximum event capacity was identified as an unresolved team decision in the requirements. It is not enforced in this version.
- Calendar view and event reminders remain stretch goals and are not included in this MVP implementation.

## 5. Acceptance-criteria coverage to verify

| Story | Feature | Prototype support |
|---|---|---|
| US-01 | Signup and login | Student/Organizer accounts, validation, duplicate check, login |
| US-02 | Browse/search/filter | Upcoming event list, name search, category filter, details |
| US-03 | Register | Authenticated students; duplicate registration rejected |
| US-04 | Cancel | Student can cancel their own registration |
| US-05 | My Events | Only the current student's registrations are returned |
| US-06 | Create events | Authenticated organizers create events with required fields |
| US-07 | Edit events | Organizer ownership is checked by the backend |
| US-08 | Delete events | Confirmation in UI; owned event and its registrations deleted |

Do not mark a story Complete in the prototype report until the corresponding behavior has been run and verified.
