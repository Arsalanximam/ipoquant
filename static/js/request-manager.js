

// V7 API PERFORMANCE MANAGER

(function () {

    if (window.IPOVerdictRequests) return;

    const originalFetch = window.fetch.bind(window);

    const cache = new Map();
    const pending = new Map();

    const MAX_CACHE = 60;
    const MAX_RESPONSE_BYTES = 4000000;

    const stats = {
        networkRequests: 0,
        cacheHits: 0,
        duplicateRequestsAvoided: 0,
        retries: 0,
        timeouts: 0
    };

    function policy(path) {

        if (/^\/api\/ipo\/[^/]+\/financials$/.test(path)) {
            return 120000;
        }

        if (path === "/api/historical/explorer") {
            return 300000;
        }

        if (/^\/api\/ipo\/[^/]+\/history$/.test(path)) {
            return 15000;
        }

        return 0;
    }

    function cleanup() {

        const now = Date.now();

        for (const [key,value] of cache) {

            if (value.expires <= now) {
                cache.delete(key);
            }
        }

        while (cache.size > MAX_CACHE) {

            cache.delete(
                cache.keys().next().value
            );
        }
    }

    async function request(url, ttl) {

        for (let attempt = 0; attempt < 2; attempt++) {

            const controller = new AbortController();

            const timer = setTimeout(() => {
                controller.abort();
            }, 60000);

            try {

                stats.networkRequests++;

                const response = await originalFetch(
                    url,
                    {
                        method: "GET",
                        credentials: "same-origin",
                        signal: controller.signal,
                        cache: "no-store"
                    }
                );

                if (
                    attempt === 0 &&
                    [502,503,504].includes(response.status)
                ) {

                    stats.retries++;

                    await response.body?.cancel();

                    await new Promise(resolve =>
                        setTimeout(resolve, 800)
                    );

                    continue;
                }

                const body = await response.arrayBuffer();

                const record = {
                    body,
                    status: response.status,
                    statusText: response.statusText,
                    headers: Array.from(response.headers),
                    expires: Date.now() + ttl
                };

                if (
                    response.ok &&
                    body.byteLength <= MAX_RESPONSE_BYTES &&
                    (response.headers.get("content-type") || "")
                        .includes("application/json")
                ) {

                    cache.set(url, record);
                    cleanup();
                }

                return record;

            } catch (error) {

                if (error.name === "AbortError") {

                    stats.timeouts++;
                    throw error;
                }

                if (
                    attempt === 0 &&
                    error instanceof TypeError
                ) {

                    stats.retries++;

                    await new Promise(resolve =>
                        setTimeout(resolve, 800)
                    );

                    continue;
                }

                throw error;

            } finally {
                clearTimeout(timer);
            }
        }

        throw new Error("Request failed");
    }

    function makeResponse(record) {

        const headers = new Headers(record.headers);

        headers.delete("content-encoding");
        headers.delete("content-length");

        return new Response(
            [204,205,304].includes(record.status)
                ? null
                : record.body.slice(0),
            {
                status: record.status,
                statusText: record.statusText,
                headers
            }
        );
    }

    window.fetch = async function(input, options) {

        // Preserve custom requests and caller cancellation.
        if (
            typeof input !== "string" ||
            (options && Object.keys(options).length)
        ) {
            return originalFetch(input, options);
        }

        let url;

        try {

            url = new URL(input, location.href);

        } catch (error) {

            return originalFetch(input, options);
        }

        if (url.origin !== location.origin) {
            return originalFetch(input, options);
        }

        const ttl = policy(url.pathname);

        if (!ttl) {
            return originalFetch(input, options);
        }

        const key = url.href;

        cleanup();

        const cached = cache.get(key);

        if (cached) {

            stats.cacheHits++;

            return makeResponse(cached);
        }

        if (pending.has(key)) {

            stats.duplicateRequestsAvoided++;

            return makeResponse(
                await pending.get(key)
            );
        }

        const promise = request(key, ttl);

        pending.set(key, promise);

        try {

            return makeResponse(await promise);

        } finally {

            pending.delete(key);
        }
    };

    window.IPOVerdictRequests = {

        stats() {

            cleanup();

            return {
                ...stats,
                cachedResponses: cache.size,
                pendingRequests: pending.size
            };
        },

        clear() {
            cache.clear();
        }
    };

    setInterval(cleanup, 60000);

    console.info("IPO Quant request manager active");

})();
