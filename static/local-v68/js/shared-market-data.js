
(function () {
    "use strict";

    if (window.IPOVerdictSharedMarket) return;

    const originalFetch = window.fetch.bind(window);

    const TTL = 10000;

    let cached = null;
    let pending = null;

    const stats = {
        networkRequests: 0,
        sharedRequests: 0,
        cacheHits: 0,
        failures: 0
    };

    function subscribe(promise, signal) {

        if (!signal) {
            return promise.then(response => response.clone());
        }

        return new Promise((resolve, reject) => {

            if (signal.aborted) {
                reject(new DOMException("Aborted", "AbortError"));
                return;
            }

            const abort = () => {
                reject(new DOMException("Aborted", "AbortError"));
            };

            signal.addEventListener("abort", abort, {once:true});

            promise.then(response => {
                signal.removeEventListener("abort", abort);

                if (!signal.aborted) {
                    resolve(response.clone());
                }
            }, error => {
                signal.removeEventListener("abort", abort);
                reject(error);
            });
        });
    }

    function request(signal) {

        if (signal?.aborted) {
            return Promise.reject(
                new DOMException("Aborted", "AbortError")
            );
        }

        if (cached && Date.now() - cached.time < TTL) {
            stats.cacheHits++;
            return subscribe(
                Promise.resolve(cached.response), signal
            );
        }

        if (pending) {
            stats.sharedRequests++;
            return subscribe(pending, signal);
        }

        stats.networkRequests++;

        pending = (async () => {

            const controller = new AbortController();

            const timer = setTimeout(
                () => controller.abort(), 25000
            );

            try {

                const response = await originalFetch(
                    "/api/ipos",
                    {
                        cache: "no-store",
                        signal: controller.signal
                    }
                );

                const body = await response.arrayBuffer();

                const saved = new Response(body, {
                    status: response.status,
                    statusText: response.statusText,
                    headers: response.headers
                });

                if (response.ok) {
                    cached = {
                        response: saved,
                        time: Date.now()
                    };
                } else {
                    stats.failures++;
                }

                return saved;

            } catch (error) {

                stats.failures++;
                throw error;

            } finally {

                clearTimeout(timer);
                pending = null;
            }
        })();

        return subscribe(pending, signal);
    }

    window.IPOVerdictSharedMarket = {
        request,
        stats,
        invalidate() {
            cached = null;
        }
    };

})();
