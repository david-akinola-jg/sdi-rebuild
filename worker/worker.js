export default {
  async fetch(request, env, ctx) {

    const corsHeaders = { "Access-Control-Allow-Origin": "*" };
    const url = new URL(request.url);
    const type = url.searchParams.get("type");

    // Charity search: ?type=charity&q=...
    if (type === "charity") {
      const q = url.searchParams.get("q");

      if (!q || q.trim().length < 3) {
        return Response.json({ error: "Type at least 3 characters" }, { status: 400, headers: corsHeaders });
      }

      const searchUrl = `https://api.sky.blackbaud.com/jg/consumer/app/consumer/v1/onesearch/query?q=${encodeURIComponent(q)}&i=charity&limit=5`;

      const searchResponse = await fetch(searchUrl, {
        headers: { "Bb-Api-Subscription-Key": env.SKY_KEY }
      });

      if (searchResponse.ok === false) {
        return Response.json({ error: "Search failed, please try again later" }, { status: searchResponse.status, headers: corsHeaders });
      }

      const searchData = await searchResponse.json();

      if (searchData.GroupedResults.length === 0) {
        return Response.json({ charities: [] }, { headers: corsHeaders });
      }

      const charities = searchData.GroupedResults[0].Results.map(function (charity) {
        return {
          id: charity.Id,
          name: charity.Name,
          subtext: charity.Subtext,
          logo: charity.Logo ? "https:" + charity.Logo : null
        };
      });

      return Response.json({ charities: charities }, { headers: corsHeaders });
    }

    const shortName = url.searchParams.get("shortName");

    if (!type || !shortName) {
      return Response.json({ error: "Missing type or shortName" }, { status: 400, headers: corsHeaders });
    }

    if (type !== "fundraising" && type !== "page") {
      return Response.json({ error: "Type must be page or fundraising" }, { status: 400, headers: corsHeaders });
    }

    const apiUrl = `https://api.sky.blackbaud.com/jg/consumer/app/consumer/v1/fundraising/pages/${type}/${shortName}`;

    const apiResponse = await fetch(apiUrl, {
      headers: { "Bb-Api-Subscription-Key": env.SKY_KEY }
    });

    if (apiResponse.status === 404) {
      return Response.json({ error: "Page not found" }, { status: 404, headers: corsHeaders });
    }

    if (apiResponse.ok === false) {
      return Response.json({ error: "Lookup failed, please try again later" }, { status: apiResponse.status, headers: corsHeaders });
    }

    const data = await apiResponse.json();
    return Response.json({ pageId: data.pageId }, { headers: corsHeaders });
  },
};