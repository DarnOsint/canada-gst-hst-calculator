(function () {
    "use strict";

    // 2025 Canadian tax rates by province/territory
    const TAX_DATA = {
        AB: { name: "Alberta",                       gst: 5,     pst: 0,     pstLabel: "--",          type: "GST" },
        BC: { name: "British Columbia",              gst: 5,     pst: 7,     pstLabel: "7% PST",      type: "GST+PST" },
        MB: { name: "Manitoba",                      gst: 5,     pst: 7,     pstLabel: "7% RST",      type: "GST+RST" },
        NB: { name: "New Brunswick",                 gst: 0,     pst: 15,    pstLabel: "15% HST",     type: "HST" },
        NL: { name: "Newfoundland and Labrador",     gst: 0,     pst: 15,    pstLabel: "15% HST",     type: "HST" },
        NT: { name: "Northwest Territories",         gst: 5,     pst: 0,     pstLabel: "--",          type: "GST" },
        NS: { name: "Nova Scotia",                   gst: 0,     pst: 15,    pstLabel: "15% HST",     type: "HST" },
        NU: { name: "Nunavut",                       gst: 5,     pst: 0,     pstLabel: "--",          type: "GST" },
        ON: { name: "Ontario",                       gst: 0,     pst: 13,    pstLabel: "13% HST",     type: "HST" },
        PE: { name: "Prince Edward Island",          gst: 0,     pst: 15,    pstLabel: "15% HST",     type: "HST" },
        QC: { name: "Quebec",                        gst: 5,     pst: 9.975, pstLabel: "9.975% QST",  type: "GST+QST" },
        SK: { name: "Saskatchewan",                  gst: 5,     pst: 6,     pstLabel: "6% PST",      type: "GST+PST" },
        YT: { name: "Yukon",                         gst: 5,     pst: 0,     pstLabel: "--",          type: "GST" },
    };

    // Province order for the comparison table
    const PROVINCE_ORDER = ["AB", "BC", "MB", "NB", "NL", "NT", "NS", "NU", "ON", "PE", "QC", "SK", "YT"];

    // --- Calculation helpers ---

    function combinedRate(code) {
        const d = TAX_DATA[code];
        return d.gst + d.pst;
    }

    function calcForward(preTax, code) {
        const d = TAX_DATA[code];
        const gstAmt = preTax * (d.gst / 100);
        const pstAmt = preTax * (d.pst / 100);
        const totalTax = gstAmt + pstAmt;
        return {
            preTax:   preTax,
            gst:      gstAmt,
            pst:      pstAmt,
            totalTax: totalTax,
            total:    preTax + totalTax,
        };
    }

    function calcReverse(total, code) {
        const rate = combinedRate(code);
        const preTax = total / (1 + rate / 100);
        return calcForward(preTax, code);
    }

    function fmt(n) {
        return "$" + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    // --- DOM references ---
    const provinceSelect  = document.getElementById("province");
    const amountInput     = document.getElementById("amount");
    const directionSelect = document.getElementById("calc-direction");
    const calculateBtn    = document.getElementById("calculate-btn");
    const resultsDiv      = document.getElementById("results");

    const resultPretax   = document.getElementById("result-pretax");
    const resultGst      = document.getElementById("result-gst");
    const resultPst      = document.getElementById("result-pst");
    const resultTotalTax = document.getElementById("result-total-tax");
    const resultTotal    = document.getElementById("result-total");
    const labelGst       = document.getElementById("label-gst");
    const labelPst       = document.getElementById("label-pst");

    const comparisonBody       = document.getElementById("comparison-body");
    const compAmountHeader     = document.getElementById("comparison-amount-header");
    const compTotalHeader      = document.getElementById("comparison-total-header");

    // --- Render comparison table (static rates + optional amount columns) ---

    function renderComparison(amount, direction) {
        const showAmount = typeof amount === "number" && amount > 0;

        compAmountHeader.classList.toggle("hidden", !showAmount);
        compTotalHeader.classList.toggle("hidden", !showAmount);

        const selectedCode = provinceSelect.value;

        let html = "";
        PROVINCE_ORDER.forEach(function (code) {
            const d = TAX_DATA[code];
            const combined = combinedRate(code);
            const isActive = code === selectedCode;

            let taxCell = "";
            let totalCell = "";
            if (showAmount) {
                const r = direction === "forward" ? calcForward(amount, code) : calcReverse(amount, code);
                taxCell   = "<td>" + fmt(r.totalTax) + "</td>";
                totalCell = "<td>" + fmt(r.total) + "</td>";
            }

            html += "<tr" + (isActive ? ' class="active-row"' : "") + ">"
                + "<td>" + d.name + " (" + code + ")</td>"
                + "<td>" + (d.gst > 0 ? d.gst + "%" : "--") + "</td>"
                + "<td>" + d.pstLabel + "</td>"
                + "<td>" + combined + "%</td>"
                + taxCell
                + totalCell
                + "</tr>";
        });
        comparisonBody.innerHTML = html;
    }

    // --- Main calculate handler ---

    function handleCalculate() {
        var rawValue = amountInput.value.trim();
        if (rawValue === "" || isNaN(rawValue) || Number(rawValue) < 0) {
            resultsDiv.classList.add("hidden");
            renderComparison(null, null);
            return;
        }

        var amount    = parseFloat(rawValue);
        var code      = provinceSelect.value;
        var direction = directionSelect.value;
        var d         = TAX_DATA[code];

        var result = direction === "forward" ? calcForward(amount, code) : calcReverse(amount, code);

        // Update labels
        if (d.type === "HST") {
            labelGst.textContent = "GST (included in HST)";
            labelPst.textContent = d.pstLabel;
        } else {
            labelGst.textContent = "GST (" + d.gst + "%)";
            labelPst.textContent = d.pst > 0 ? d.pstLabel : "Provincial Tax";
        }

        resultPretax.textContent   = fmt(result.preTax);
        resultGst.textContent      = d.type === "HST" ? "--" : fmt(result.gst);
        resultPst.textContent      = d.pst > 0 ? fmt(result.pst) : "$0.00";
        resultTotalTax.textContent = fmt(result.totalTax);
        resultTotal.textContent    = fmt(result.total);

        resultsDiv.classList.remove("hidden");

        renderComparison(amount, direction);
    }

    // --- Event listeners ---

    calculateBtn.addEventListener("click", handleCalculate);

    amountInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
            handleCalculate();
        }
    });

    // Initial comparison table (rates only, no amount)
    renderComparison(null, null);
})();
