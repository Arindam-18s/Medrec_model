export const PUBLIC_COLS =
  "id,name,category,sub_category,price,mrp,stock,rx_required,description,description_status,image_url,rating,rating_count";

// Hide copy that a pharmacist still needs to approve
export function publicProduct(p) {
  const { description_status, ...rest } = p;
  return {
    ...rest,
    description: description_status === "needs_review" ? null : p.description,
  };
}