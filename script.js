console.log("script.js is connected");

const WORKER_URL = "https://sdi-lookup.david-akinola.workers.dev/";

const frGenerate = document.getElementById("fr-generate");
const frCopy = document.getElementById("fr-copy");
const frOutput = document.getElementById("fr-output");
const frMessage = document.getElementById("fr-message");
const frMessageCount = document.getElementById("fr-message-count");
const frForm = document.getElementById("fr-form");

frGenerate.addEventListener("click", async function () {
    const frUrl = document.getElementById("fr-url");
    console.log(frUrl.value);

    let rawUrl = frUrl.value.trim();

    if (rawUrl === "") {
        frOutput.value = "Your page URL is required.";
        return;
    }

    if (rawUrl.startsWith("http") === false) {
        rawUrl = "https://" + rawUrl;
    }

    const parsedUrl = new URL(rawUrl);
    if (parsedUrl.hostname.endsWith("justgiving.com") === false) {
        frOutput.value = "Please enter a JustGiving page URL";
        return;
    }
    console.log(parsedUrl.pathname);

    const parts = parsedUrl.pathname.split("/");
    console.log(parts);

    const pageType = parts[1];
    console.log(pageType);
    if (pageType !== "fundraising" && pageType !== "page") {
        frOutput.value = "Please enter a valid fundraising page URL";
        return;
    }

    const shortName = parts[2];
    console.log(shortName);

    if (!shortName) {
        frOutput.value = "Please enter the full page URL, including the page name";
        return;
    }

    const amountText = document.getElementById("fr-amount").value;

    if (amountText === "") {
        frOutput.value = "Please choose a donation amount.";
        return;
    }

    const amount = Number(amountText).toFixed(2);
    console.log(amount);

    const currency = document.getElementById("fr-currency").value;

    const reference = document.getElementById("fr-reference").value.trim();

    if (reference === "") {
        frOutput.value = "Please enter a donation reference.";
        return;
    }

    const lookupUrl = `${WORKER_URL}?type=${pageType}&shortName=${encodeURIComponent(shortName)}`;
    console.log(lookupUrl);

    frOutput.value = "Looking up page...";
    let data;
    try {
        const response = await fetch(lookupUrl);
        data = await response.json();
    } catch (error) {
        console.log(error);
        frOutput.value = "Couldn't reach the lookup service. Please try again later.";
        return;
    }
    console.log(data);

    if (data.error) {
        frOutput.value = data.error;
        return;
    }

    const pageId = data.pageId;

    let link = `https://link.justgiving.com/v1/fundraisingpage/donate/pageId/${pageId}`;
    link += `?amount=${amount}`;
    link += `&currency=${currency}`;
    link += `&reference=${encodeURIComponent(reference)}`;

    const exitUrl = document.getElementById("fr-exit-url").value.trim();

    if (exitUrl !== "") {
        link += `&exitUrl=${encodeURIComponent(exitUrl)}`;
    }

    const message = document.getElementById("fr-message").value.trim();

    if (message !== "") {
        link += `&message=${encodeURIComponent(message)}`;
    }

    frOutput.value = link;
});

frCopy.addEventListener("click", function () {
    if (frOutput.value.startsWith("https://link.justgiving.com/") === false) {
        alert("Generate a valid link first");
        return;
    }
    navigator.clipboard.writeText(frOutput.value).then(function () {
        frCopy.textContent = "Copied!";
        setTimeout(function () {
            frCopy.textContent = "Copy";
        }, 2000);
    }).catch(function () {
        alert("Couldn't copy. Please select the link and copy it manually.");
    });
});

frMessage.addEventListener("input", function () {
    const remaining = frMessage.maxLength - frMessage.value.length;
    frMessageCount.textContent = remaining;
});

frForm.addEventListener("reset", function () {
    frMessageCount.textContent = frMessage.maxLength;
});

// Tabs
const tabFr = document.getElementById("tab-fr");
const tabCh = document.getElementById("tab-ch");
const panelFr = document.getElementById("panel-fr");
const panelCh = document.getElementById("panel-ch");

function showTab(tabName) {
    const showFr = tabName === "fr";

    panelFr.hidden = !showFr;
    panelCh.hidden = showFr;

    tabFr.setAttribute("aria-selected", showFr);
    tabCh.setAttribute("aria-selected", !showFr);
}

tabFr.addEventListener("click", function () {
    showTab("fr");
});

tabCh.addEventListener("click", function () {
    showTab("ch");
});

// Charity search
const chSearch = document.getElementById("ch-search");
const chResults = document.getElementById("ch-results");
const chCharityId = document.getElementById("ch-charity-id");
const PLACEHOLDER_LOGO = "images/charity-placeholder.svg";

let searchTimer;

chSearch.addEventListener("input", function () {
    clearTimeout(searchTimer);
    chCharityId.value = "";
    chResults.replaceChildren();

    const q = chSearch.value.trim();
    if (q.length < 3) {
        return;
    }

    searchTimer = setTimeout(function () {
        searchCharities(q);
    }, 300);
});

async function searchCharities(q) {
    let data;
    try {
        const response = await fetch(`${WORKER_URL}?type=charity&q=${encodeURIComponent(q)}`);
        data = await response.json();
    } catch (error) {
        console.log(error);
        data = { error: "Couldn't reach the search service. Please try again later." };
    }

    if (chSearch.value.trim() !== q) { return; }

    chResults.replaceChildren();

    if (data.error) {
        const li = document.createElement("li");
        li.textContent = data.error;
        chResults.appendChild(li);
        return;
    }

    if (data.charities.length === 0) {
        const li = document.createElement("li");
        li.textContent = "No charities found";
        chResults.appendChild(li);
        return;
    }

    data.charities.forEach(function (charity) {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "charity-option";

        if (charity.logo) {
            const img = document.createElement("img");
            img.src = charity.logo || PLACEHOLDER_LOGO;
            img.alt = "";
            img.width = 40;
            img.height = 40;
            img.addEventListener("error", function () {
                img.src = PLACEHOLDER_LOGO;
            }, { once: true });
            btn.appendChild(img);
        }

        const name = document.createElement("span");
        name.className = "charity-name";
        name.textContent = charity.name;
        btn.appendChild(name);

        if (charity.subtext) {
            const subtext = document.createElement("span");
            subtext.className = "charity-subtext";
            subtext.textContent = charity.subtext;
            btn.appendChild(subtext);
        }

        btn.addEventListener("click", function () {
            chCharityId.value = charity.id;
            chSearch.value = charity.name;
            chResults.replaceChildren();
        });

        li.appendChild(btn);
        chResults.appendChild(li);
    });
}

const chForm = document.getElementById("ch-form");

chForm.addEventListener("reset", function () {
    clearTimeout(searchTimer);
    chCharityId.value = "";
    chResults.replaceChildren();
});

