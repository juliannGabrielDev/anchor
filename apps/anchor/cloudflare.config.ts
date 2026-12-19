import { resolveEnvironment } from './scripts/db-env.mjs';

const target = resolveEnvironment(process.env.ANCHOR_ENV, process.env);

export default {
  worker: {
    name: target.workerName,
    compatibilityDate: target.compatibilityDate,
    compatibilityFlags: target.compatibilityFlags,
    env: {
      [target.binding]: {
        type: 'd1',
        name: target.dbName,
        id: target.dbId,
      },
    },
  },
};
