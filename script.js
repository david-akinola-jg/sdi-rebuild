console.log("script.js is connected");

const frGenerate = document.getElementById("fr-generate");

frGenerate.addEventListener("click", function () {
    const frUrl = document.getElementById("fr-url");
    console.log(frUrl.value);

    const frOutput = document.getElementById("fr-output");
    console.log(frOutput.value);

    const parsedUrl = new URL(frUrl.value);
    console.log(parsedUrl.pathname);

    const parts = parsedUrl.pathname.split("/");
    console.log(parts);

    const pageType = parts[1];
    console.log(pageType);

    const shortName = parts[2];
    console.log(shortName);

    frOutput.value = pageType + "/" + shortName;
});