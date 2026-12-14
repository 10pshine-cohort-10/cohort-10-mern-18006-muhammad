Step 4. Complete API routes testing checklist
This is the complete API testing reference for your NoteCraft backend.

Base URL:


text
http://localhost:5000
All protected routes require:


http
Authorization: Bearer YOUR_JWT_TOKEN
4.1 Authentication routes
File: routes/auth.routes.js

Method

Endpoint

Purpose

POST

/api/auth/register

Register a new user

POST

/api/auth/login

Authenticate user

GET

/api/auth/me

Get logged-in user

POST

/api/auth/logout

Logout user

POST

/api/auth/forgot-password

Request password reset

POST

/api/auth/reset-password

Reset password

POST

/api/auth/verify-otp

Verify OTP

POST

/api/auth/resend-otp

Resend OTP

PUT

/api/auth/change-password

Change password

PUT

/api/auth/update-profile

Update user profile

These are the proposed authentication endpoints. Keep only those for which you implement the corresponding controller functions.

4.2 Notebook routes
File: routes/notebook.routes.js

Method

Endpoint

Purpose

POST

/api/notebooks

Create a notebook

GET

/api/notebooks

Get all user notebooks

GET

/api/notebooks/:id

Get a particular notebook

PUT

/api/notebooks/:id

Update notebook

DELETE

/api/notebooks/:id

Delete notebook

GET

/api/notebooks/:id/notes

Get notes inside a notebook

4.3 Tag routes
File: routes/tag.routes.js

Method

Endpoint

Purpose

POST

/api/tags

Create a tag

GET

/api/tags

Get all tags

GET

/api/tags/:id

Get a particular tag

PUT

/api/tags/:id

Update tag

DELETE

/api/tags/:id

Delete tag

GET

/api/tags/:id/notes

Get notes associated with a tag

GET

/api/tags/:id/stats

Get tag statistics

4.4 Task routes
File: routes/task.routes.js

Method

Endpoint

Purpose

POST

/api/tasks

Create task

GET

/api/tasks

Get all tasks

GET

/api/tasks/stats

Get task statistics

GET

/api/tasks/:id

Get individual task

PUT

/api/tasks/:id

Update task

DELETE

/api/tasks/:id

Delete task

PATCH

/api/tasks/:id/complete

Complete task

PATCH

/api/tasks/:id/reopen

Reopen task

4.5 Note routes
File: routes/note.routes.js

For your NoteCraft application, I recommend the following API design.

Method

Endpoint

Purpose

POST

/api/notes

Create a note

GET

/api/notes

Get all notes

GET

/api/notes/:id

Get one note

PUT

/api/notes/:id

Update a note

DELETE

/api/notes/:id

Move note to trash

PATCH

/api/notes/:id/pin

Pin or unpin note

PATCH

/api/notes/:id/favorite

Favorite or unfavorite

PATCH

/api/notes/:id/archive

Archive or unarchive

PATCH

/api/notes/:id/restore

Restore trashed note

DELETE

/api/notes/:id/permanent

Permanently delete note

GET

/api/notes/search

Search notes

GET

/api/notes/stats

Get note statistics

PATCH

/api/notes/:id/lock

Lock or unlock note

These are recommended routes, not a claim that all have already been implemented.

4.6 Health check route
Method

Endpoint

Purpose

GET

/

Check whether the API server is running

Expected response:


json
{
  "success": true,
  "message": "Welcome to NoteCraft API"
}
4.7 API testing order
Follow this order when testing with Postman:

Server and MongoDB

Check that Express starts and MongoDB connects.

Authentication

Register a user, log in and obtain a JWT token.

Notebook

Create a notebook and save its MongoDB ID.

Tags

Create tags and save their IDs.

Tasks

Create tasks and test status, priority, filtering and completion.

Notes

Create notes and assign the notebook and tags.

Update and delete

Test editing, archiving, restoring and deleting.

Security

Test missing JWT, invalid IDs and accessing another user's data.

4.8 Important Postman test cases
Don't only test successful requests. Also test these scenarios:

Test

Expected status

Valid registration

201

Duplicate registration

409

Valid login

200

Incorrect password

401

Missing JWT on protected route

401

Invalid MongoDB ID

400

Non-existent resource

404

Invalid task priority

400

Duplicate tag name

409

Access another user's notebook

404

Unknown API route

404

Unexpected server error

500

