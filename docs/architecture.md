# Architecture

This is a monorepo that contains two mains folders for the code (apps, packages) in those folders the things are separated for responsability and governance.

## Apps folder

This folder contains the applications that runs over the platform.

- [Server](../apps/server/) Its an express application that runs the HTTP API and the workers for the background tasks.
- [Web](../apps/web/) Its the main client application for the platform, its a dashboard for the users.

## Packages folder

The packages folder contains that piece of code that are general or transversal for the platfor or the vendor.

- [Aegis](../packages/aegis/) Contains the core logic and domain code for each aggregate and bounded context of aegis
- [Auth](../packages/auth/) Contains the configuration and the set up for the better-auth integration.
- [Config](../packages/config/) Contains the shared and common configurations for the tooling of the projects.
- [Database](../packages/db/) This package its the entry for the database schema configuration and the connection to the database.
- [Dependency Injection](../packages/dependency-injection/) Heres the set up for use the container for dependency injection in any project.
- [Domain](../packages/domain/) The framework to do DDD on the project.
- [Jobs](../packages/jobs/) The connection to the queue system and the boilerplate to use the framework for queue and workers to domain events and schedules.
- [UI](../packages/ui/) The UI components and styles/themes for the building of the clients apps.

## Other folders

- [Docker](../docker/) Have the configuration for the infra set up and the local development
- [Docs](./) The documentation of the project.
