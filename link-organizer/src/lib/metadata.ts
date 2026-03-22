import ogs from "open-graph-scraper";

interface LinkMetadata {
  title?: string;
  description?: string;
  imageUrl?: string;
  siteName?: string;
}

export async function fetchMetadata(url: string): Promise<LinkMetadata> {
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
      title: result.ogTitle || result.twitterTitle || result.dcTitle,
      description:
        result.ogDescription ||
        result.twitterDescription ||
        result.dcDescription,
      imageUrl:
        result.ogImage?.[0]?.url || result.twitterImage?.[0]?.url || undefined,
      siteName: result.ogSiteName || new URL(url).hostname,
    };
  } catch {
    // If metadata fetch fails, return basic info from URL
    try {
      return { siteName: new URL(url).hostname };
    } catch {
      return {};
    }
  }
}
