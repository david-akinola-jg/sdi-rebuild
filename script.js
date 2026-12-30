const WORKER_URL = "https://sdi-lookup.david-akinola.workers.dev/";

const MIN_AMOUNT = 2;
const MAX_AMOUNT = 100000;
const frGenerate = document.getElementById("fr-generate");
const frCopy = document.getElementById("fr-copy");
const frOutput = document.getElementById("fr-output");

// Shared: read and check the fields all forms have
function readDonationFields(prefix) {
    const amountText = document.getElementById(`${prefix}-amount`).value;
    const amountNumber = Number(amountText);
    if (amountText === "" || amountNumber < MIN_AMOUNT || amountNumber > MAX_AMOUNT) {
        return { error: `Please enter an amount between ${MIN_AMOUNT} and ${MAX_AMOUNT}` };
    }

    const reference = document.getElementById(`${prefix}-reference`).value.trim();
    if (reference === "") {
        return { error: "Please enter a donation reference." };
    }

    return {
        amount: amountNumber.toFixed(2),
        currency: document.getElementById(`${prefix}-currency`).value,
        reference: reference,
        exitUrl: document.getElementById(`${prefix}-exit-url`).value.trim(),
        message: document.getElementById(`${prefix}-message`).value.trim()
    };
}

// Shared: add the fields to a link's base address
function buildDonationLink(baseLink, fields) {
    let link = `${baseLink}?amount=${fields.amount}`;
    link += `&currency=${fields.currency}`;
    link += `&reference=${encodeURIComponent(fields.reference)}`;

    if (fields.exitUrl !== "") {
        link += `&exitUrl=${encodeURIComponent(fields.exitUrl)}`;
    }

    if (fields.message !== "") {
        link += `&message=${encodeURIComponent(fields.message)}`;
    }

    return link;
}

frGenerate.addEventListener("click", async function () {
    let rawUrl = document.getElementById("fr-url").value.trim();

    if (rawUrl === "") {
        frOutput.value = "Your page URL is required.";
        return;
    }

    if (rawUrl.startsWith("http") === false) {
        rawUrl = "https://" + rawUrl;
    }

    let parsedUrl;
    try {
        parsedUrl = new URL(rawUrl);
    } catch (error) {
        frOutput.value = "Please enter a valid URL";
        return;
    }

    if (parsedUrl.hostname.endsWith("justgiving.com") === false) {
        frOutput.value = "Please enter a JustGiving fundraising page URL";
        return;
    }

    const parts = parsedUrl.pathname.split("/");

    const pageType = parts[1];
    if (pageType !== "fundraising" && pageType !== "page") {
        frOutput.value = "Please enter a valid fundraising page URL";
        return;
    }

    const shortName = parts[2];

    if (!shortName) {
        frOutput.value = "Please enter the full fundraising page URL";
        return;
    }

    const fields = readDonationFields("fr");
    if (fields.error) {
        frOutput.value = fields.error;
        return;
    }

    const lookupUrl = `${WORKER_URL}?type=${pageType}&shortName=${encodeURIComponent(shortName)}`;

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

    if (data.error) {
        frOutput.value = data.error;
        return;
    }

    const link = buildDonationLink(`https://link.justgiving.com/v1/fundraisingpage/donate/pageId/${data.pageId}`, fields);
    frOutput.value = link;
});

function copyLink(outputBox, copyButton) {
    if (outputBox.value.startsWith("https://link.justgiving.com/") === false) {
        alert("Generate a valid link first");
        return;
    }
    navigator.clipboard.writeText(outputBox.value).then(function () {
        copyButton.textContent = "Copied!";
        setTimeout(function () {
            copyButton.textContent = "Copy";
        }, 2000);
    }).catch(function () {
        alert("Couldn't copy. Please select the link and copy it manually.");
    });
}

frCopy.addEventListener("click", function () {
    copyLink(frOutput, frCopy);
});

// Tabs
const TAB_NAMES = ["fr", "ch", "cp"];

function showTab(tabName) {
    TAB_NAMES.forEach(function (name) {
        const isSelected = name === tabName;
        document.getElementById(`panel-${name}`).hidden = !isSelected;
        document.getElementById(`tab-${name}`).setAttribute("aria-selected", isSelected);
    });
}

TAB_NAMES.forEach(function (name) {
    document.getElementById(`tab-${name}`).addEventListener("click", function () {
        showTab(name);
    });
});

// Charity search
const chSearch = document.getElementById("ch-search");
const chResults = document.getElementById("ch-results");
const chCharityId = document.getElementById("ch-charity-id");
const PLACEHOLDER_LOGO = "images/charity-placeholder.svg";
const chGenerate = document.getElementById("ch-generate");
const chCopy = document.getElementById("ch-copy");
const chOutput = document.getElementById("ch-output");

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


        const img = document.createElement("img");
        img.src = charity.logo || PLACEHOLDER_LOGO;
        img.alt = "";
        img.width = 40;
        img.height = 40;
        img.addEventListener("error", function () {
            img.src = PLACEHOLDER_LOGO;
        }, { once: true });
        btn.appendChild(img);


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

