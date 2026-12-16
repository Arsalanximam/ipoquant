
(function () {

    function optimizeDashboardLayout() {

        const toggle = document.getElementById(
            "comparisonToggle"
        );

        const comparison = toggle?.closest(".hist-panel");

        const historical = document.getElementById(
            "historicalIntelligence"
        );

        if (!comparison || !historical) return;

        const parent = historical.parentElement;

        if (comparison.parentElement !== parent) {

            console.warn(
                "Dashboard layout: different panel containers"
            );

            return;
        }

        if (parent.dataset.ivLayoutOptimized) return;

        parent.dataset.ivLayoutOptimized = "true";

        parent.appendChild(comparison);
        parent.appendChild(historical);

        const reliability = document.getElementById(
            "ivReliability"
        );

        if (
            reliability &&
            reliability.parentElement === parent
        ) {

            parent.appendChild(reliability);
        }

        console.info(
            "IPO Quant: dashboard layout optimized"
        );
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            optimizeDashboardLayout,
            {once: true}
        );

    } else {

        optimizeDashboardLayout();
    }

})();
