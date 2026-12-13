
(function () {
    "use strict";

    if (window.IPOVerdictRecovery) return;

    const originalFetch = window.fetch.bind(window);

    const allowed = new Set([
        "/api/ipos",
        "/api/dashboard",
        "/api/market/refresh-status"
    ]);

    const retryStatuses = new Set([502, 503, 504]);

    const stats = {
        requests: 0,
        retries: 0,
        recovered: 0,
        failures: 0,
        timeouts: 0
    };

    window.IPOVerdictRecovery = stats;

    const delay = ms =>
        new Promise(resolve => setTimeout(resolve, ms));

    window.fetch = async function(input, options) {

        if (typeof input !== "string" || options) {
            return originalFetch(input, options);
        }

        const url = new URL(input, location.href);

        if (
            url.origin !== location.origin ||
            !allowed.has(url.pathname) ||
            url.search
        ) {
            return originalFetch(input, options);
        }

        stats.requests++;

        for (let attempt = 0; attempt < 2; attempt++) {

            const controller = new AbortController();

            const timer = setTimeout(
                () => controller.abort(), 20000
            );

            try {

                const response = await originalFetch(
                    input,
                    {signal: controller.signal}
                );

                if (
                    retryStatuses.has(response.status) &&
                    attempt === 0 &&
                    navigator.onLine
                ) {
                    if (response.body) {
                        response.body.cancel().catch(() => {});
                    }

                    stats.retries++;
                    await delay(1200);
                    continue;
                }

                if (response.ok && attempt > 0) {
                    stats.recovered++;
                }

                if (!response.ok) {
                    stats.failures++;
                }

                return response;

            } catch (error) {

                if (error.name === "AbortError") {
                    stats.timeouts++;
                }

                const retryable =
                    error.name === "AbortError" ||
                    error instanceof TypeError;

                if (
                    attempt === 0 &&
                    retryable &&
                    navigator.onLine
                ) {
                    stats.retries++;
                    await delay(1200);
                    continue;
                }

                stats.failures++;
                throw error;

            } finally {

                clearTimeout(timer);
            }
        }
    };

    window.addEventListener("offline", () => {
        document.documentElement.dataset.ivNetwork = "offline";
    });

    window.addEventListener("online", () => {
        document.documentElement.dataset.ivNetwork = "online";
    });

    document.documentElement.dataset.ivNetwork =
        navigator.onLine ? "online" : "offline";

    console.info("IPO Quant market recovery active");

})();
