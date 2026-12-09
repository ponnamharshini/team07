# Campus Event Management System



A full-stack web application that helps university students discover, search, register for, and manage campus events. Organizers can create, edit, and delete events through a role-based dashboard.



## 1. Technology Stack



- **Frontend:** React 19, Vite, React Router

- **Backend:** Node.js, Express.js

- **Database:** MongoDB Atlas with Mongoose

- **Authentication:** JSON Web Tokens (JWT)

- **Password Security:** bcryptjs



## 2. Features



### Student Features

- Student signup and login

- Browse upcoming campus events

- Search events by name

- Filter events by category

- View event details

- Register for events

- Cancel event registrations

- View registered events under My Events



### Organizer Features

- Organizer signup and login

- Create campus events

- Edit events created by the organizer

- Delete events created by the organizer



### General Features

- Role-based access control

- Password hashing

- JWT-based authentication

- Duplicate email registration prevention

- Duplicate event registration prevention

- Organizer ownership validation

- Automatic deletion of registrations when an event is deleted



## 3. Prerequisites



Before running the application, install:



- [Node.js](https://nodejs.org/) (compatible with the installed Vite version)

- npm (included with Node.js)

- A MongoDB Atlas account and database



## 4. Project Structure



```text

team07/

├── backend/

│   ├── middleware/

│   ├── models/

│   │   ├── Event.js

│   │   ├── Registration.js

│   │   └── User.js

│   ├── routes/

│   │   ├── authRoutes.js

│   │   ├── eventRoutes.js

│   │   └── registrationRoutes.js

│   ├── .env

│   ├── package.json

│   └── server.js

│

├── frontend/

│   ├── public/

│   ├── src/

│   │   ├── assets/

│   │   ├── pages/

│   │   ├── styles/

│   │   ├── App.jsx

│   │   ├── ProtectedRoute.jsx

│   │   ├── main.jsx

│   │   └── index.css

│   ├── index.html

│   ├── package.json

│   └── vite.config.js

│

└── README.md

```



## 5. Backend Setup



Open a terminal in the project root and navigate to the backend:



```bash

cd backend

npm install

```



### Environment Configuration



Create a `.env` file inside the `backend` folder.



Add the following variables:



```env

MONGODB_URI=your_mongodb_atlas_connection_string

JWT_SECRET=your_long_random_secret

PORT=5000

```



Replace the placeholders with your own configuration.



- `MONGODB_URI`: MongoDB Atlas connection string.

- `JWT_SECRET`: A long, randomly generated secret used to sign authentication tokens.

- `PORT`: Backend server port. Defaults to `5000` if omitted.



**Important:** Never commit the actual `.env` file or share database credentials and authentication secrets.



### Start the Backend



From the `backend` directory, run:



```bash

node server.js

```



Expected output:



```text

Connected to MongoDB Atlas!

Server running on http://localhost:5000

```



The backend API is available at:



`http://localhost:5000`



## 6. Frontend Setup



Open a second terminal and navigate to the frontend directory:



```bash

cd frontend

npm install

```



### Start the Frontend



Run:



```bash

npm run dev

```



Vite will display the local development URL. By default, open:



`http://localhost:5173`



Keep both the frontend and backend terminals running while using the application.



## 7. Database Configuration



The application uses MongoDB Atlas.



The backend uses Mongoose models for:



### Users

Stores student and organizer account information, including:

- First name

- Last name

- Email

- Hashed password

- Role



### Events

Stores campus event information, including:

- Event name

- Date

- Time

- Location

- Description

- Category

- Organizer reference



### Registrations

Stores event registration information, including:

- Student reference

- Event reference

- Registration date



MongoDB ObjectId references are used to connect users, events, and registrations.



The database and collections are initialized through the backend application as needed.



## 8. User Roles and Sample Data



The application supports two roles:



| Role | Permissions |

|---|---|

| Student | Browse, search, filter, view, register for, and cancel events; access My Events |

| Organizer | Create, edit, and delete events they own |



### Sample Student Account



Create a student account through the signup page using:



```text

First Name: Alex

Last Name: Student

Email: alex.student@example.com

Password: Student@123

Role: Student

```



### Sample Organizer Account



Create a separate organizer account using:



```text

First Name: Taylor

Last Name: Organizer

Email: taylor.organizer@example.com

Password: Organizer@123

Role: Organizer

```



These are example values. Create the accounts through the application's signup form before testing. They are not preloaded database accounts.



## 9. Testing the Core Application Workflow



### Student Workflow



1. Open the application.

2. Sign up with a unique email and select Student.

3. Log in using the registered credentials.

4. Browse upcoming campus events.

5. Search for an event by name.

6. Filter events by category.

7. Select View Details to see complete event information.

8. Register for an event.

9. Open My Events to verify the registration.

10. Cancel the registration and verify that the event is removed from My Events.



### Organizer Workflow



1. Sign up with a unique email and select Organizer.

2. Log in using the organizer credentials.

3. Create an event by entering all required event information.

4. Edit an event created by that organizer.

5. Verify that the updated event information is displayed.

6. Delete the event and verify that it is removed.



## 10. Acceptance Criteria Coverage



| User Story | Feature | Expected Functionality |

|---|---|---|

| US-01 | Signup and Login | Account creation, validation, duplicate email prevention, and authentication |

| US-02 | Discover, Search, and Filter Events | Upcoming events, event-name search, category filtering, and event details |

| US-03 | Event Registration | Students can register for events; duplicate registrations are prevented |

| US-04 | Cancel Registration | Students can cancel their own registrations |

| US-05 | My Events | Students can view their registered events |

| US-06 | Create Events | Organizers can create events with required information |

| US-07 | Edit Events | Organizers can edit events they own |

| US-08 | Delete Events | Organizers can delete events they own |



## 11. Important Notes



- Signup supports Student and Organizer roles.

- Email addresses must be unique.

- Passwords are hashed before being stored in the database.

- JWT authentication tokens expire after 24 hours.

- Protected routes restrict access based on the authenticated user's role.

- Organizers can manage only events they created.

- Event capacity enforcement is not included in this prototype.

- Calendar view and event reminders are stretch goals and are not included in the MVP.



This application was developed as a university software engineering course project. ‎
