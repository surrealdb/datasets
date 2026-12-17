import { existsSync, mkdirSync, writeFileSync } from "node:fs";

interface Dataset {
	id: string;
	label: string;
	description: string;
	author: string;
	hidden: boolean;
	showForDeploy: boolean;
	versions: Version[];
}

interface Version {
	id: string;
	hidden: boolean;
	minimumVersion: string;
	sizes?: Size[];
	sampleQueries?: Query[];
}

interface Query {
	id: string;
	label: string;
	path: string;
}

interface Size {
	id: string;
	hidden: boolean;
	label: string;
	path: string;
}

/**
 * A notebook is a markdown document with live query panels in it, rendered by
 * SurrealDB Studio as a guide: prose around a sequence of blocks that are run one
 * at a time, in order. The prose is fixed - Studio renders a notebook rather than
 * editing it - while every block is a live query panel a reader can change and
 * run again. Studio opens the one matching a new account's onboarding use case,
 * and offers all of them from an instance's dashboard under "Guides".
 */
interface Notebook {
	id: string;
	label: string;
	description: string;
	author: string;
	hidden: boolean;
	/**
	 * The revision read by Studio releases that predate `versions`, which take
	 * this path for any engine they offer the notebook on. Those releases only
	 * offer notebooks on 3.x, so this always names the 3.0 revision.
	 */
	minimumVersion: string;
	path: string;
	/**
	 * One revision per SurrealDB release line, since a notebook's queries are
	 * written for the release they were checked on. Studio opens the newest
	 * revision the connected engine can run.
	 */
	versions: NotebookVersion[];
}

interface NotebookVersion {
	id: string;
	hidden: boolean;
	minimumVersion: string;
	path: string;
}

