export function normalizedName(name) {
  const result = name.trim();
  if (!result) throw new Error('Name is required');
  return result;
}

export function greeting(input) {
  return { message: 'Hello ' + normalizedName(input.name) };
}
