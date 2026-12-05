/* global afterEach */
// Shared reads and what screens saw live for the session: each test starts with none.
afterEach(() => require('./src/api/cache').clearCache());