const datasets: Dataset[] = [
	{
		id: "surreal-deal-store",
		label: "Surreal Deal Store",
		description:
			"A sample dataset based on the real SurrealDB store made up of 12 tables. Uses graph relations and record links.",
		author: "SurrealDB Team",
		hidden: false,
		showForDeploy: true,
		versions: [
			{
				id: "v2",
				hidden: false,
				minimumVersion: "2.0",
				sizes: [
					{
						id: "mini",
						hidden: false,
						label: "Mini",
						path: "datasets/surreal-deal-store/mini-v2.surql",
					},
					{
						id: "standard",
						hidden: false,
						label: "Standard",
						path: "datasets/surreal-deal-store/standard-v2.surql",
					},
				],
				sampleQueries: [
					{
						id: "record-links",
						label: "Record links",
						path: "datasets/surreal-deal-store/queries/query-1.surql",
					},
					{
						id: "graph-relations",
						label: "Graph relations",
						path: "datasets/surreal-deal-store/queries/query-2.surql",
					},
					{
						id: "conditional-filtering",
						label: "Conditional filtering",
						path: "datasets/surreal-deal-store/queries/query-3.surql",
					},
					{
						id: "relation-filtering",
						label: "Relation filtering",
						path: "datasets/surreal-deal-store/queries/query-4.surql",
					},
					{
						id: "counting",
						label: "Counting",
						path: "datasets/surreal-deal-store/queries/query-5.surql",
					},
					{
						id: "unique-items",
						label: "Unique items",
						path: "datasets/surreal-deal-store/queries/query-6.surql",
					},
					{
						id: "aggregation",
						label: "Aggregation",
						path: "datasets/surreal-deal-store/queries/query-7.surql",
					},
					{
						id: "functions",
						label: "Functions",
						path: "datasets/surreal-deal-store/queries/query-8.surql",
					},
					{
						id: "function-filtering",
						label: "Function filtering",
						path: "datasets/surreal-deal-store/queries/query-9.surql",
					},
				],
			},
			{
				id: "v3",
				hidden: false,
				minimumVersion: "3.0",
				sizes: [
					{
						id: "mini",
						hidden: false,
						label: "Mini",
						path: "datasets/surreal-deal-store/mini-v3.surql",
					},
					{
						id: "standard",
						hidden: false,
						label: "Standard",
						path: "datasets/surreal-deal-store/standard-v3.surql",
					},
				],
				sampleQueries: [
					{
						id: "record-links",
						label: "Record links",
						path: "datasets/surreal-deal-store/queries/query-1.surql",
					},
					{
						id: "graph-relations",
						label: "Graph relations",
						path: "datasets/surreal-deal-store/queries/query-2.surql",
					},
					{
						id: "conditional-filtering",
						label: "Conditional filtering",
						path: "datasets/surreal-deal-store/queries/query-3.surql",
					},
					{
						id: "relation-filtering",
						label: "Relation filtering",
						path: "datasets/surreal-deal-store/queries/query-4.surql",
					},
					{
						id: "counting",
						label: "Counting",
						path: "datasets/surreal-deal-store/queries/query-5.surql",
					},
					{
						id: "unique-items",
						label: "Unique items",
						path: "datasets/surreal-deal-store/queries/query-6.surql",
					},
					{
						id: "aggregation",
						label: "Aggregation",
						path: "datasets/surreal-deal-store/queries/query-7.surql",
					},
					{
						id: "functions",
						label: "Functions",
						path: "datasets/surreal-deal-store/queries/query-8.surql",
					},
					{
						id: "function-filtering",
						label: "Function filtering",
						path: "datasets/surreal-deal-store/queries/query-9.surql",
					},
				],
			},
		],
	},
	{
		id: "surreal-start",
		label: "Surreal Start",
		description:
			"A simple introductory dataset to help you get started with using SurrealDB.",
		author: "SurrealDB Team",
		hidden: false,
		showForDeploy: true,
		versions: [
			{
				id: "v2",
				hidden: false,
				minimumVersion: "2.0",
				sampleQueries: [
					{
						id: "surrealql-basics",
						label: "SurrealQL Basics",
						path: "datasets/surreal-start/queries/surrealql-basics.surql",
					},
					{
						id: "graph-queries",
						label: "Graph Queries",
						path: "datasets/surreal-start/queries/graph-queries-v2.surql",
					},
					{
						id: "vector-queries",
						label: "Vector Queries",
						path: "datasets/surreal-start/queries/vector-queries.surql",
					},
					{
						id: "document-queries",
						label: "Document",
						path: "datasets/surreal-start/queries/document-queries-v2.surql",
					},
					{
						id: "relational-queries",
						label: "Relational",
						path: "datasets/surreal-start/queries/relational-queries-v2.surql",
					},
					{
						id: "temporal-queries",
						label: "Temporal and time-series",
						path: "datasets/surreal-start/queries/temporal-queries-v2.surql",
					},
					{
						id: "authentication",
						label: "Authentication",
						path: "datasets/surreal-start/queries/auth-queries-v2.surql",
					},
				],
			},
			{
				id: "v3",
				hidden: false,
				minimumVersion: "3.0",
				sampleQueries: [
					{
						id: "surrealql-basics",
						label: "SurrealQL Basics",
						path: "datasets/surreal-start/queries/surrealql-basics.surql",
					},
					{
						id: "graph-queries",
						label: "Graph Queries",
						path: "datasets/surreal-start/queries/graph-queries-v3.surql",
					},
					{
						id: "vector-queries",
						label: "Vector Queries",
						path: "datasets/surreal-start/queries/vector-queries.surql",
					},
					{
						id: "document-queries",
						label: "Document",
						path: "datasets/surreal-start/queries/document-queries-v3.surql",
					},
					{
						id: "relational-queries",
						label: "Relational",
						path: "datasets/surreal-start/queries/relational-queries-v3.surql",
					},
					{
						id: "temporal-queries",
						label: "Temporal and time-series",
						path: "datasets/surreal-start/queries/temporal-queries-v3.surql",
					},
					{
						id: "authentication",
						label: "Authentication",
						path: "datasets/surreal-start/queries/auth-queries-v3.surql",
					},
				],
			},
		],
	},
	{
		id: "surreal-search",
		label: "Surreal Search",
		description:
			"A hybrid documentation search dataset showcasing full-text BM25, vector (HNSW) semantic search, hybrid ranking, incremental indexing, and exposing search through a defined function and API.",
		author: "SurrealDB Team",
		hidden: false,
		showForDeploy: true,
		versions: [
			{
				id: "v3",
				hidden: false,
				minimumVersion: "3.0",
				sizes: [
					{
						id: "standard",
						hidden: false,
						label: "Standard",
						path: "datasets/surreal-search/queries/1-schema-and-sample-data.surql",
					},
				],
				sampleQueries: [
					{
						id: "schema-and-sample-data",
						label: "Schema & Sample Data",
						path: "datasets/surreal-search/queries/1-schema-and-sample-data.surql",
					},
					{
						id: "full-text-and-bm25-search",
						label: "Full-Text & BM25 Search",
						path: "datasets/surreal-search/queries/2-full-text-and-bm25-search.surql",
					},
					{
						id: "vector-semantic-search",
						label: "Vector Semantic Search",
						path: "datasets/surreal-search/queries/3-vector-semantic-search.surql",
					},
					{
						id: "hybrid-search",
						label: "Hybrid Search",
						path: "datasets/surreal-search/queries/4-hybrid-search.surql",
					},
					{
						id: "incremental-indexing",
						label: "Incremental Indexing",
						path: "datasets/surreal-search/queries/5-incremental-indexing.surql",
					},
					{
						id: "define-function-and-api",
						label: "Define Function & API",
						path: "datasets/surreal-search/queries/6-define-function-and-api.surql",
					},
				],
			},
		],
	},
];

