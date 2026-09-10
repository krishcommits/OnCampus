# Security Rules

* Never hard-code passwords, API keys, service-account credentials, tokens, or secrets.
* Never trust role information supplied by the client.
* Student and Admin permissions must be enforced server-side.
* Students must not be able to access administrative functionality.
* Validate and sanitize all user input.
* Validate uploaded files.
* Apply appropriate rate limiting to sensitive endpoints.
* Follow least-privilege principles.
* Do not expose private student information unnecessarily.
