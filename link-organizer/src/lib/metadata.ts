import ogs from "open-graph-scraper";

export async function fetchMetadata(url: string) {
  try {
    const { result } = await ogs({
      url,
      timeout: 8000,
      fetchOptions: {
        headers: {
          "user-agent":
            "Mozilla/5.0 (compatible; LinkOrganizer/1.0; +http://localhost)",
        },
      },
    });

    return {
      title: result.ogTitle || result.twitterTitle || result.dcTitle || undefined,
      description:
        result.ogDescription ||
        result.twitterDescription ||
        result.dcDescription ||
        undefined,
      imageUrl:
        result.ogImage?.[0]?.url || result.twitterImage?.[0]?.url || undefined,
      siteName: result.ogSiteName || new URL(url).hostname,
    };
  } catch {
    return {
      title: undefined,
      description: undefined,
      imageUrl: undefined,
      siteName: new URL(url).hostname,
    };
  }
}
