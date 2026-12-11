NoteCraft – Developer Handoff / Project Context
Project Description

I am developing a NoteCraft application using the MERN stack.

Technologies:

MongoDB
Express.js
React.js
Node.js
Mongoose
JWT authentication

The backend is organized using MVC architecture.

Backend Folder Structure
text
Server/
├── controllers/
├── middleware/
├── models/
├── routes/
├── services/
├── src/config/
├── utils/
├── .env
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js

Modules Developed or Planned
1. Authentication
User registration
User login
JWT token generation
Authentication middleware
User profile
OTP verification
Password reset
2. Notebook
Create notebook
Get all notebooks
Get notebook by ID
Update notebook
Delete notebook
Retrieve notebook notes
3. Tags
Create tag
Get all tags
Get tag by ID
Update tag
Delete tag
Retrieve notes by tag
Tag statistics
4. Tasks
Create task
Get all tasks
Get task by ID
Update task
Delete task
Complete task
Reopen task
Task filtering and searching
Task statistics
5. Notes

Planned functionality:

Create and retrieve notes
Update and delete notes
Assign notebooks
Assign tags
Pin notes
Favorite notes
Archive notes
Trash and restore
Search notes
Lock notes
Note statistics
Middleware

Files:

middleware/auth.middleware.js
middleware/error.middleware.js
middleware/validate.middleware.js

The application uses:

JWT authentication
Centralized error handling
Reusable request validation
API Base URL

http://localhost:5000

API prefixes:

/api/auth
/api/notebooks
/api/tags
/api/tasks
/api/notes

Protected routes use:

Authorization: Bearer YOUR_JWT_TOKEN

Important Development Conventions
Use ES modules (import/export).
Use async/await for asynchronous operations.
Use Mongoose for MongoDB operations.
Every personal resource must be scoped to req.user._id.
Validate MongoDB ObjectIds.
Validate ownership of notebook and tag references.
Use consistent JSON response structures.
Use proper HTTP status codes.
Keep controllers, routes, models and middleware separate.
Never expose environment secrets.
Current Development State

The authentication, notebook, tag and task modules have been discussed and code drafts generated.

The error and validation middleware have also been generated.

The Note controller, complete API integration, and comprehensive Postman testing still need to be completed.

Some previously generated controllers and routes are implementation drafts and must be checked against the actual project files before assuming they work together.

Important Integration Checks

Before continuing:

Check actual model field names.
Check all controller exports.
Check all route imports.
Verify auth middleware attaches the user to req.user.
Verify all route paths match controller functions.
Check that the Note model matches the Task and Tag relationships.
Ensure error middleware is registered after API routes.
Test database connection.
Test authentication and user ownership.
Check for duplicate or conflicting route paths.
Next Development Task

Continue with the complete NoteCraft Note Controller.

Build:

Note model verification
Note controller
Note routes
Note CRUD APIs
Notebook and tag relationships
Pin and favorite functionality
Archive and trash
Restore and permanent delete
Search and filtering
Pagination
Note statistics

After completing the Note module, integrate all modules and test the entire backend using Postman.

Instructions for the Next Development Session

Continue from this project context.

Explain the purpose of every file, why it is needed, how it works, and how it connects with the other modules.

Generate production-conscious Express.js and Mongoose code.

Keep the implementation consistent with the existing NoteCraft backend architecture.

Do not assume that previously generated code has already been saved or tested. Ask for the actual files when their contents are needed for integration.