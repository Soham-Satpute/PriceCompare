const serpApiScraper = require("./serpApiScraper");

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

async function runAllScrapers(query) {
  const errors = [];

  const [serpOutcome] = await Promise.allSettled([
    serpApiScraper(query),
  ]);

  let serpResults = [];
  if (serpOutcome.status === "fulfilled") {
    serpResults = serpOutcome.value || [];
    console.log(`✅ SerpAPI: ${serpResults.length} results`);
  } else {
    console.error("❌ SerpAPI failed:", serpOutcome.reason?.message);
    errors.push({ platform: "SerpAPI", error: serpOutcome.reason?.message || "Unknown error" });
  }

  const results = [...serpResults];

  return { results, errors };
}

module.exports = runAllScrapers;