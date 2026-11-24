# FairFare CDC Streaming Platform — Technical Specification

## 1. System Architecture

* **Pattern:** Log-based Change Data Capture (CDC) via MongoDB Change Streams decoupled from the Express REST API.
* **Pipeline Flow:** `MongoDB (Replica Set rs0)` $\rightarrow$ `Node.js CDC Worker` $\rightarrow$ `Apache Kafka (KRaft)` $\rightarrow$ `Independent Consumers (Elasticsearch + Python FastAPI Analytics)` $\rightarrow$ `React/TypeScript Monitoring Dashboard`.
* **Infrastructure:** Containerized via Docker Compose alongside existing `backend` and `frontend` services.

| Component | Technology | Responsibility |
| --- | --- | --- |
| **Primary DB** | MongoDB 7.0 (`rs0`) | Source of truth; emits oplog change events (`fullDocument: 'updateLookup'`). |
| **CDC Worker** | Node.js (Native `mongodb` driver) | Watches collections, strips PII, normalizes events, persists resume tokens, and produces to Kafka. |
| **Event Broker** | Apache Kafka | Durable, partitioned event transport (`fairfare.<collection>` topics). |
| **Search Indexer** | Elasticsearch | Indexes expenses, groups, and users for real-time full-text search. |
| **Analytics Service** | Python + FastAPI | Consumes change events to asynchronously compute `UserFinancialSnapshot` aggregates. |
| **Monitoring UI** | React + TypeScript | Tracks event throughput, operation counts, consumer lag, schemas, and health. |

---

## 2. Monitored Data Models & PII Sanitization

### Source Collections (`fairfare` database)

* **`expenses`:** `title`, `amount`, `category`, `subcategory`, `date`, `paidBy` (`ObjectId`), `owedBy` (`[{ user, amount }]`), `group` (`ObjectId`).
* **`groups`:** `name`, `description`, `from`, `to`, `members` (`[ObjectId]`), `tripTotal`, `expenses` (`[ObjectId]`), `hiddenBy` (`[ObjectId]`), `bannerUrl`. *(Strip: `bannerId`)*.
* **`users`:** `username`, `email`, `authProvider`, `friends` (`[{ friend, balance }]`), `requests`, `groups`, `recentExpense`, `aiChatUsage`, `profilePhotoUrl`, `lastActive`, `gender`. *(Strip: `password`, `googleId`, `fcmToken`, `upiId`, `legalAgreements`, `profilePhotoId`)*.
* **`notifications`:** `recipient`, `sender`, `type` (includes `payment_received`, `expense_added`, etc.), `message`, `referenceId`, `isRead`.

### Downstream Target & Internal Collections

* **`userfinancialsnapshots` (Target):** Pre-aggregated per-user `profile`, `friends` net balances, `groups` category/spend totals, `spending`, and `trends` (`monthlyTotal`, `lastMonthTotal`).
* **`cdc_checkpoints` (Internal):** Stores `{ _id: "fairfare.<collection>", resumeToken, updatedAt }` for crash recovery.

### Standardized CDC Event Envelope

```json
{
  "eventId": "evt_<uuid>",
  "database": "fairfare",
  "collection": "expenses",
  "operation": "INSERT | UPDATE | DELETE",
  "documentId": "<ObjectId_string>",
  "timestamp": "<ISO-8601_UTC>",
  "updatedFields": ["amount", "category"],
  "data": { "...sanitized fullDocument or null on DELETE..." }
}

```

---

## 3. Core Engineering Requirements

1. **Replica Set Requirement:** Local MongoDB must run as a single-node replica set (`--replSet rs0`) to enable oplog tailing; integration tests must use `MongoMemoryReplSet`.
2. **At-Least-Once Delivery & Checkpointing:** Resume tokens (`_id`) must persist to `cdc_checkpoints` *only after* downstream Kafka acknowledgment succeeds.
3. **Entity Ordering:** Kafka messages must be keyed by `documentId` so all mutations (`INSERT` $\rightarrow$ `UPDATE` $\rightarrow$ `DELETE`) for a single document route to the same partition.
4. **Consumer Idempotency:** Downstream consumers (Elasticsearch & Analytics) must deduplicate events via `eventId` or version checks to prevent double-counting financial aggregates on retries.
5. **Fault Isolation:** Consumer groups (`fairfare-search-group`, `fairfare-analytics-group`) must operate independently so failures in Elasticsearch indexing never block analytics processing.
6. **Zero-Trust PII Boundary:** Sensitive credentials and payment identifiers (`password`, `upiId`, `fcmToken`, `googleId`) must be dropped inside the CDC worker prior to Kafka publication.

---

## 4. Phased Implementation Plan

1. **Phase 1 — MongoDB CDC:** Configure `rs0` replica set, build standalone `cdc/` worker with `updateLookup`, PII sanitizer, and `cdc_checkpoints` persistence.
2. **Phase 2 — Apache Kafka:** Add Kafka broker to `docker-compose.yml`, provision `fairfare.*` topics, and wire partitioned Kafka producer into the CDC worker.
3. **Phase 3 — Event Consumers:** Implement independent Elasticsearch indexing consumer and FastAPI analytics consumer updating `UserFinancialSnapshot` with idempotency and dead-letter/retry handling.
4. **Phase 4 — Monitoring Dashboard:** Build React + TypeScript observability UI displaying live event streams, CRUD metrics, consumer lag, and schema status.
5. **Phase 5 — Reliability & Testing:** Verify checkpoint recovery across restarts, out-of-order/duplicate handling, consumer failover, and end-to-end integration tests.