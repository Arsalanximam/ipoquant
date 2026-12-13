
(function () {
    "use strict";

    if (window.IPOVerdictMarketOptimizer) return;

    const originalFetch = window.fetch.bind(window);
    const pending = new Map();
    const cache = new Map();

    const TTL = 5000;

    const stats = {
        networkRequests: 0,
        sharedRequests: 0,
        cacheHits: 0,
        failures: 0
    };

    window.IPOVerdictMarketOptimizer = stats;

    const allowed = new Set([
        "/api/ipos",
        "/api/dashboard",
        "/api/market/refresh-status"
    ]);

    window.fetch = async function(input, options) {

        if (typeof input !== "string") {
            return originalFetch(input, options);
        }

        const url = new URL(input, location.href);

        const method = String(
            options?.method || "GET"
        ).toUpperCase();

        if (
            url.origin !== location.origin ||
            method !== "GET" ||
            !allowed.has(url.pathname) ||
            url.search ||
            options?.headers ||
            options?.body ||
            options?.credentials ||
            options?.mode ||
            options?.redirect ||
            options?.signal ||
            options?.cache === "no-store" ||
            options?.cache === "reload"
        ) {
            return originalFetch(input, options);
        }

        const key = url.href;
        const saved = cache.get(key);

        if (saved && Date.now() - saved.time < TTL) {

            stats.cacheHits++;

            return saved.response.clone();
        }

        cache.delete(key);

        if (pending.has(key)) {

            stats.sharedRequests++;

            const response = await pending.get(key);

            return response.clone();
        }

        stats.networkRequests++;

        const request = (async () => {

            try {

                const response = await originalFetch(
                    input, options
                );

                if (response.ok) {

                    cache.set(key, {
                        time: Date.now(),
                        response: response.clone()
                    });

                } else {

                    stats.failures++;
                }

                return response;

            } catch (error) {

                stats.failures++;
                throw error;
            }

        })();

        pending.set(key, request);

        try {

            const response = await request;

            return response.clone();

        } finally {

            pending.delete(key);
        }
    };

})();
