export async function paginate(model, filter, { page, limit }, sort) {
  const [items, total] = await Promise.all([
    model
      .find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    model.countDocuments(filter),
  ]);
  return { items, meta: { page, limit, total } };
}
