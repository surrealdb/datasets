---
{
  "panels": {},
  "studio": "notebook/1"
}
---

# Surreal Start: Welcome

Welcome to SurrealDB! Whatever you are building - an app backend, a product catalogue, a search feature, a recommendation engine or an AI agent - three questions come up sooner or later: which records are relevant to this request, how are they connected, and who is allowed to see them. Usually each one needs its own system: a search engine or vector store, a graph database, and access checks in application code. In SurrealDB they are one database and one query language, so a single query can answer all three.

This guide shows all three in about five minutes, with one small example: a company's AI assistant that keeps shared notes. You will search the notes by meaning, walk the graph of who wrote what and who belongs to which team, and add one rule so that each person sees only what they are allowed to see. Replace the notes with products, documents, support tickets or posts, and the same queries still work.

**Prefer to focus on one topic?** Four more guides each go deeper into one area. You can open them at any time from your instance's dashboard, under **Guides**:

- **Surreal Start: Fundamentals**: records, schemas, indexes and transactions, the everyday basics.
- **Surreal Start: Graph**: a small social graph, with recursive queries, recommendations and shortest paths.
- **Surreal Start: Auth**: a backend with sign-up, sign-in and row-level permissions.
- **Surreal Start: AI**: a full memory for an AI agent, with hybrid search and an HTTP endpoint.

**How to read this guide.** Each step explains one idea and then gives you a live query block. Press **Run Query** and look at the result before you continue. The steps build on each other, so run them in order. You can change any query and run it again.

> [!important]
> This guide needs SurrealDB 3.x and a connection to a namespace and database you can write to. It creates the tables `note`, `employee`, `team`, `member_of` and `wrote`, and the access method `member`. Step 7 removes them again.

---

## 1. A shared memory for an AI assistant

A company with three people uses one AI assistant. Everything the assistant learns goes into one `note` table, one note per memory. Each memory belongs to a team: Engineering, People (HR), or Everyone. Some memories are for everybody, and some are confidential.

Each memory also has an **embedding**: a list of numbers that describes what the text means. A model such as OpenAI or Voyage usually makes these, with hundreds of dimensions. To keep the results easy to check, this guide uses four dimensions, written by hand:

| Position | Stands for |
| --- | --- |
| 1 | engineering |
| 2 | customers |
| 3 | people and hiring |
| 4 | office life |

People belong to teams, and people write memories. Those are **graph edges**: `RELATE` creates them, and each edge is a record of its own.

