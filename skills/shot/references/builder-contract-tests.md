# Builder contract — tests

Read only when your brief has a `Builder test rules:` line (a test file is in your `files:`).

Write only the test files in your `files:`, and follow
[essential-tests.md](../../../references/essential-tests.md): pure or in-memory, a few cases
per criterion with logic, assertions on what the criterion states, each test named after its
requirement ID. You cannot run it: check each assertion by reading your code once, as you check
imports. The e2e unit writes its journeys from the criteria and the contracts, and reads its
brief's `## Journey files` for the routes, labels and roles the specs drive.

