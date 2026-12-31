import { expect, test as base } from '@playwright/test';
import emulatorConfig from '../../firebase.emulators.json' with { type: 'json' };

const { emulators } = emulatorConfig;

export const test = base.extend<{ localNetwork: void }>({
  localNetwork: [
    async ({ context, baseURL }, use) => {
      const localAddresses = new Set([
        new URL(baseURL!).host,
        ...[emulators.auth, emulators.database, emulators.storage].map(
          ({ host, port }) => `${host}:${port}`,
        ),
      ]);
      const unexpectedHosts = new Set<string>();

      await context.route('**/*', route => {
        const { host, hostname } = new URL(route.request().url());
        if (localAddresses.has(host)) return route.continue();
        if (
          hostname !== 'fonts.googleapis.com' &&
          hostname !== 'fonts.gstatic.com'
        ) {
          unexpectedHosts.add(host);
        }
        return route.abort();
      });

      await context.routeWebSocket('**/*', socket => {
        const { host } = new URL(socket.url());
        if (localAddresses.has(host)) {
          socket.connectToServer();
        } else {
          unexpectedHosts.add(host);
          void socket.close();
        }
      });

      await use();
      expect(
        [...unexpectedHosts],
        'Unexpected external network requests',
      ).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
