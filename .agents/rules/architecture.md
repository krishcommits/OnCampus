# Architecture Rules

* Separate frontend, backend, database, storage, authentication, notifications, and external integrations.
* Do not put privileged business logic in the client.
* All sensitive operations must be validated server-side.
* Design APIs and database access with scalability in mind.
* Avoid unnecessary database reads and writes.
* Use pagination for potentially large datasets.
* Do not store large media files directly inside the main database.
* Keep development, staging, and production environments separate.