chGenerate.addEventListener("click", function () {
    if (chCharityId.value === "") {
        chOutput.value = "Please search for and pick a charity.";
        return;
    }

    const fields = readDonationFields("ch");
    if (fields.error) {
        chOutput.value = fields.error;
        return;
    }

    const link = buildDonationLink(`https://link.justgiving.com/v1/charity/donate/charityId/${chCharityId.value}`, fields);
    chOutput.value = link;
});

chCopy.addEventListener("click", function () {
    copyLink(chOutput, chCopy);
});

// Campaigns
const cpGenerate = document.getElementById("cp-generate");
const cpCopy = document.getElementById("cp-copy");
const cpOutput = document.getElementById("cp-output");

cpGenerate.addEventListener("click", async function () {
    let rawUrl = document.getElementById("cp-url").value.trim();

    if (rawUrl === "") {
        cpOutput.value = "Your campaign page URL is required.";
        return;
    }

    if (rawUrl.startsWith("http") === false) {
        rawUrl = "https://" + rawUrl;
    }

    let parsedUrl;
    try {
        parsedUrl = new URL(rawUrl);
    } catch (error) {
        cpOutput.value = "Please enter a valid URL";
        return;
    }

    if (parsedUrl.hostname.endsWith("justgiving.com") === false) {
        cpOutput.value = "Please enter a JustGiving campaign page URL";
        return;
    }

    const parts = parsedUrl.pathname.split("/");

    if (parts[1] !== "campaign") {
        cpOutput.value = "Please enter a valid campaign page URL";
        return;
    }

    const shortName = parts[2];

    if (!shortName) {
        cpOutput.value = "Please enter the full campaign URL";
        return;
    }

    const fields = readDonationFields("cp");
    if (fields.error) {
        cpOutput.value = fields.error;
        return;
    }

    const lookupUrl = `${WORKER_URL}?type=campaign&shortName=${encodeURIComponent(shortName)}`;

    cpOutput.value = "Looking up campaign...";
    let data;
    try {
        const response = await fetch(lookupUrl);
        data = await response.json();
    } catch (error) {
        console.log(error);
        cpOutput.value = "Couldn't reach the lookup service. Please try again later.";
        return;
    }

    if (data.error) {
        cpOutput.value = data.error;
        return;
    }

    const link = buildDonationLink(`https://link.justgiving.com/v1/campaign/donate/campaignGuid/${data.campaignGuid}`, fields);
    cpOutput.value = link;
});

cpCopy.addEventListener("click", function () {
    copyLink(cpOutput, cpCopy);
});

// Shared: message counter (visible number + screen-reader announcement)
function setupMessageCounter(prefix) {
    const message = document.getElementById(`${prefix}-message`);
    const count = document.getElementById(`${prefix}-message-count`);
    const srStatus = document.getElementById(`${prefix}-message-sr`);
    const form = document.getElementById(`${prefix}-form`);
    let srTimer;

    message.addEventListener("input", function () {
        const remaining = message.maxLength - message.value.length;
        count.textContent = remaining;

        clearTimeout(srTimer);
        srTimer = setTimeout(function () {
            const word = remaining === 1 ? "character" : "characters";
            srStatus.textContent = `${remaining} ${word} remaining`;
        }, 1000);
    });

    form.addEventListener("reset", function () {
        clearTimeout(srTimer);
        count.textContent = message.maxLength;
        srStatus.textContent = `You can enter up to ${message.maxLength} characters.`;
    });
}

setupMessageCounter("fr");
setupMessageCounter("ch");
setupMessageCounter("cp");

// Currency symbol
const CURRENCY_SYMBOLS = {
    GBP: "£",
    USD: "$",
    EUR: "€",
    CAD: "$",
    AUD: "$",
};

function setupCurrencySymbol(prefix) {
    const currencySelect = document.getElementById(`${prefix}-currency`);
    const currencySymbol = document.getElementById(`${prefix}-currency-symbol`);
    const form = document.getElementById(`${prefix}-form`);

    // Match the symbol to what dropdown shows when the page loads
    currencySymbol.textContent = CURRENCY_SYMBOLS[currencySelect.value];

    currencySelect.addEventListener("change", function () {
        currencySymbol.textContent = CURRENCY_SYMBOLS[currencySelect.value];
    });

    // "reset" runs BEFORE fields are cleared, so set default directly
    form.addEventListener("reset", function () {
        currencySymbol.textContent = CURRENCY_SYMBOLS.GBP;
    });
}

setupCurrencySymbol("fr");
setupCurrencySymbol("ch");
setupCurrencySymbol("cp");

