console.log("script.js is connected");

const frGenerate = document.getElementById("fr-generate");

frGenerate.addEventListener("click", function () {
    const frUrl = document.getElementById("fr-url");
    console.log(frUrl.value);

    const frOutput = document.getElementById("fr-output");
    console.log(frOutput.value);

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

    frOutput.value = pageType + "/" + shortName;
});