```panel
{
  "type": "query",
  "id": "e18fb35758b0953048392f36",
  "state": {
    "queryState": {
      "doc": "DEFINE TABLE OVERWRITE note SCHEMAFULL;\nDEFINE FIELD OVERWRITE content   ON note TYPE string;\nDEFINE FIELD OVERWRITE team      ON note TYPE record<team>;\n-- Four dimensions: [engineering, customers, people, office]\nDEFINE FIELD OVERWRITE embedding ON note TYPE array<float, 4>;\n\nDEFINE TABLE OVERWRITE member_of TYPE RELATION FROM employee TO team;\nDEFINE TABLE OVERWRITE wrote     TYPE RELATION FROM employee TO note;\n\nINSERT INTO team [\n    { id: team:engineering, name: \"Engineering\" },\n    { id: team:people,      name: \"People\" },\n    { id: team:everyone,    name: \"Everyone\" }\n];\n\nINSERT INTO employee [\n    { id: employee:ada,   name: \"Ada\",   email: \"ada@example.com\",   password: crypto::argon2::generate(\"ada-pass\") },\n    { id: employee:ben,   name: \"Ben\",   email: \"ben@example.com\",   password: crypto::argon2::generate(\"ben-pass\") },\n    { id: employee:priya, name: \"Priya\", email: \"priya@example.com\", password: crypto::argon2::generate(\"priya-pass\") }\n];\n\nINSERT INTO note [\n    { id: note:deploy_freeze, team: team:engineering, embedding: [0.90, 0.10, 0.00, 0.30],\n      content: \"Deploys are frozen from 20 December to 5 January.\" },\n    { id: note:payments,      team: team:engineering, embedding: [0.95, 0.20, 0.00, 0.00],\n      content: \"The payments service times out at peak load. Adding workers fixes it.\" },\n    { id: note:acme_api,      team: team:engineering, embedding: [0.60, 0.80, 0.00, 0.00],\n      content: \"Acme still calls the v2 API, so it stays online until March.\" },\n    { id: note:carol_offer,   team: team:people,      embedding: [0.10, 0.00, 0.95, 0.00],\n      content: \"Carol accepted her offer: 95,000 EUR a year, starting 4 January.\" },\n    { id: note:ben_leave,     team: team:people,      embedding: [0.10, 0.00, 0.85, 0.30],\n      content: \"Ben asked for parental leave from February.\" },\n    { id: note:carol_joins,   team: team:everyone,    embedding: [0.40, 0.00, 0.80, 0.10],\n      content: \"Carol joins the engineering team on 4 January.\" },\n    { id: note:office_closed, team: team:everyone,    embedding: [0.10, 0.00, 0.10, 0.95],\n      content: \"The office is closed between Christmas and New Year.\" },\n    { id: note:all_hands,     team: team:everyone,    embedding: [0.10, 0.00, 0.30, 0.90],\n      content: \"The all-hands meeting moves to Thursdays at 10:00.\" }\n];\n\n-- Who belongs to which team\nRELATE [employee:ada, employee:ben]->member_of->team:engineering;\nRELATE employee:priya->member_of->team:people;\nRELATE [employee:ada, employee:ben, employee:priya]->member_of->team:everyone;\n\n-- Who wrote which note\nRELATE employee:ada->wrote->[note:deploy_freeze, note:all_hands];\nRELATE employee:ben->wrote->[note:payments, note:acme_api];\nRELATE employee:priya->wrote->[note:carol_offer, note:ben_leave, note:carol_joins, note:office_closed];\n\nSELECT id, team.name AS team, content FROM note ORDER BY id;",
      "selection": {
        "ranges": [
          {
            "anchor": 0,
            "head": 0
          }
        ],
        "main": 0
      }
    }
  }
}
```

---

## 2. Vector search: recall by meaning

Somebody asks the assistant *"What's happening with Carol?"*. The assistant turns the question into an embedding, and the database finds the memories whose embeddings point in the most similar direction.

An **HNSW index** finds the nearest vectors without reading every row, which keeps the search fast for millions of memories. The `<|3, 40|>` operator asks the index for the 3 nearest neighbours, and `vector::distance::knn()` returns how far each one is: `0` is identical.

```panel
{
  "type": "query",
  "id": "775100757653795f08ea868d",
  "state": {
    "queryState": {
      "doc": "DEFINE INDEX OVERWRITE memory_embedding ON note\n    FIELDS embedding\n    HNSW DIMENSION 4 DIST COSINE TYPE F32;\n\n-- \"What's happening with Carol?\" as an embedding\nLET $question = [0.20, 0.00, 0.95, 0.05];\n\nSELECT content, vector::distance::knn() AS distance\nFROM note\nWHERE embedding <|3, 40|> $question\nORDER BY distance;",
      "selection": {
        "ranges": [
          {
            "anchor": 0,
            "head": 0
          }
        ],
        "main": 0
      }
    }
  }
}
```

All three results are about Carol or about people, and none of them contains the word "happening". Notice the first result: a salary. Keep that in mind for step 5.

---

## 3. Graph traversal: follow the connections

The arrows walk the edges. `->member_of->team` goes from an employee to their teams, and `<-member_of<-employee` comes back from a team to its people. Chain them to ask *"who does Ada work with?"* without a join.

```panel
{
  "type": "query",
  "id": "8382a15b11ee26effeae7457",
  "state": {
    "queryState": {
      "doc": "-- Ada's teams, and everyone in them\nSELECT\n    name,\n    array::sort(->member_of->team.name) AS teams,\n    array::sort(array::distinct(->member_of->team<-member_of<-employee.name)) AS works_with\nFROM employee:ada;\n\n-- Everything Priya wrote\nSELECT VALUE content FROM employee:priya->wrote->note ORDER BY content;",
      "selection": {
        "ranges": [
          {
            "anchor": 0,
            "head": 0
          }
        ],
        "main": 0
      }
    }
  }
}
```