// A short welcome tour, then one per starting interest. Studio refers to a
// notebook by its id, so ids must stay stable; labels and descriptions are free
// to change. Each notebook keeps
// one revision per release line under `versions`, and its top-level `path`
// stays on the 3.0 revision for the Studio releases that read only that.
const notebooks: Notebook[] = [
	{
		id: "surreal-start-welcome",
		label: "Surreal Start: Welcome",
		description:
			"A short first tour of SurrealDB for new accounts: a team's AI assistant recalls shared memories by meaning, follows the graph of who wrote what, and sees only what its user may see, all in one query.",
		author: "SurrealDB Team",
		hidden: false,
		minimumVersion: "3.0",
		path: "notebooks/surreal-start-welcome/surreal-start-welcome.md",
		versions: [
			{
				id: "v3",
				hidden: false,
				minimumVersion: "3.0",
				path: "notebooks/surreal-start-welcome/surreal-start-welcome.md",
			},
			{
				id: "v4",
				hidden: false,
				minimumVersion: "4.0",
				path: "notebooks/surreal-start-welcome/surreal-start-welcome-v4.md",
			},
		],
	},
	{
		id: "surreal-start-fundamentals",
		label: "Surreal Start: Fundamentals",
		description:
			"An onboarding guide to SurrealDB as a database: creating, reading, changing, linking and indexing records, adding a schema, grouping, and transactions, one query at a time.",
		author: "SurrealDB Team",
		hidden: false,
		minimumVersion: "3.0",
		path: "notebooks/surreal-start-fundamentals/surreal-start-fundamentals.md",
		versions: [
			{
				id: "v3",
				hidden: false,
				minimumVersion: "3.0",
				path: "notebooks/surreal-start-fundamentals/surreal-start-fundamentals.md",
			},
			{
				id: "v4",
				hidden: false,
				minimumVersion: "4.0",
				path: "notebooks/surreal-start-fundamentals/surreal-start-fundamentals-v4.md",
			},
		],
	},
	{
		id: "surreal-start-graph",
		label: "Surreal Start: Graph",
		description:
			"An onboarding guide that builds a small social graph and walks it: edges that carry data, traversal in both directions, recursive queries, recommendations, shortest paths and a drawn graph, one query at a time.",
		author: "SurrealDB Team",
		hidden: false,
		minimumVersion: "3.0",
		path: "notebooks/surreal-start-graph/surreal-start-graph.md",
		versions: [
			{
				id: "v3",
				hidden: false,
				minimumVersion: "3.0",
				path: "notebooks/surreal-start-graph/surreal-start-graph.md",
			},
			{
				id: "v4",
				hidden: false,
				minimumVersion: "4.0",
				path: "notebooks/surreal-start-graph/surreal-start-graph-v4.md",
			},
		],
	},
	{
		id: "surreal-start-auth",
		label: "Surreal Start: Auth",
		description:
			"An onboarding guide that turns a database into a backend: sign-up and sign-in, hashed passwords, row-level permissions, a check on every request, system users and third-party tokens, one query at a time.",
		author: "SurrealDB Team",
		hidden: false,
		minimumVersion: "3.0",
		path: "notebooks/surreal-start-auth/surreal-start-auth.md",
		versions: [
			{
				id: "v3",
				hidden: false,
				minimumVersion: "3.0",
				path: "notebooks/surreal-start-auth/surreal-start-auth.md",
			},
			{
				id: "v4",
				hidden: false,
				minimumVersion: "4.0",
				path: "notebooks/surreal-start-auth/surreal-start-auth-v4.md",
			},
		],
	},
	{
		id: "surreal-start-ai",
		label: "Surreal Start: AI",
		description:
			"An onboarding guide that gives an AI agent a memory: storing what it learns with embeddings, recalling by meaning, freshness, importance, exact words and relationships, forgetting on purpose, and serving recall through a function and an API, one query at a time.",
		author: "SurrealDB Team",
		hidden: false,
		minimumVersion: "3.0",
		path: "notebooks/surreal-start-ai/surreal-start-ai.md",
		versions: [
			{
				id: "v3",
				hidden: false,
				minimumVersion: "3.0",
				path: "notebooks/surreal-start-ai/surreal-start-ai.md",
			},
			{
				id: "v4",
				hidden: false,
				minimumVersion: "4.0",
				path: "notebooks/surreal-start-ai/surreal-start-ai-v4.md",
			},
		],
	},
];

console.log("Building datasets...");

if (!existsSync("out")) {
	console.log("Creating output directory...");
	mkdirSync("out");
}

console.log("Writing datasets.json to output directory...");
writeFileSync("out/datasets.json", JSON.stringify(datasets, null, 4));

console.log("Writing notebooks.json to output directory...");
writeFileSync("out/notebooks.json", JSON.stringify(notebooks, null, 4));

console.log("Done!");
