export default {
  worker: {
    name: 'anchor-local-smoke',
    compatibilityDate: '2026-01-01',
    compatibilityFlags: ['nodejs_compat'],
    env: {
      DB: {
        type: 'd1',
        name: 'anchor-local-db',
        id: '00000000-0000-4000-8000-000000000000',
      },
    },
  },
};