Studio can draw the graph. Every record in the result becomes a node, and the edges between them are drawn too. This block's output is set to **Graph**: run it and drag the nodes.

```panel
{
  "type": "query",
  "id": "516bcd140e0a0b7d540669be",
  "state": {
    "queryState": {
      "doc": "SELECT * FROM employee, team, note;",
      "selection": {
        "ranges": [
          {
            "anchor": 0,
            "head": 0
          }
        ],
        "main": 0
      }
    },
    "outputMode": "graph"
  }
}
```

---

## 4. Vector search and graph traversal in one query

An assistant needs both at the same time: the memories that match the question, and their context. Which team owns this memory? Who wrote it, so the assistant can say who to ask?

In SurrealDB a graph traversal is just another field in the `SELECT`. The KNN search picks the memories, and the arrows follow the edges from each one, in one query and one round trip.

```panel
{
  "type": "query",
  "id": "26a446061165cc503e91293d",
  "state": {
    "queryState": {
      "doc": "LET $question = [0.20, 0.00, 0.95, 0.05];\n\nSELECT\n    content,\n    team.name             AS team,\n    <-wrote<-employee.name    AS written_by,\n    <-wrote<-employee.email   AS ask,\n    vector::distance::knn() AS distance\nFROM note\nWHERE embedding <|3, 40|> $question\nORDER BY distance;",
      "selection": {
        "ranges": [
          {
            "anchor": 0,
            "head": 0
          }
        ],
        "main": 0
      }
    }
  }
}
```

---

## 5. Permissions: each assistant sees only what its user may see

Ada is an engineer. If her assistant runs the query above, it reads Carol's salary and Ben's parental leave, and it can repeat them to her. A prompt that says "do not share HR data" is only a request. A database permission is a rule.

This block adds the rules:

- `DEFINE ACCESS` lets people sign in as **record users**. Their assistant then connects as them, and `$auth` is the signed-in user.
- The `note` table gets a `PERMISSIONS` clause. A user may read a memory only if its team is one of their teams. That condition is itself a **graph traversal**: `$auth->member_of->team`. When someone changes teams, their access changes with them.
- Everyone may see the teams and who wrote what, but nobody can read a password field.

```panel
{
  "type": "query",
  "id": "838990c79f8fe22d20feec71",
  "state": {
    "queryState": {
      "doc": "-- How people sign in\nDEFINE ACCESS OVERWRITE member ON DATABASE TYPE RECORD\n    SIGNIN (\n        SELECT * FROM employee\n        WHERE email = $email\n        AND crypto::argon2::compare(password, $password)\n    )\n    DURATION FOR SESSION 1h;\n\n-- A note is readable by the members of its team\nDEFINE TABLE OVERWRITE note SCHEMAFULL\n    PERMISSIONS FOR select WHERE team IN $auth->member_of->team;\n\n-- Employees, teams and edges are readable, passwords are not\nDEFINE TABLE OVERWRITE employee PERMISSIONS FOR select FULL;\nDEFINE FIELD OVERWRITE password ON employee TYPE string PERMISSIONS FOR select NONE;\nDEFINE TABLE OVERWRITE team PERMISSIONS FOR select FULL;\nDEFINE TABLE OVERWRITE member_of TYPE RELATION FROM employee TO team PERMISSIONS FOR select FULL;\nDEFINE TABLE OVERWRITE wrote     TYPE RELATION FROM employee TO note PERMISSIONS FOR select FULL;",
      "selection": {
        "ranges": [
          {
            "anchor": 0,
            "head": 0
          }
        ],
        "main": 0
      }
    }
  }
}
```

The permission is checked inside the vector search, not after it. The search only considers the memories the user may read, so Ada's assistant still gets 3 results, all of them hers to see. A filter that runs after the search can only remove rows, so it returns fewer results, or none.

---

## 6. Ask again, as Ada

Studio connects as a system user, and system users are not limited by `PERMISSIONS`. That is why every query above saw every memory. The first query below runs as you. The second one adds the permission condition by hand, which is what SurrealDB does for a session signed in as Ada.

