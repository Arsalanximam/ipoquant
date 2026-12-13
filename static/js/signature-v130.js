
(function () {
    "use strict";

    function initialize() {
        if (document.body.classList.contains(
            "iq-signature"
        )) return;

        document.body.classList.add("iq-signature");

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        );

        const progress = document.createElement("div");

        progress.id = "iqReadingProgress";
        progress.setAttribute("aria-hidden", "true");

        document.body.appendChild(progress);

        let pending = false;

        function updateProgress() {
            const root = document.documentElement;
            const available =
                root.scrollHeight - root.clientHeight;

            const ratio = available > 0
                ? Math.max(
                    0,
                    Math.min(1, root.scrollTop / available)
                  )
                : 0;

            progress.style.transform =
                "scaleX(" + ratio + ")";

            pending = false;
        }

        function scheduleProgress() {
            if (pending) return;

            pending = true;
            requestAnimationFrame(updateProgress);
        }

        window.addEventListener(
            "scroll",
            scheduleProgress,
            {passive: true}
        );

        window.addEventListener(
            "resize",
            scheduleProgress,
            {passive: true}
        );

        updateProgress();

        if (!reducedMotion.matches) {
            const main = document.querySelector(
                "main, #mainContent, .main-content"
            );

            if (main) {
                main.classList.add("iq-signature-enter");

                main.addEventListener(
                    "animationend",
                    () => main.classList.remove(
                        "iq-signature-enter"
                    ),
                    {once: true}
                );
            }
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            {once: true}
        );
    } else {
        initialize();
    }
})();
