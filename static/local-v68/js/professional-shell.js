
(function () {
    function arrange() {
        const launcher = document.querySelector(".iv31-launcher");
        const brand = document.getElementById("brandHome");

        if (!launcher || !brand) return;

        const header = brand.closest("header")
            || document.querySelector("header");

        if (!header) return;

        if (launcher.closest(".iv35-header-tools")) return;

        const tools = document.createElement("div");
        tools.className = "iv35-header-tools";

        tools.append(launcher);
        header.append(tools);
    }

    function start() {
        arrange();
        setTimeout(arrange, 500);
        setTimeout(arrange, 1500);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();