```panel
{
  "type": "query",
  "id": "776af5ef762620666abb2a48",
  "state": {
    "queryState": {
      "doc": "LET $question = [0.20, 0.00, 0.95, 0.05];\n\n-- As a system user: every note\nSELECT\n    content,\n    team.name AS team,\n    <-wrote<-employee.name AS written_by,\n    vector::distance::knn() AS distance\nFROM note\nWHERE embedding <|3, 40|> $question\nORDER BY distance;\n\n-- As Ada: only the memories of her teams\nLET $teams = employee:ada->member_of->team;\n\nSELECT\n    content,\n    team.name AS team,\n    <-wrote<-employee.name AS written_by,\n    vector::distance::knn() AS distance\nFROM note\nWHERE embedding <|3, 40|> $question AND team IN $teams\nORDER BY distance;",
      "selection": {
        "ranges": [
          {
            "anchor": 0,
            "head": 0
          }
        ],
        "main": 0
      }
    }
  }
}
```

The salary and the parental leave are gone. Ada's assistant still answers that Carol joins the engineering team in January, and it tells her that Priya wrote it.

> [!tip]
> Run it as Ada for real. In this block's results toolbar, change the user from the connection's own to **Record user**, select the `member` access method, and set `email` to `ada@example.com` and `password` to `ada-pass`. Run the block again: now the first query, which has no team condition, returns the same 3 memories as the second one, because the database applies the rule for you. Then try `priya@example.com` with `priya-pass`: Priya is on the People team, so she sees the HR memories.

In your application, the assistant signs in with the user's credentials or token, with an SDK or over HTTP, and every query it sends runs with these permissions. The **Surreal Start: Auth** guide shows how.

---

## 7. Clean up

Optional. When you are done, this removes everything the guide created and leaves the database as it was.

```panel
{
  "type": "query",
  "id": "7247ad93f2a2162599c4536f",
  "state": {
    "queryState": {
      "doc": "REMOVE TABLE wrote;\nREMOVE TABLE member_of;\nREMOVE TABLE note;\nREMOVE TABLE employee;\nREMOVE TABLE team;\nREMOVE ACCESS member ON DATABASE;",
      "selection": {
        "ranges": [
          {
            "anchor": 0,
            "head": 0
          }
        ],
        "main": 0
      }
    }
  }
}
```

---

## Where to go next

You used vector search, graph traversal and permissions together, in one database and one query language. Each of the guides below goes deeper into one topic. Open them from your instance's dashboard, under **Guides**:

- **Surreal Start: Fundamentals**: create, read, update and link records, add a schema, indexes and transactions.
- **Surreal Start: Graph**: edges that carry data, recursive queries, recommendations and shortest paths.
- **Surreal Start: Auth**: sign-up and sign-in, hashed passwords, row-level permissions and tokens from other identity providers.
- **Surreal Start: AI**: a full agent memory with freshness, importance, hybrid search, forgetting, and an HTTP endpoint.

Documentation:

- **Vector search**: https://surrealdb.com/docs/learn/data-models/vector-search/overview
- **Graph relations**: https://surrealdb.com/docs/learn/data-models/graph/overview
- **Authentication**: https://surrealdb.com/docs/learn/security/authentication/overview
- **Table permissions**: https://surrealdb.com/docs/reference/query-language/statements/define/table#defining-permissions
- **SurrealDB University**: https://surrealdb.com/learn

From the blog:

- **Even a jailbroken LLM can't exceed its database permissions**: https://surrealdb.com/blog/even-a-jailbroken-llm-cant-exceed-its-database-permissions-heres-how
- **How do you enforce permissions in AI agent memory?**: {{BLOG_URL_PERMISSIONED_AGENT_MEMORY}}
- **Why does my vector search return nothing when I add a filter?**: https://surrealdb.com/blog/why-does-my-vector-search-return-nothing-when-i-add-a-filter-2
- **One query, not two stores: how vector and graph make agents more accurate**: https://surrealdb.com/blog/one-query-not-two-stores-how-vector-graph-in-surrealdb-makes-agents-more-accurate
- **Graph RAG does not need a graph database**: https://surrealdb.com/blog/graph-rag-does-not-need-a-graph-database-it-needs-a-database-that-does-everything
- **Multi-hop graph traversal inside SurrealDB**: https://surrealdb.com/blog/multi-hop-graph-traversal-inside-surrealdb

