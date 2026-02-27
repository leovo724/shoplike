export interface ShopProduct {
  id: string;
  name: string;
  price: number; // mapped from min_price
  image: string;
}

interface GoodsItem {
  id: number;
  name: string;
  image: string;
  min_price: string;
  max_price: string;
}

interface GoodsListResponse {
  code: number;
  data: { count: number; lists: GoodsItem[] };
}

export interface ShopProductsPage {
  products: ShopProduct[];
  total: number;
}

export async function getShopProducts(
  page = 1,
  limit = 20,
): Promise<ShopProductsPage> {
  const body = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    is_distribution: "all",
  });
  const res = await fetch("/shop/distribution.goods/index.html", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!res.ok) throw new Error(`Failed to load products: ${res.status}`);
  const json = (await res.json()) as GoodsListResponse;
  if (json.code !== 1) throw new Error("PHP returned error");
  return {
    total: json.data.count,
    products: json.data.lists.map((item) => ({
      id: String(item.id),
      name: item.name,
      price: parseFloat(item.min_price),
      image: item.image.startsWith("http")
        ? new URL(item.image).pathname   // strip Docker-internal host, keep /uploads/...
        : `/uploads/${item.image.replace(/^\/?uploads\//, "")}`,
    })),
  };
}
