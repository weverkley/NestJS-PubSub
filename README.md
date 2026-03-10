# NestJS GCP Pub/Sub Demo

This workspace is a small NestJS monorepo that highlights asynchronous communication between two microservices through Google Cloud Pub/Sub.

- `orders-service`
  Receives an HTTP request, creates an order projection in memory, and publishes an `order.created` event.
- `billing-service`
  Subscribes to `order.created`, simulates billing work, and publishes a `billing.processed` event.
- `orders-service`
  Subscribes to `billing.processed` and updates the order status and timeline.

## Flow

```mermaid
sequenceDiagram
    participant Client
    participant Orders as orders-service
    participant PubSub as GCP Pub/Sub
    participant Billing as billing-service

    Client->>Orders: POST /orders
    Orders->>PubSub: publish order.created
    PubSub->>Billing: deliver order.created
    Billing->>PubSub: publish billing.processed
    PubSub->>Orders: deliver billing.processed
    Orders-->>Client: GET /orders/:id
```

## Project Structure

```text
apps/
  orders-service/
  billing-service/
libs/
  messaging/
```

The shared `messaging` library contains:

- Pub/Sub client setup
- topic/subscription bootstrap logic
- JSON event publishing
- subscription handling
- shared event contracts

## Default Topology

- topic `orders.created`
- subscription `billing-service.orders-created`
- topic `billing.processed`
- subscription `orders-service.billing-processed`

These can be overridden with environment variables.

## Ports

- `orders-service`: `3000`
- `billing-service`: `3001`

## Environment Variables

```bash
GCP_PROJECT_ID=pubsub-demo
PUBSUB_EMULATOR_HOST=127.0.0.1:8681

ORDERS_SERVICE_PORT=3000
BILLING_SERVICE_PORT=3001

ORDER_CREATED_TOPIC=orders.created
ORDER_CREATED_SUBSCRIPTION=billing-service.orders-created
BILLING_PROCESSED_TOPIC=billing.processed
BILLING_PROCESSED_SUBSCRIPTION=orders-service.billing-processed

BILLING_PROCESSING_DELAY_MS=1200
BILLING_AUTO_APPROVAL_THRESHOLD=1000
```

## Install

```bash
npm install
```

## Run The Services

Run each service in its own terminal:

```bash
PUBSUB_EMULATOR_HOST=127.0.0.1:8681 GCP_PROJECT_ID=pubsub-demo npm run start:dev:orders
```

```bash
PUBSUB_EMULATOR_HOST=127.0.0.1:8681 GCP_PROJECT_ID=pubsub-demo npm run start:dev:billing
```

Or run both together:

```bash
PUBSUB_EMULATOR_HOST=127.0.0.1:8681 GCP_PROJECT_ID=pubsub-demo npm run start:dev:all
```

## Start A Pub/Sub Emulator

This project is built to work with either:

- the Google Cloud Pub/Sub emulator for local development
- a real GCP Pub/Sub project when credentials and `GCP_PROJECT_ID` are configured

Example local command if the Pub/Sub emulator is installed on your machine:

```bash
gcloud beta emulators pubsub start --project=pubsub-demo --host-port=127.0.0.1:8681
```

## Demo Requests

Create an order:

```bash
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cust-100",
    "sku": "eco-bottle",
    "quantity": 2,
    "totalAmount": 199.90
  }'
```

Check all orders:

```bash
curl http://localhost:3000/orders
```

Check one order:

```bash
curl http://localhost:3000/orders/<order-id>
```

Check processed billing jobs:

```bash
curl http://localhost:3001/billing/jobs
```

## What To Observe

After `POST /orders`:

1. `orders-service` immediately stores an order with status `PENDING_BILLING`.
2. `orders-service` publishes `order.created`.
3. `billing-service` consumes the event and applies a simple approval rule.
4. `billing-service` publishes `billing.processed`.
5. `orders-service` consumes the response and updates the order to `BILLED` or `BILLING_REJECTED`.

The order timeline returned by `GET /orders/:orderId` is the easiest place to see the communication path clearly.

## Build

```bash
npm run build
```

## Notes

- State is stored in memory for demonstration purposes.
- The services auto-create the demo topics and subscriptions on startup.
- Amounts above `BILLING_AUTO_APPROVAL_THRESHOLD` are rejected to make the async response visible.
