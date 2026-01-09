import alchemy from "alchemy";
import {
  AnalyticsEngineDataset,
  DurableObjectNamespace,
  R2Bucket,
  Worker,
} from "alchemy/cloudflare";

// Validate required environment variables
const requiredEnvVars = ['JSON_RPC_URL', 'AUTH_SECRET', 'ALCHEMY_PASSWORD'] as const;
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

const app = await alchemy("devtool", {
  password: process.env.ALCHEMY_PASSWORD,
});

const stage = app.stage ?? "dev";
const normalizedStage = stage === "production" ? "prod" : stage;
const isProd = normalizedStage === "prod";
const suffix = isProd ? "" : `-${normalizedStage}`;
const compatibilityDate = "2024-12-30";

const analyticsDataset = AnalyticsEngineDataset("metrics", {
  dataset: `devtool_metrics_${isProd ? "prod" : normalizedStage}`,
});

const contractsBucket = await R2Bucket("contracts-bucket", {
  name: isProd
    ? "devtool-contracts-production"
    : `devtool-contracts-${normalizedStage}`,
});

const blockFeedBlock = DurableObjectNamespace("block-feed-block", {
  className: "BlockFeedDO",
  sqlite: true,
});

const blockFeedSync = DurableObjectNamespace("block-feed-sync", {
  className: "BlockFeedDO",
  sqlite: true,
});

const jsonRpcUrl = process.env.JSON_RPC_URL;
const authSecret = process.env.AUTH_SECRET;
const basescanApiKey = process.env.BASESCAN_API_KEY;
const allowedOrigin = process.env.ALLOWED_ORIGIN;

const secretBinding = (value: string | undefined) =>
  value ? alchemy.secret(value) : undefined;

const jsonRpcUrlSecret = secretBinding(jsonRpcUrl);
const authSecretBinding = secretBinding(authSecret);
const basescanApiKeySecret = secretBinding(basescanApiKey);

const baseWorkerConfig = {
  compatibilityDate,
  observability: { enabled: true },
  url: true,
};

const rpcWorker = await Worker("rpc", {
  ...baseWorkerConfig,
  name: `devtool-rpc${suffix}`,
  entrypoint: "../worker-rpc/src/index.ts",
  bindings: {
    METRICS: analyticsDataset,
    ...(jsonRpcUrlSecret ? { JSON_RPC_URL: jsonRpcUrlSecret } : {}),
    ...(authSecretBinding ? { AUTH_SECRET: authSecretBinding } : {}),
  },
});

const syncWorker = await Worker("sync", {
  ...baseWorkerConfig,
  name: `devtool-sync${suffix}`,
  entrypoint: "../worker-sync/src/index.ts",
  bindings: {
    BLOCK_FEED: blockFeedSync,
    METRICS: analyticsDataset,
  },
});

await Worker("block", {
  ...baseWorkerConfig,
  name: `devtool-block${suffix}`,
  entrypoint: "../worker-block/src/index.ts",
  bindings: {
    BLOCK_FEED: blockFeedBlock,
    METRICS: analyticsDataset,
    ...(jsonRpcUrlSecret ? { JSON_RPC_URL: jsonRpcUrlSecret } : {}),
  },
});

const contractsWorker = await Worker("contracts", {
  ...baseWorkerConfig,
  name: `devtool-contracts${suffix}`,
  entrypoint: "../worker-contracts/src/index.ts",
  bindings: {
    CONTRACTS_BUCKET: contractsBucket,
    METRICS: analyticsDataset,
    ...(jsonRpcUrlSecret ? { JSON_RPC_URL: jsonRpcUrlSecret } : {}),
    ...(basescanApiKeySecret ? { BASESCAN_API_KEY: basescanApiKeySecret } : {}),
    ...(authSecretBinding ? { AUTH_SECRET: authSecretBinding } : {}),
    ...(allowedOrigin ? { ALLOWED_ORIGIN: allowedOrigin } : {}),
  },
});

await Worker("metrics", {
  ...baseWorkerConfig,
  name: `devtool-metrics${suffix}`,
  entrypoint: "../worker-metrics/src/index.ts",
  bindings: {
    METRICS: analyticsDataset,
  },
});

// App assets are built in packages/app/dist.
await Worker("app", {
  ...baseWorkerConfig,
  name: `devtool-app${suffix}`,
  entrypoint: "../app/dist/_worker.js",
  assets: {
    path: "../app/dist",
  },
  compatibilityFlags: ["nodejs_compat"],
  noBundle: true,
  bindings: {
    RPC: rpcWorker,
    SYNC: syncWorker,
    CONTRACTS: contractsWorker,
    METRICS: analyticsDataset,
    CHAIN_ID: "8453",
    ...(authSecretBinding ? { AUTH_SECRET: authSecretBinding } : {}),
  },
});

await app.finalize();
