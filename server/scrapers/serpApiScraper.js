const axios = require("axios");

async function serpApiScraper(query) {
  const params = new URLSearchParams({
    engine: "google_shopping",
    q: query,
    gl: "in",
    hl: "en",
    location: "India",
    api_key: process.env.SERPAPI_KEY,
  });

  const url = `https://serpapi.com/search.json?${params.toString()}`;
  const { data } = await axios.get(url, { timeout: 15000 });

  const shoppingResults = data.shopping_results || [];

  return shoppingResults.slice(0, 15).map((item) => {
    // Parse price — SerpAPI returns "₹12,999" or "$829"
    let price = null;
    if (item.extracted_price) {
      price = Math.round(item.extracted_price);
    } else if (item.price) {
      const cleaned = item.price.replace(/[^\d.]/g, "");
      const num = parseFloat(cleaned);
      if (!isNaN(num)) price = Math.round(num);
    }

    return {
      platform: item.source || "Google Shopping",
      title: item.title || "Unknown Product",
      price,
      rating: item.rating || null,
      reviewCount: item.reviews || null,
      url: item.link || item.product_link || null,
      imageUrl: item.thumbnail || null,
    };
  });
}

module.exports = serpApiScraper;
