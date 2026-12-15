console.log("script.js is connected");

const frGenerate = document.getElementById("fr-generate");

frGenerate.addEventListener("click", function () {
    const frUrl = document.getElementById("fr-url");
    console.log(frUrl.value);

    const frOutput = document.getElementById("fr-output");
    console.log(frOutput.value);

    frOutput.value = frUrl.value;
});