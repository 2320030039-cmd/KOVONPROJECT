# Architecture Diagram

This document illustrates the design and flow of the Event-Driven Notification Dispatcher.

```mermaid
flowchart TD
    Client[Client / External System] -- POST /api/v1/events --> Express[Express.js App]
    Express --> Controller[Event Controller]
    
    subgraph Services [Service Layer]
        Controller -- 1. Save Event & Notification --> EventService[Event Service]
        Controller -- 2. Push Notification Task --> QueueWorker[Queue Worker / Memory Queue]
        QueueWorker -- 4. Process Task Async --> NotificationSender[Notification Sender Simulation]
        NotificationSender -- 5. Update Status --> NotificationService[Notification Service]
    end

    subgraph Database [SQLite Storage]
        EventService -- Write Event --> EventsTable[(Events Table)]
        EventService -- Write Pending Notification --> NotificationsTable[(Notifications Table)]
        NotificationService -- Update Status (Completed/Failed) --> NotificationsTable
    end

    Controller -- 3. Immediate HTTP 202 Response --> Client
```

### Components Summary

1. **Client**: Triggers the notification flow by sending a POST request containing `event_type`, `recipient`, and `data` (payload).
2. **Express / Controller**: Validates the schema. If valid, forwards to the Event Service, updates the in-memory queue, and returns an HTTP 202 response to the client immediately.
3. **SQLite**: Relational storage.
    - **Events Table**: Stores metadata of the received events, with payload stored as a JSON string.
    - **Notifications Table**: Stores notification processing details, recipient details, and processing status (`pending`, `completed`, `failed`).
4. **Queue Worker**: An in-memory queue that buffers task executing asynchronously. Operates on a loop to process jobs.
5. **Notification Service**: Updates the status and retry counts in the SQLite database based on the results of the processing.
